"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEveraVoice } from "@/src/hooks/useEveraVoice";
import { readUserProfile, writeUserProfile } from "@/src/profile/storage";
import { advanceSessionCursor } from "../engine/rotation";
import { SAFETY_PAIN_MESSAGE } from "../safety";
import { appendWorkoutSession, readProgramSettings } from "../storage";
import { markWorkoutCompletedRemote } from "@/src/lib/notifications/pushClient";
import type {
  DifficultyFeedback,
  LiveSessionState,
  SessionDifficultyRating,
  SessionExerciseLog,
  WorkoutSessionRecord,
} from "../types";
import { playMetronomeTick, unlockMetronomeAudio } from "@/src/lib/audio/metronomeTick";
import {
  pauseWorkoutMusic,
  startWorkoutMusic,
  stopWorkoutMusic,
  syncWorkoutMusicFromPrefs,
  unlockWorkoutMusic,
} from "@/src/lib/audio/workoutMusic";
import { everaVoice } from "@/src/lib/evera/voice-service";
import { buildSessionQueue } from "./buildQueue";
import { requestPersistentStorage } from "@/src/lib/persist/idb";
import { finishPendingWorkout } from "@/src/lib/persist/interruptedSessions";
import { ensureWorkoutHistoryHydrated } from "../storage";
import {
  clearLiveSessionSnapshot,
  ensureWorkoutLiveHydrated,
  readLiveSessionSnapshot,
  saveLiveSessionSnapshot,
} from "./livePersistence";
import { takePrimedIntroTitle } from "@/src/lib/audio/unlockSessionAudio";
import {
  buildExerciseExplainParts,
  countdownWord,
  exerciseIntroSpeechText,
  restEndMessage,
  restStartMessage,
} from "./sessionSpeech";
import {
  exerciseCompleteMessage,
  setStartMessage,
} from "./sessionVoicePlan";
import {
  isContinuousUnilateralHold,
  type LateralityResolved,
} from "../laterality";
import {
  appendSideLog,
  continuousSideChangeMessage,
  lateralityForItem,
  sideAnnounceMessage,
} from "./sessionLaterality";
import { decideAfterSideComplete } from "./unilateralSideFlow";

function currentSideHint(sideIndex: number, lat: LateralityResolved): string {
  const clock = sideIndex === 0 ? lat.clockLabels.first : lat.clockLabels.second;
  const label = sideIndex === 0 ? lat.sideLabels.first : lat.sideLabels.second;
  return ` ${clock} · ${label}.`;
}

function createEmptyLive(): LiveSessionState {
  return {
    phase: "idle",
    paused: false,
    block: "warmup",
    exerciseIndex: 0,
    setIndex: 0,
    spokenRep: 0,
    confirmedReps: null,
    countdownValue: 3,
    restRemainingSec: 0,
    holdRemainingSec: 0,
    holdPerSideSec: 0,
    sideSwitchRemainingSec: 0,
    sideIndex: 0,
    sidesTotal: 1,
    message: "",
    queue: [],
    logs: [],
    startedAt: null,
    interruptedForPain: false,
    prep: null,
    pendingRecord: null,
    announcedBlock: null,
    sessionRecordId: null,
    activeElapsedSec: 0,
    lastActiveTickAt: null,
  };
}

/**
 * Thin rebind for in-flight speakSequence callbacks after Strict Mode remount.
 * Not a cue chain — just the current React setters.
 */
const sessionRuntime: {
  flowGenRef: { current: number } | null;
  liveRef: { current: LiveSessionState } | null;
  setLive: ((updater: LiveSessionState | ((prev: LiveSessionState) => LiveSessionState)) => void) | null;
  beginActiveWork: (() => void) | null;
  tick: ((accent?: boolean) => void) | null;
} = {
  flowGenRef: null,
  liveRef: null,
  setLive: null,
  beginActiveWork: null,
  tick: null,
};

/** Single-flight title→3-2-1→Via (survives Strict Mode remount). */
let exerciseOpenInFlight: Promise<void> | null = null;
/** Prevents prepareSession from flush-killing an in-flight first open. */
let sessionPrepareInFlight = false;
/** Rehydrate remounted hook while first open is still speaking. */
let lastPreparedState: LiveSessionState | null = null;
let lastPreparedWeek = 1;

function currentExercise(state: LiveSessionState) {
  return state.queue[state.exerciseIndex] ?? null;
}

function withLogSlot(state: LiveSessionState): SessionExerciseLog[] {
  const item = currentExercise(state);
  const logs = [...state.logs];
  while (logs.length <= state.exerciseIndex) {
    logs.push({
      exerciseId: "",
      plannedSets: 0,
      completedSets: 0,
      plannedReps: null,
      actualReps: [],
      loadKg: null,
      skipped: false,
      feedback: null,
      notes: null,
    });
  }
  if (item) {
    logs[state.exerciseIndex] = {
      ...logs[state.exerciseIndex]!,
      exerciseId: item.definition.id,
      plannedSets: item.sets,
      plannedReps: item.reps,
      loadKg: item.loadKg,
    };
  }
  return logs;
}

/**
 * Record a finished set from the guided timer (idempotent for setIndex).
 * Stores the planned/guided target for volume continuity — not a manual measurement.
 */
function recordGuidedSetComplete(
  state: LiveSessionState,
  guidedTarget: number,
): SessionExerciseLog[] {
  const logs = withLogSlot(state);
  const entry = { ...logs[state.exerciseIndex]! };
  const expectedLen = state.setIndex + 1;
  if (entry.actualReps.length >= expectedLen) {
    const nextReps = [...entry.actualReps];
    nextReps[expectedLen - 1] = guidedTarget;
    entry.actualReps = nextReps;
  } else {
    entry.actualReps = [...entry.actualReps, guidedTarget];
  }
  entry.completedSets = entry.actualReps.length;
  entry.skipped = false;
  entry.repsMeasured = false;
  entry.notes =
    entry.notes ?? "Completamento guidato: ripetizioni non misurate manualmente.";
  logs[state.exerciseIndex] = entry;
  return logs;
}

function ratingToOverall(rating: SessionDifficultyRating): DifficultyFeedback {
  if (rating === "too_easy") return "too_easy";
  if (rating === "too_hard") return "too_hard";
  return "ok";
}

export function useWorkoutSession() {
  const voice = useEveraVoice();
  const speakRef = useRef(voice.speak);
  const speakSequenceRef = useRef(voice.speakSequence);
  const stopRef = useRef(voice.stop);
  const pauseVoiceRef = useRef(voice.pause);
  const resumeVoiceRef = useRef(voice.resume);

  const [live, setLive] = useState<LiveSessionState>(createEmptyLive);
  const [week, setWeek] = useState(1);
  const [hasInterrupted, setHasInterrupted] = useState(() => {
    if (typeof window === "undefined") return false;
    return readLiveSessionSnapshot() != null;
  });
  const timersRef = useRef<number[]>([]);
  const liveRef = useRef(live);
  const weekRef = useRef(week);
  const persistLockRef = useRef(false);
  /** Cancels in-flight intro / countdown / rest speech chains. */
  const flowGenRef = useRef(0);
  const restCueRef = useRef({
    startSpoken: false,
    tenSpoken: false,
    counted: new Set<number>(),
    finishing: false,
    initialSec: 0,
  });
  /** Seconds elapsed within the current guided rep (metronome + pacing). */
  const repBeatRef = useRef(0);
  /** Avoid duplicate mid-hold side-change / end-countdown announcements. */
  const holdCueRef = useRef({
    sideChangeSpoken: false,
    endCounted: new Set<number>(),
  });
  const prepareNextSetRef = useRef<(state: LiveSessionState, nextSet: number) => void>(
    () => undefined,
  );
  const openExerciseRef = useRef<
    (
      index: number,
      state: LiveSessionState,
      options?: { softVoiceReset?: boolean },
    ) => void
  >(() => undefined);
  const enterFeedbackRef = useRef<(state: LiveSessionState) => void>(() => undefined);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const cancelFlow = useCallback(() => {
    flowGenRef.current += 1;
    clearTimers();
    exerciseOpenInFlight = null;
    sessionPrepareInFlight = false;
    lastPreparedState = null;
    lastPreparedWeek = 1;
    // Hard abort only — do not soft-stop afterward (preserveUnlock + resume
    // can resurrect a cancelled 3-2-1 mid-skip / Termina).
    everaVoice.flushQueue({ forceCancel: true });
  }, [clearTimers]);

  const resetVoiceForNextSegment = useCallback(() => {
    // Force cancel between segments so Salta during countdown cannot leave
    // residual synth audio under a fresh unlock window.
    everaVoice.flushQueue({ forceCancel: true });
    holdCueRef.current = { sideChangeSpoken: false, endCounted: new Set() };
    repBeatRef.current = 0;
  }, []);

  const tick = useCallback((accent = false) => {
    const prefs = everaVoice.getPreferences();
    playMetronomeTick({
      accent,
      enabled: prefs.metronomeEnabled,
      volume: prefs.metronomeVolume,
    });
  }, []);

  const unlockSessionAudio = useCallback(() => {
    unlockMetronomeAudio();
    unlockWorkoutMusic();
    syncWorkoutMusicFromPrefs(everaVoice.getPreferences());
    // Do not speechSynthesis.resume() here: after Salta/Precedente a hard cancel
    // + resume resurrects zombie cues and Intermediate first-open goes silent.
  }, []);

  useEffect(() => {
    speakRef.current = voice.speak;
    speakSequenceRef.current = voice.speakSequence;
    stopRef.current = voice.stop;
    pauseVoiceRef.current = voice.pause;
    resumeVoiceRef.current = voice.resume;
  }, [voice.speak, voice.speakSequence, voice.stop, voice.pause, voice.resume]);

  useEffect(() => {
    liveRef.current = live;
  }, [live]);

  useEffect(() => {
    weekRef.current = week;
  }, [week]);

  // Clear timers only. Do NOT cancelFlow / reset idle here: React Strict Mode
  // runs effect → cleanup → effect on the same instance; aborting mid-title
  // made the surviving boot sound like 3-2-1 without the exercise name.
  useEffect(
    () => () => {
      clearTimers();
    },
    [clearTimers],
  );

  useEffect(() => {
    if (live.phase === "idle" || live.phase === "prep") return;
    if (live.startedAt) saveLiveSessionSnapshot(live);
  }, [live]);

  useEffect(() => {
    ensureWorkoutLiveHydrated();
    ensureWorkoutHistoryHydrated();
    void requestPersistentStorage();
  }, []);

  useEffect(() => {
    if (!live.startedAt) return;
    if (live.phase === "idle" || live.phase === "summary" || live.phase === "feedback") {
      return;
    }
    const accumulate = () => {
      const state = liveRef.current;
      // Only count work time — intro/countdown silence must not advance the timer.
      const isActiveWork =
        state.phase === "active_hold" || state.phase === "active_reps";
      if (
        !isActiveWork ||
        state.paused ||
        document.visibilityState === "hidden"
      ) {
        if (state.lastActiveTickAt != null) {
          setLive((prev) => ({ ...prev, lastActiveTickAt: null }));
        }
        return liveRef.current;
      }
      const now = Date.now();
      const last = state.lastActiveTickAt ?? now;
      const delta = Math.max(0, Math.round((now - last) / 1000));
      if (delta > 0 || state.lastActiveTickAt == null) {
        const next = {
          ...state,
          activeElapsedSec: state.activeElapsedSec + (state.lastActiveTickAt == null ? 0 : delta),
          lastActiveTickAt: now,
        };
        liveRef.current = next;
        setLive(next);
        return next;
      }
      return state;
    };
    const flush = () => saveLiveSessionSnapshot(accumulate());
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        const state = liveRef.current;
        if (state.lastActiveTickAt != null && !state.paused) {
          const now = Date.now();
          const delta = Math.max(0, Math.round((now - state.lastActiveTickAt) / 1000));
          const next = {
            ...state,
            activeElapsedSec: state.activeElapsedSec + delta,
            lastActiveTickAt: null,
          };
          liveRef.current = next;
          setLive(next);
          saveLiveSessionSnapshot(next);
        } else {
          flush();
        }
      } else if (!liveRef.current.paused) {
        setLive((prev) => ({ ...prev, lastActiveTickAt: Date.now() }));
      }
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("freeze", flush as EventListener);
    document.addEventListener("visibilitychange", onVis);
    const id = window.setInterval(flush, 5000);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("freeze", flush as EventListener);
      document.removeEventListener("visibilitychange", onVis);
      window.clearInterval(id);
    };
  }, [live.startedAt, live.phase]);

  useEffect(() => {
    if (live.phase !== "rest") {
      restCueRef.current = {
        startSpoken: false,
        tenSpoken: false,
        counted: new Set(),
        finishing: false,
        initialSec: 0,
      };
    }
  }, [live.phase]);

  /**
   * Music during exercise work and immediate side-change announce.
   * Never during rest / feedback / prep. Continues across side change
   * (exercise_explain mid-set) so unlock races cannot leave silence.
   */
  useEffect(() => {
    const workPhase =
      live.phase === "active_hold" ||
      live.phase === "active_reps" ||
      live.phase === "side_switch" ||
      // Mid-set side change uses exercise_explain (hands-free); keep BGM.
      (live.phase === "exercise_explain" && live.sideIndex > 0);
    if (!workPhase || live.paused) {
      if (
        live.phase === "rest" ||
        live.phase === "feedback" ||
        live.phase === "summary" ||
        live.phase === "idle" ||
        live.phase === "prep" ||
        live.phase === "confirm_reps" ||
        live.phase === "pain" ||
        live.phase === "adjust"
      ) {
        stopWorkoutMusic();
      } else if (live.paused) {
        pauseWorkoutMusic();
      }
      return;
    }
    startWorkoutMusic();
  }, [live.phase, live.paused, live.sideIndex]);

  useEffect(
    () => () => {
      stopWorkoutMusic();
    },
    [],
  );

  const speakNow = useCallback((text: string) => {
    void speakRef.current(text);
  }, []);

  const buildPendingRecord = useCallback(
    (state: LiveSessionState, overall: DifficultyFeedback | null = "ok") => {
      const endedAt = new Date().toISOString();
      const startedAt = state.startedAt ?? endedAt;
      const durationSec = Math.max(1, state.activeElapsedSec || 1);
      // Count every planned exercise (warmup / main / cooldown), not only main.
      const planned = state.queue.length;
      const done = state.logs.filter(
        (log, index) =>
          state.queue[index] != null &&
          !log.skipped &&
          log.completedSets > 0,
      ).length;
      const completionPercent =
        planned === 0 ? 100 : Math.round((done / Math.max(planned, 1)) * 100);

      const record: WorkoutSessionRecord = {
        id: state.sessionRecordId ?? `ws-${Date.now()}`,
        programId: readProgramSettings().programId,
        programWeek: weekRef.current,
        sessionName: state.prep?.sessionName,
        sessionIndex: state.prep?.sessionIndex ?? null,
        sessionKind: state.prep?.sessionKind ?? "primary",
        advancesCursor: state.prep?.advancesCursor ?? true,
        startedAt,
        endedAt,
        durationSec,
        exercises: state.logs.filter((log) => log.exerciseId),
        completionPercent,
        overallFeedback: state.interruptedForPain ? "pain" : overall,
        difficultyRating: null,
        problematicExerciseIds: [],
        interruptedForPain: state.interruptedForPain,
        status: "completed",
      };
      return record;
    },
    [],
  );

  const enterFeedback = useCallback(
    (state: LiveSessionState, overall: DifficultyFeedback | null = "ok") => {
      cancelFlow();
      const pending = buildPendingRecord(state, overall);
      // Keep durable progress before clearing live (browser may close on feedback).
      appendWorkoutSession({ ...pending, status: "partial" });
      clearLiveSessionSnapshot();
      const message = state.interruptedForPain
        ? SAFETY_PAIN_MESSAGE
        : `Sessione conclusa al ${pending.completionPercent}%. Come hai trovato questo allenamento?`;
      setLive({
        ...state,
        phase: "feedback",
        message,
        paused: false,
        pendingRecord: pending,
      });
      void speakRef.current(message);
    },
    [buildPendingRecord, cancelFlow],
  );

  const submitFeedback = useCallback(
    (input: {
      rating: SessionDifficultyRating | null;
      problematicExerciseIds: string[];
    }) => {
      if (persistLockRef.current) return;
      const state = liveRef.current;
      const pending = state.pendingRecord;
      if (!pending) return;
      persistLockRef.current = true;

      const overall = state.interruptedForPain
        ? "pain"
        : input.rating == null
          ? null
          : input.rating === "too_hard"
            ? "too_hard"
            : ratingToOverall(input.rating);

      // Pain / too_hard: mark problematic and never suggest intensity up (handled by engine rules).
      const record: WorkoutSessionRecord = {
        ...pending,
        overallFeedback: overall,
        difficultyRating: input.rating,
        problematicExerciseIds: input.problematicExerciseIds,
        exercises: pending.exercises.map((ex) =>
          input.problematicExerciseIds.includes(ex.exerciseId)
            ? {
                ...ex,
                feedback: ex.feedback === "pain" ? "pain" : "too_hard",
                notes: ex.notes ?? "Segnalato come problematico",
              }
            : ex,
        ),
      };

      appendWorkoutSession(record);

      if (record.completionPercent >= 50 && !state.interruptedForPain) {
        const kind =
          (state.prep?.sessionKind ?? "primary") === "secondary_mobility"
            ? "secondary"
            : "primary";
        void markWorkoutCompletedRemote(kind);
      }

      const advances =
        (state.prep?.advancesCursor ?? true) &&
        !state.interruptedForPain &&
        record.completionPercent >= 50 &&
        (state.prep?.sessionKind ?? "primary") === "primary";

      if (advances) {
        const profile = readUserProfile();
        if (profile) {
          writeUserProfile({
            ...profile,
            nextSessionIndexByLevel: advanceSessionCursor(
              profile.nextSessionIndexByLevel,
              profile.level,
              "completed",
            ),
            interruptedSession: null,
          });
        }
      } else {
        const profile = readUserProfile();
        if (profile?.interruptedSession) {
          writeUserProfile({ ...profile, interruptedSession: null });
        }
      }

      const cycle = state.prep
        ? `Ciclo sessioni: ${state.prep.sessionNumber}/7${
            state.prep.advancesCursor ? "" : " (sessione leggera, ciclo invariato)"
          }.`
        : "";
      const summary = state.interruptedForPain
        ? SAFETY_PAIN_MESSAGE
        : `Brava. Hai completato ${record.sessionName ?? "la sessione"} in ${Math.round(record.durationSec / 60)} minuti. ${cycle} Riposa e idratati.`;

      setLive({
        ...state,
        phase: "summary",
        message: summary,
        pendingRecord: record,
        paused: false,
      });
      clearLiveSessionSnapshot();
      void speakRef.current(summary);
      persistLockRef.current = false;
    },
    [],
  );

  const beginActiveWork = useCallback(() => {
    const item = currentExercise(
      sessionRuntime.liveRef?.current ?? liveRef.current,
    );
    if (!item) return;
    unlockSessionAudio();
    const lat = lateralityForItem(item);
    const continuous = isContinuousUnilateralHold(lat.protocol, item);
    const sideHint =
      lat.protocol === "unilateral_sequential"
        ? currentSideHint(
            continuous
              ? 0
              : (sessionRuntime.liveRef?.current ?? liveRef.current).sideIndex,
            lat,
          )
        : "";
    holdCueRef.current = { sideChangeSpoken: false, endCounted: new Set() };
    startWorkoutMusic();
    const apply = sessionRuntime.setLive ?? setLive;
    if (item.durationSec && !item.reps) {
      const perSide = item.durationSec;
      const total = continuous ? perSide * 2 : perSide;
      apply((prev) => ({
        ...prev,
        phase: "active_hold",
        sideIndex: continuous ? 0 : prev.sideIndex,
        sidesTotal: continuous ? 2 : prev.sidesTotal,
        holdPerSideSec: continuous ? perSide : 0,
        holdRemainingSec: total,
        message: continuous
          ? `Mantieni ${perSide} secondi per lato. Totale ${total} secondi.${sideHint}`
          : `Mantieni per ${perSide} secondi.${sideHint}`,
      }));
    } else {
      repBeatRef.current = 0;
      apply((prev) => ({
        ...prev,
        phase: "active_reps",
        holdPerSideSec: 0,
        spokenRep: 0,
        message: `Via. Segui il mio conteggio, senza fretta.${sideHint}`,
      }));
    }
  }, [unlockSessionAudio]);

  /**
   * Atomic: [title] → tre → due → uno → Via! → music/beat via beginActiveWork.
   * No cue chain / epoch — one speakSequence under one voice generation.
   */
  const startCountdown = useCallback(
    async (
      expectedGen?: number,
      fromValue = 3,
      options?: { title?: string; skipTitle?: boolean },
    ) => {
      const gen = expectedGen ?? ++flowGenRef.current;
      clearTimers();

      const liveNow = () => sessionRuntime.liveRef?.current ?? liveRef.current;
      const flowNow = () =>
        sessionRuntime.flowGenRef?.current ?? flowGenRef.current;
      const alive = () => gen === flowNow() && !liveNow().paused;

      if (!alive()) return;

      unlockSessionAudio();
      const prefs = everaVoice.getPreferences();
      if (!prefs.voiceEnabled) everaVoice.setPreferences({ voiceEnabled: true });
      if (!prefs.metronomeEnabled) {
        everaVoice.setPreferences({ metronomeEnabled: true });
      }
      if (!prefs.musicEnabled) everaVoice.setPreferences({ musicEnabled: true });

      const title = options?.title?.trim() ?? "";
      const skipTitle = Boolean(options?.skipTitle) || !title;
      const startAt = Math.max(1, Math.min(3, fromValue));
      const countdownWords = new Set(
        ([1, 2, 3] as const).map((n) => countdownWord(n)),
      );

      const parts: { text: string; pauseMs?: number }[] = [];
      if (!skipTitle) parts.push({ text: title, pauseMs: 120 });
      for (let value = startAt; value >= 1; value -= 1) {
        parts.push({
          text: countdownWord(value as 1 | 2 | 3),
          pauseMs: value > 1 ? 60 : 40,
        });
      }
      parts.push({ text: "Via!" });

      const apply = sessionRuntime.setLive ?? setLive;
      if (!skipTitle) {
        apply((prev) => ({
          ...prev,
          phase: "exercise_intro",
          message: title,
        }));
      } else {
        apply((prev) => ({
          ...prev,
          phase: "countdown",
          countdownValue: startAt,
          message: `${countdownWord(startAt as 1 | 2 | 3)}…`,
        }));
      }

      await speakSequenceRef.current(parts, {
        onPart: (part) => {
          if (!alive()) return;
          const word = part.text.trim();
          const set = sessionRuntime.setLive ?? setLive;
          const doTick = sessionRuntime.tick ?? tick;
          const doBegin = sessionRuntime.beginActiveWork ?? beginActiveWork;
          if (word === "Via!") {
            doTick(true);
            set((prev) => ({ ...prev, message: "Via!" }));
            doBegin();
            return;
          }
          if (countdownWords.has(word)) {
            const value =
              word === countdownWord(3) ? 3 : word === countdownWord(2) ? 2 : 1;
            set((prev) => ({
              ...prev,
              phase: "countdown",
              countdownValue: value,
              message: `${countdownWord(value as 1 | 2 | 3)}…`,
            }));
            doTick(true);
            return;
          }
          set((prev) => ({
            ...prev,
            phase: "exercise_intro",
            message: word,
          }));
        },
      });
    },
    [beginActiveWork, clearTimers, tick, unlockSessionAudio],
  );

  const openExercise = useCallback(
    (
      index: number,
      state: LiveSessionState,
      options?: {
        /**
         * First open after Home gesture: soft path (prepareSession already
         * flushed without killing the unlock). Salta/Precedente must hard-reset.
         */
        softVoiceReset?: boolean;
      },
    ): void => {
      const item = state.queue[index];
      if (!item) return;

      // Strict Mode remount: join the in-flight first open instead of restarting.
      if (index === 0 && exerciseOpenInFlight && options?.softVoiceReset) {
        return;
      }

      const gen = ++flowGenRef.current;
      clearTimers();
      // Same title→3-2-1→Via for Beginner and Intermediate. Hard-reset on every
      // segment change (including Precedente back to index 0) so Safari does not
      // keep a leftover explain/cue instead of the name + countdown.
      if (!options?.softVoiceReset) {
        resetVoiceForNextSegment();
      }

      const lat = lateralityForItem(item);
      const sequential = lat.protocol === "unilateral_sequential";
      const sidesTotal = sequential ? 2 : 1;
      const title = exerciseIntroSpeechText(item);
      const logs = withLogSlot({ ...state, exerciseIndex: index });
      const nextLive: LiveSessionState = {
        ...state,
        phase: "exercise_intro",
        block: item.block,
        exerciseIndex: index,
        setIndex: 0,
        sideIndex: 0,
        sidesTotal,
        holdPerSideSec: 0,
        sideSwitchRemainingSec: 0,
        spokenRep: 0,
        confirmedReps: item.reps,
        message: title,
        logs,
        paused: false,
        announcedBlock: item.block,
      };
      if (index === 0 && options?.softVoiceReset) lastPreparedState = nextLive;
      setLive(nextLive);

      const run = (async () => {
        unlockSessionAudio();
        takePrimedIntroTitle();
        if (gen !== flowGenRef.current) return;
        if (liveRef.current.paused) return;
        if (sequential) {
          const sideMsg = sideAnnounceMessage(lat, 0);
          setLive((prev) => ({
            ...prev,
            phase: "exercise_explain",
            message: sideMsg,
          }));
          const sideOk = await speakRef.current(sideMsg);
          if (!sideOk || gen !== flowGenRef.current || liveRef.current.paused) {
            return;
          }
        }
        await startCountdown(gen, 3, { title, skipTitle: false });
      })();

      if (index === 0 && options?.softVoiceReset) {
        exerciseOpenInFlight = run;
        void run.finally(() => {
          if (exerciseOpenInFlight === run) exerciseOpenInFlight = null;
        });
      } else {
        void run;
      }
    },
    [clearTimers, resetVoiceForNextSegment, startCountdown, unlockSessionAudio],
  );

  /** Next set in sequence: announce + Via! — no rest, no prep countdown. */
  const prepareNextSet = useCallback(
    (state: LiveSessionState, nextSet: number) => {
      const item = currentExercise(state);
      if (!item) return;
      const gen = ++flowGenRef.current;
      resetVoiceForNextSegment();
      const lat = lateralityForItem(item);
      const sequential = lat.protocol === "unilateral_sequential";
      const setMsg = setStartMessage(nextSet, item.sets, item.definition.nameIt);
      setLive({
        ...state,
        restRemainingSec: 0,
        setIndex: nextSet,
        sideIndex: 0,
        sidesTotal: sequential ? 2 : 1,
        holdPerSideSec: 0,
        sideSwitchRemainingSec: 0,
        phase: "exercise_intro",
        spokenRep: 0,
        confirmedReps: item.reps,
        message: setMsg,
        paused: false,
      });
      void (async () => {
        await speakRef.current(setMsg);
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        if (sequential) {
          const sideMsg = sideAnnounceMessage(lat, 0);
          setLive((prev) => ({
            ...prev,
            phase: "exercise_explain",
            message: sideMsg,
          }));
          await speakRef.current(sideMsg);
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
        }
        await speakRef.current("Via!");
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        beginActiveWork();
      })();
    },
    [beginActiveWork, resetVoiceForNextSegment],
  );

  const prepareSession = useCallback(
    (sessionKind: "primary" | "secondary_mobility" = "primary") => {
      // Strict Mode remount: rehydrate UI, do not flush/restart the speaking open.
      if (sessionPrepareInFlight || exerciseOpenInFlight) {
        if (lastPreparedState) {
          liveRef.current = lastPreparedState;
          setLive(lastPreparedState);
          setWeek(lastPreparedWeek);
        }
        return;
      }
      sessionPrepareInFlight = true;
      clearTimers();
      persistLockRef.current = false;
      // Explicit flush for every NEW session — clears stuck synth/generation.
      everaVoice.flushQueue({ forceCancel: false });
      clearLiveSessionSnapshot();
      setHasInterrupted(false);
      const settings = readProgramSettings();
      const built = buildSessionQueue(settings, { sessionKind });
      if (built.queue.length === 0) {
        sessionPrepareInFlight = false;
        return;
      }

      const logs = built.queue.map((item) => ({
        exerciseId: item.definition.id,
        plannedSets: item.sets,
        completedSets: 0,
        plannedReps: item.reps,
        actualReps: [] as number[],
        loadKg: item.loadKg,
        skipped: false,
        feedback: null,
        notes: null,
      }));

      const startedAt = new Date().toISOString();
      const sessionRecordId = `ws-${Date.parse(startedAt)}`;
      const baseState: LiveSessionState = {
        phase: "welcome",
        paused: false,
        block: "warmup",
        exerciseIndex: 0,
        setIndex: 0,
        sideIndex: 0,
        sidesTotal: 1,
        sideSwitchRemainingSec: 0,
        spokenRep: 0,
        confirmedReps: null,
        countdownValue: 3,
        restRemainingSec: 0,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        message: built.prep.everaIntro,
        queue: built.queue,
        logs,
        startedAt,
        interruptedForPain: false,
        prep: built.prep,
        pendingRecord: null,
        announcedBlock: null,
        sessionRecordId,
        activeElapsedSec: 0,
        lastActiveTickAt: Date.now(),
      };

      lastPreparedState = baseState;
      lastPreparedWeek = built.week;
      setWeek(built.week);
      liveRef.current = baseState;
      setLive(baseState);

      const profile = readUserProfile();
      if (profile) {
        writeUserProfile({
          ...profile,
          interruptedSession: {
            level: profile.level,
            sessionIndex: built.prep.sessionIndex ?? 0,
            sessionId: sessionRecordId,
            startedAt,
            sessionKind: built.prep.sessionKind,
          },
        });
      }

      openExerciseRef.current(0, baseState, { softVoiceReset: true });
      // Release prepare lock when first open finishes (microtask escapes TS narrowing).
      queueMicrotask(() => {
        const pendingOpen = exerciseOpenInFlight;
        if (pendingOpen) {
          void pendingOpen.finally(() => {
            sessionPrepareInFlight = false;
          });
        } else {
          sessionPrepareInFlight = false;
        }
      });
    },
    [clearTimers],
  );

  /** Always starts the primary cycle session (light/mobility secondary removed from start). */
  const preparePreferredSession = useCallback(() => {
    prepareSession("primary");
  }, [prepareSession]);

  /** @deprecated Prep screen removed — prefer preparePreferredSession. */
  const confirmReadyStart = useCallback(() => {
    const state = liveRef.current;
    if (!state.prep) return;
    if (state.phase === "welcome") return;
    const welcome = `${state.prep.everaIntro} Quando sei pronta partiamo con il riscaldamento.`;
    const startedAt = state.startedAt ?? new Date().toISOString();
    const sessionRecordId =
      state.sessionRecordId ?? `ws-${Date.parse(startedAt)}`;
    setLive({
      ...state,
      phase: "welcome",
      startedAt,
      sessionRecordId,
      activeElapsedSec: state.activeElapsedSec || 0,
      lastActiveTickAt: Date.now(),
      message: welcome,
    });

    const profile = readUserProfile();
    if (profile) {
      writeUserProfile({
        ...profile,
        interruptedSession: {
          level: profile.level,
          sessionIndex: state.prep.sessionIndex ?? 0,
          sessionId: sessionRecordId,
          startedAt,
          sessionKind: state.prep.sessionKind,
        },
      });
    }
    void speakRef.current(welcome);
  }, []);

  const continueAfterWelcome = useCallback(() => {
    openExercise(0, liveRef.current);
  }, [openExercise]);

  const resumeInterrupted = useCallback(() => {
    // readLiveSessionSnapshot already refreshes definition.nameIt from catalog.
    const snapshot = readLiveSessionSnapshot();
    if (!snapshot) {
      setHasInterrupted(false);
      return;
    }
    clearTimers();
    stopRef.current();
    setWeek(snapshot.prep?.sessionNumber ?? 1);
    setLive({
      ...snapshot,
      paused: true,
      lastActiveTickAt: null,
      activeElapsedSec: snapshot.activeElapsedSec ?? 0,
      sessionRecordId:
        snapshot.sessionRecordId ??
        (snapshot.startedAt
          ? `ws-${Date.parse(snapshot.startedAt) || Date.now()}`
          : null),
      message: "Sessione ripresa. Premi Riprendi per continuare.",
    });
    setHasInterrupted(false);
  }, [clearTimers]);

  /**
   * After a full set (both sides if unilateral): next set immediately when more
   * sets remain (no rest / countdown between sets). Rest only before the next
   * exercise. No confirm UI.
   */
  const proceedAfterSetComplete = useCallback(
    (state: LiveSessionState, isHold: boolean) => {
      const item = currentExercise(state);
      if (!item) return;

      const guidedTarget = isHold ? 1 : (item.reps ?? 0);
      const logs = recordGuidedSetComplete(state, guidedTarget);
      const moreSets = state.setIndex + 1 < item.sets;
      const moreExercises = state.exerciseIndex + 1 < state.queue.length;
      const nextState = {
        ...state,
        logs,
        confirmedReps: guidedTarget,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        spokenRep: 0,
      };

      // 2+ sets: chain immediately — no rest pause between series.
      if (moreSets) {
        prepareNextSet(nextState, state.setIndex + 1);
        return;
      }

      stopWorkoutMusic();
      speakNow(exerciseCompleteMessage(item.definition.nameIt));

      if (item.block === "main" && item.restSec > 0 && moreExercises) {
        restCueRef.current = {
          startSpoken: false,
          tenSpoken: false,
          counted: new Set(),
          finishing: false,
          initialSec: 0,
        };
        setLive({
          ...nextState,
          phase: "rest",
          restRemainingSec: item.restSec,
          message: restStartMessage(item.restSec),
        });
        return;
      }

      const nextIndex = state.exerciseIndex + 1;
      if (nextIndex >= state.queue.length) {
        enterFeedback(nextState);
      } else {
        openExercise(nextIndex, nextState);
      }
    },
    [enterFeedback, openExercise, prepareNextSet, speakNow],
  );

  const finishCurrentSide = useCallback(
    (
      state: LiveSessionState,
      payload: {
        actualReps: number | null;
        durationSecCompleted: number | null;
        skipped?: boolean;
        /** Continuous hold finished both sides in one timer. */
        continuousComplete?: boolean;
      },
    ) => {
      const item = currentExercise(state);
      if (!item) return;
      const lat = lateralityForItem(item);
      const continuous = isContinuousUnilateralHold(lat.protocol, item);

      if (payload.continuousComplete && continuous) {
        const perSide = state.holdPerSideSec || item.durationSec || 0;
        let withLogs = { ...state };
        withLogs = {
          ...withLogs,
          logs: appendSideLog(
            { ...withLogs, sideIndex: 0 },
            lat,
            {
              completed: true,
              skipped: false,
              actualReps: null,
              durationSecCompleted: perSide,
            },
          ),
          sideIndex: 0,
        };
        withLogs = {
          ...withLogs,
          logs: appendSideLog(
            { ...withLogs, sideIndex: 1 },
            lat,
            {
              completed: true,
              skipped: false,
              actualReps: null,
              durationSecCompleted: perSide,
            },
          ),
          sideIndex: 1,
          holdRemainingSec: 0,
          holdPerSideSec: 0,
          spokenRep: 0,
        };
        proceedAfterSetComplete(withLogs, true);
        return;
      }

      // Guided timer counts are not stored as measured reps.
      const logs = appendSideLog(state, lat, {
        completed: !payload.skipped,
        skipped: Boolean(payload.skipped),
        actualReps: null,
        durationSecCompleted: payload.durationSecCompleted,
      });
      const withLogs = {
        ...state,
        logs,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        spokenRep: 0,
      };

      const decision = decideAfterSideComplete({
        protocol: lat.protocol,
        sideIndex: state.sideIndex,
        sidesTotal: state.sidesTotal,
        setIndex: state.setIndex,
        sets: item.sets,
        restSec: item.restSec,
        continuousHold: continuous,
        lat,
      });

      if (decision.kind === "immediate_side_change") {
        // Immediate side change: music keeps playing, no rest, no confirm, no countdown.
        const gen = ++flowGenRef.current;
        const changeMsg = decision.changeMessage;
        holdCueRef.current = { sideChangeSpoken: false, endCounted: new Set() };
        repBeatRef.current = 0;
        setLive({
          ...withLogs,
          sideIndex: decision.nextSideIndex,
          sideSwitchRemainingSec: 0,
          phase: "exercise_explain",
          message: changeMsg,
        });
        void (async () => {
          await speakRef.current(changeMsg);
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
          await speakRef.current("Via!");
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
          beginActiveWork();
        })();
        return;
      }

      const isHold = Boolean(item.durationSec && !item.reps);
      proceedAfterSetComplete(withLogs, isHold);
    },
    [beginActiveWork, proceedAfterSetComplete],
  );

  useEffect(() => {
    if (live.phase !== "active_hold" || live.paused) return;
    if (live.holdRemainingSec <= 0) return;
    tick(live.holdRemainingSec <= 3);
    const id = window.setTimeout(() => {
      const prev = liveRef.current;
      if (prev.phase !== "active_hold" || prev.paused) return;
      if (prev.holdRemainingSec <= 1) {
        const item = currentExercise(prev);
        const continuous =
          item != null &&
          isContinuousUnilateralHold(lateralityForItem(item).protocol, item);
        finishCurrentSide(prev, {
          actualReps: null,
          durationSecCompleted: continuous
            ? (prev.holdPerSideSec || item?.durationSec || 0)
            : (item?.durationSec ?? 0),
          continuousComplete: continuous,
        });
        return;
      }

      const nextRemaining = prev.holdRemainingSec - 1;
      const perSide = prev.holdPerSideSec;
      let nextSide = prev.sideIndex;
      let message = prev.message;

      if (
        perSide > 0 &&
        prev.sideIndex === 0 &&
        nextRemaining === perSide &&
        !holdCueRef.current.sideChangeSpoken
      ) {
        holdCueRef.current.sideChangeSpoken = true;
        nextSide = 1;
        const item = currentExercise(prev);
        if (item) {
          const lat = lateralityForItem(item);
          message = continuousSideChangeMessage(lat);
          speakNow(message);
        }
      }

      // No spoken 3-2-1 at hold end — that raced the next exercise open
      // (heard as: 3-2-1 → title → 3-2-1 Via). Open/prepareNextSet owns the cue.
      if (nextRemaining <= 3 && nextRemaining >= 1) {
        holdCueRef.current.endCounted.add(nextRemaining);
      }

      setLive({
        ...prev,
        sideIndex: nextSide,
        holdRemainingSec: nextRemaining,
        message,
      });
    }, 1000);
    return () => window.clearTimeout(id);
  }, [live.phase, live.paused, live.holdRemainingSec, finishCurrentSide, tick, speakNow]);

  useEffect(() => {
    if (live.phase !== "active_reps" || live.paused) return;
    const item = currentExercise(liveRef.current);
    if (!item?.reps) return;

    const secondsPerRep = Math.max(1, Math.round(item.definition.secondsPerRep || 3));

    const id = window.setInterval(() => {
      const prev = liveRef.current;
      if (prev.phase !== "active_reps" || prev.paused) return;
      const current = currentExercise(prev);
      if (!current?.reps) return;

      repBeatRef.current += 1;
      const beat = repBeatRef.current;
      const onRepBoundary = beat >= secondsPerRep;
      tick(onRepBoundary);

      if (!onRepBoundary) return;
      repBeatRef.current = 0;

      if (prev.spokenRep >= current.reps) {
        finishCurrentSide(prev, {
          actualReps: current.reps,
          durationSecCompleted: null,
        });
        return;
      }

      const next = prev.spokenRep + 1;
      if (next >= current.reps) {
        speakNow(String(next));
        finishCurrentSide({ ...prev, spokenRep: next }, {
          actualReps: next,
          durationSecCompleted: null,
        });
        return;
      }

      setLive({
        ...prev,
        spokenRep: next,
        message: `Ripetizione ${next} di ${current.reps}`,
      });
      speakNow(String(next));
    }, 1000);

    return () => window.clearInterval(id);
  }, [live.phase, live.paused, finishCurrentSide, speakNow, tick]);

  useEffect(() => {
    if (live.phase !== "side_switch" || live.paused) return;
    if (live.sideSwitchRemainingSec <= 0) return;
    tick(live.sideSwitchRemainingSec <= 3);
    const id = window.setTimeout(() => {
      const prev = liveRef.current;
      if (prev.phase !== "side_switch" || prev.paused) return;
      if (prev.sideSwitchRemainingSec <= 1) {
        const item = currentExercise(prev);
        if (!item) return;
        const lat = lateralityForItem(item);
        const nextSide = prev.sideIndex + 1;
        const gen = ++flowGenRef.current;
        resetVoiceForNextSegment();
        const sideMsg = sideAnnounceMessage(lat, nextSide);
        setLive({
          ...prev,
          sideIndex: nextSide,
          sideSwitchRemainingSec: 0,
          spokenRep: 0,
          confirmedReps: item.reps,
          phase: "exercise_explain",
          message: sideMsg,
        });
        void (async () => {
          await speakRef.current(sideMsg);
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
          await new Promise<void>((resolve) => {
            timersRef.current.push(window.setTimeout(resolve, 500));
          });
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
          await startCountdown(gen);
        })();
        return;
      }
      setLive({
        ...prev,
        sideSwitchRemainingSec: prev.sideSwitchRemainingSec - 1,
      });
    }, 1000);
    return () => window.clearTimeout(id);
  }, [
    live.phase,
    live.paused,
    live.sideSwitchRemainingSec,
    resetVoiceForNextSegment,
    startCountdown,
    tick,
  ]);

  useEffect(() => {
    if (live.phase !== "rest" || live.paused) return;
    if (restCueRef.current.finishing) return;

    const gen = ++flowGenRef.current;
    const initialSec = liveRef.current.restRemainingSec;
    restCueRef.current = {
      startSpoken: false,
      tenSpoken: initialSec <= 10,
      counted: new Set(),
      finishing: false,
      initialSec,
    };

    let cancelled = false;

    const waitSec = () =>
      new Promise<void>((resolve) => {
        timersRef.current.push(window.setTimeout(resolve, 1000));
      });

    void (async () => {
      let remaining = initialSec;

      if (initialSec >= 5) {
        const startMsg = restStartMessage(initialSec);
        restCueRef.current.startSpoken = true;
        setLive((prev) => ({ ...prev, message: startMsg }));
        await speakRef.current(startMsg);
        if (cancelled || gen !== flowGenRef.current || liveRef.current.paused) return;
      }

      while (remaining > 0) {
        if (cancelled || gen !== flowGenRef.current) return;
        if (liveRef.current.paused) {
          await waitSec();
          continue;
        }

        setLive((prev) => ({
          ...prev,
          phase: "rest",
          restRemainingSec: remaining,
          message:
            remaining <= 5
              ? `Recupero: ${remaining} secondi`
              : prev.message.startsWith("Bravissima")
                ? prev.message
                : `Recupero: ${remaining} secondi`,
        }));

        if (remaining === 10 && !restCueRef.current.tenSpoken && initialSec > 10) {
          restCueRef.current.tenSpoken = true;
          await speakRef.current("Ancora dieci secondi.");
          if (cancelled || gen !== flowGenRef.current) return;
        }

        // No spoken 5-4-3-2-1 at rest end — openExercise owns title→3-2-1→Via
        // as one atomic segment (avoids 3-2-1 → title → 3-2-1 Via).
        if (remaining <= 5 && initialSec >= 5 && !restCueRef.current.counted.has(remaining)) {
          restCueRef.current.counted.add(remaining);
        }

        tick(remaining <= 5);
        await waitSec();
        if (cancelled || gen !== flowGenRef.current) return;
        remaining -= 1;
      }

      if (cancelled || gen !== flowGenRef.current) return;
      const state = liveRef.current;
      const item = currentExercise(state);
      if (!item) return;
      restCueRef.current.finishing = true;
      // Rest is only between exercises now (sets chain without pause).
      const endMsg = restEndMessage(false);
      setLive((prev) => ({ ...prev, restRemainingSec: 0, message: endMsg }));
      await speakRef.current(endMsg);
      if (cancelled || gen !== flowGenRef.current || liveRef.current.paused) return;

      restCueRef.current.finishing = false;

      const nextIndex = state.exerciseIndex + 1;
      if (nextIndex >= state.queue.length) {
        enterFeedbackRef.current({ ...state, restRemainingSec: 0 });
      } else {
        openExerciseRef.current(nextIndex, { ...state, restRemainingSec: 0 });
      }
    })();

    return () => {
      cancelled = true;
    };
    // Intentionally only phase/paused — callbacks via refs so identity churn
    // cannot cancel an in-flight rest and silence the next set.
  }, [live.phase, live.paused, tick]);

  /** Legacy entry point — auto flow no longer stops on confirm_reps. */
  const confirmReps = useCallback(
    (_actual: number) => {
      const state = liveRef.current;
      if (state.phase !== "confirm_reps") return;
      proceedAfterSetComplete(state, false);
    },
    [proceedAfterSetComplete],
  );

  const togglePause = useCallback(() => {
    const prev = liveRef.current;
    const nextPaused = !prev.paused;
    if (nextPaused) {
      pauseVoiceRef.current();
      pauseWorkoutMusic();
      // Abort in-flight countdown speech so resume can restart from remaining value.
      if (prev.phase === "countdown") {
        flowGenRef.current += 1;
        stopRef.current();
      }
      let activeElapsedSec = prev.activeElapsedSec;
      if (prev.lastActiveTickAt != null) {
        activeElapsedSec += Math.max(
          0,
          Math.round((Date.now() - prev.lastActiveTickAt) / 1000),
        );
      }
      setLive({
        ...prev,
        paused: true,
        activeElapsedSec,
        lastActiveTickAt: null,
        message: "Sessione in pausa.",
      });
      return;
    }
    resumeVoiceRef.current();
    setLive({
      ...prev,
      paused: false,
      lastActiveTickAt: Date.now(),
      message: "Riprendiamo.",
    });
    if (
      prev.phase === "active_hold" ||
      prev.phase === "active_reps" ||
      prev.phase === "side_switch"
    ) {
      startWorkoutMusic();
    }
    if (prev.phase === "countdown") {
      const gen = ++flowGenRef.current;
      const fromValue = Math.max(1, prev.countdownValue || 3);
      void startCountdown(gen, fromValue);
    }
  }, [startCountdown]);

  const skipSide = useCallback(() => {
    const state = liveRef.current;
    const item = currentExercise(state);
    if (!item) return;
    if (state.sidesTotal <= 1) return;
    const lat = lateralityForItem(item);
    const continuous = isContinuousUnilateralHold(lat.protocol, item);

    if (continuous && state.phase === "active_hold") {
      const perSide = state.holdPerSideSec || item.durationSec || 0;
      if (state.sideIndex === 0 && state.holdRemainingSec > perSide) {
        holdCueRef.current.sideChangeSpoken = true;
        const logs = appendSideLog(state, lat, {
          completed: false,
          skipped: true,
          actualReps: null,
          durationSecCompleted: Math.max(0, perSide * 2 - state.holdRemainingSec),
        });
        const message = continuousSideChangeMessage(lat);
        setLive({
          ...state,
          logs,
          sideIndex: 1,
          holdRemainingSec: perSide,
          message,
        });
        speakNow(message);
        return;
      }
      cancelFlow();
      finishCurrentSide(
        { ...state, sideIndex: 1 },
        {
          actualReps: null,
          durationSecCompleted: perSide,
          continuousComplete: true,
        },
      );
      return;
    }

    cancelFlow();
    const elapsed =
      item.durationSec && !item.reps
        ? Math.max(0, (item.durationSec ?? 0) - state.holdRemainingSec)
        : null;
    finishCurrentSide(state, {
      actualReps: item.reps ? state.spokenRep || 0 : null,
      durationSecCompleted: elapsed,
      skipped: true,
    });
  }, [cancelFlow, finishCurrentSide, speakNow]);

  const repeatInstructions = useCallback(() => {
    const item = currentExercise(liveRef.current);
    if (!item) return;
    const parts = buildExerciseExplainParts(item);
    const text = parts.map((part) => part.text).join(" ");
    setLive((prev) => ({ ...prev, message: text }));
    void speakSequenceRef.current(parts);
  }, []);

  const skipExercise = useCallback(() => {
    cancelFlow();
    const state = liveRef.current;
    const logs = withLogSlot(state);
    logs[state.exerciseIndex] = {
      ...logs[state.exerciseIndex]!,
      skipped: true,
      notes: "Saltato dall'utente",
    };
    const nextIndex = state.exerciseIndex + 1;
    const nextState = { ...state, logs };
    if (nextIndex >= state.queue.length) {
      enterFeedback(nextState);
    } else {
      openExercise(nextIndex, nextState);
    }
  }, [cancelFlow, openExercise, enterFeedback]);

  /** Go back one exercise and replay title→3-2-1→Via (and demo) for that segment. */
  const previousExercise = useCallback(() => {
    const state = liveRef.current;
    if (state.exerciseIndex <= 0) return;
    if (
      state.phase === "idle" ||
      state.phase === "feedback" ||
      state.phase === "summary" ||
      state.phase === "prep"
    ) {
      return;
    }
    // Abort current cue/timers so the previous open starts a clean speakSequence
    // (title only — never Ripeti/explain leftovers).
    cancelFlow();
    stopWorkoutMusic();
    const prevIndex = state.exerciseIndex - 1;
    openExercise(
      prevIndex,
      {
        ...state,
        restRemainingSec: 0,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        sideSwitchRemainingSec: 0,
        paused: false,
      },
      // Hard reset even when returning to exercise 0 (same as Salta → next).
      { softVoiceReset: false },
    );
  }, [cancelFlow, openExercise]);

  const markTooEasy = useCallback(() => {
    const state = liveRef.current;
    const logs = withLogSlot(state);
    logs[state.exerciseIndex] = {
      ...logs[state.exerciseIndex]!,
      feedback: "too_easy",
    };
    setLive((prev) => ({
      ...prev,
      logs,
      message:
        "Segnato come troppo facile. Un eventuale aumento (serie o rip o carico) richiederà la tua conferma: non aumentiamo tutto insieme.",
    }));
    void speakRef.current(
      "Ok, troppo facile. Per aumentare serve la tua conferma, un passo alla volta.",
    );
  }, []);

  const markTooHard = useCallback(() => {
    const state = liveRef.current;
    const logs = withLogSlot(state);
    logs[state.exerciseIndex] = {
      ...logs[state.exerciseIndex]!,
      feedback: "too_hard",
    };
    pauseVoiceRef.current();
    setLive({
      ...state,
      logs,
      paused: true,
      phase: "adjust",
      message:
        "Ho messo in pausa. Puoi ridurre serie, ripetizioni o carico, aumentare il recupero, oppure saltare l'esercizio.",
    });
    void speakRef.current(
      "Va bene rallentare. Scegli se ridurre carico, ripetizioni, aumentare il recupero o saltare.",
    );
  }, []);

  const applyAdjustment = useCallback(
    (partial: {
      sets?: number;
      reps?: number;
      restSec?: number;
      loadKg?: number | null;
      skip?: boolean;
    }) => {
      if (partial.skip) {
        skipExercise();
        return;
      }
      setLive((prev) => {
        const queue = [...prev.queue];
        const item = queue[prev.exerciseIndex];
        if (!item) return prev;
        queue[prev.exerciseIndex] = {
          ...item,
          sets: partial.sets ?? item.sets,
          reps: partial.reps ?? item.reps,
          restSec: partial.restSec ?? item.restSec,
          loadKg: partial.loadKg === undefined ? item.loadKg : partial.loadKg,
        };
        return {
          ...prev,
          queue,
          paused: false,
          phase: "exercise_intro",
          message: "Ok, ripartiamo con l'adattamento.",
        };
      });
      resumeVoiceRef.current();
      void speakRef.current("Perfetto. Ripartiamo con l'adattamento.");
    },
    [skipExercise],
  );

  const reportPain = useCallback(() => {
    clearTimers();
    stopRef.current();
    const state = liveRef.current;
    const logs = withLogSlot(state);
    logs[state.exerciseIndex] = {
      ...logs[state.exerciseIndex]!,
      feedback: "pain",
      skipped: true,
      notes: "Interrotto per dolore",
    };
    setLive({
      ...state,
      logs,
      interruptedForPain: true,
      paused: true,
      phase: "pain",
      message: SAFETY_PAIN_MESSAGE,
    });
    void speakRef.current(SAFETY_PAIN_MESSAGE);
  }, [clearTimers]);

  const endFromPain = useCallback(() => {
    enterFeedback({ ...liveRef.current, interruptedForPain: true }, "pain");
  }, [enterFeedback]);

  const abortSession = useCallback(() => {
    cancelFlow();
    const state = liveRef.current;
    if (state.startedAt && state.phase !== "summary" && state.phase !== "feedback") {
      saveLiveSessionSnapshot({ ...state, paused: true });
      setHasInterrupted(true);
    } else {
      clearLiveSessionSnapshot();
    }
    setLive(createEmptyLive());
  }, [cancelFlow]);

  /** Termina e salva progressi parziali — non avanza il programma. */
  const discardInterrupted = useCallback(() => {
    finishPendingWorkout();
    clearLiveSessionSnapshot();
    setHasInterrupted(false);
    const profile = readUserProfile();
    if (profile?.interruptedSession) {
      writeUserProfile({ ...profile, interruptedSession: null });
    }
  }, []);

  /**
   * End the active session now: stop audio, persist a partial record once,
   * clear resume markers, reset live state. Caller should navigate Home.
   */
  const endAndSave = useCallback(() => {
    cancelFlow();
    stopWorkoutMusic();
    pauseWorkoutMusic();
    const state = liveRef.current;
    if (
      state.startedAt &&
      state.queue.length > 0 &&
      state.phase !== "summary" &&
      state.phase !== "feedback" &&
      state.phase !== "idle"
    ) {
      // Snapshot current progress then finalize as a single partial history row.
      saveLiveSessionSnapshot({ ...state, paused: true });
      finishPendingWorkout();
    } else {
      clearLiveSessionSnapshot();
      const profile = readUserProfile();
      if (profile?.interruptedSession) {
        writeUserProfile({ ...profile, interruptedSession: null });
      }
    }
    setHasInterrupted(false);
    setLive(createEmptyLive());
  }, [cancelFlow]);

  const finishSession = useCallback(() => {
    enterFeedback(liveRef.current);
  }, [enterFeedback]);

  // Keep session transition refs current without re-subscribing rest effects.
  prepareNextSetRef.current = prepareNextSet;
  openExerciseRef.current = openExercise;
  enterFeedbackRef.current = enterFeedback;

  // Rebind after Strict Mode remount so in-flight speakSequence onPart still works.
  sessionRuntime.flowGenRef = flowGenRef;
  sessionRuntime.liveRef = liveRef;
  sessionRuntime.setLive = setLive;
  sessionRuntime.beginActiveWork = beginActiveWork;
  sessionRuntime.tick = tick;

  return {
    live,
    week,
    current: currentExercise(live),
    hasInterrupted,
    preparePreferredSession,
    prepareSession,
    confirmReadyStart,
    continueAfterWelcome,
    resumeInterrupted,
    discardInterrupted,
    endAndSave,
    unlockSessionAudio,
    startCountdown,
    confirmReps,
    togglePause,
    repeatInstructions,
    previousExercise,
    skipExercise,
    skipSide,
    markTooEasy,
    markTooHard,
    applyAdjustment,
    reportPain,
    endFromPain,
    abortSession,
    finishSession,
    submitFeedback,
  };
}
