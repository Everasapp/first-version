"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEveraVoice } from "@/src/hooks/useEveraVoice";
import { readUserProfile, writeUserProfile } from "@/src/profile/storage";
import { advanceSessionCursor } from "../engine/rotation";
import { SAFETY_PAIN_MESSAGE } from "../safety";
import { appendWorkoutSession, readProgramSettings, readWorkoutHistory } from "../storage";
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
import { buildSessionQueue, equipmentForBlock } from "./buildQueue";
import {
  clearLiveSessionSnapshot,
  readLiveSessionSnapshot,
  saveLiveSessionSnapshot,
} from "./livePersistence";
import {
  buildExerciseIntroParts,
  countdownWord,
  restEndMessage,
  restStartMessage,
} from "./sessionSpeech";
import {
  confirmRepsMessage,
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
  sideSwitchMessage,
} from "./sessionLaterality";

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
  };
}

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

/** Record a finished set into logs (idempotent for the current setIndex). */
function recordFinishedSet(
  state: LiveSessionState,
  actual: number,
): SessionExerciseLog[] {
  const logs = withLogSlot(state);
  const entry = { ...logs[state.exerciseIndex]! };
  const expectedLen = state.setIndex + 1;
  if (entry.actualReps.length >= expectedLen) {
    const nextReps = [...entry.actualReps];
    nextReps[expectedLen - 1] = actual;
    entry.actualReps = nextReps;
  } else {
    entry.actualReps = [...entry.actualReps, actual];
  }
  entry.completedSets = entry.actualReps.length;
  entry.skipped = false;
  logs[state.exerciseIndex] = entry;
  return logs;
}

function ratingToOverall(rating: SessionDifficultyRating): DifficultyFeedback {
  if (rating === "too_easy") return "too_easy";
  if (rating === "too_hard") return "too_hard";
  return "ok";
}

function primaryDoneToday(history: WorkoutSessionRecord[]): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return history.some(
    (session) =>
      session.startedAt.slice(0, 10) === today &&
      session.completionPercent >= 50 &&
      (session.sessionKind ?? "primary") === "primary",
  );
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
  const openExerciseRef = useRef<(index: number, state: LiveSessionState) => void>(
    () => undefined,
  );
  const enterFeedbackRef = useRef<(state: LiveSessionState) => void>(() => undefined);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const cancelFlow = useCallback(() => {
    flowGenRef.current += 1;
    clearTimers();
    stopRef.current();
  }, [clearTimers]);

  const resetVoiceForNextSegment = useCallback(() => {
    everaVoice.resetEngine();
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

  useEffect(
    () => () => {
      cancelFlow();
    },
    [cancelFlow],
  );

  useEffect(() => {
    if (live.phase === "idle" || live.phase === "prep") return;
    if (live.startedAt) saveLiveSessionSnapshot(live);
  }, [live]);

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

  /** Music only during active exercise work (+ side switch); never during rest. */
  useEffect(() => {
    const workPhase =
      live.phase === "active_hold" ||
      live.phase === "active_reps" ||
      live.phase === "side_switch";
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
  }, [live.phase, live.paused]);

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
      const durationSec = Math.max(
        1,
        Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 1000),
      );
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
        id: `ws-${Date.now()}`,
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
      };
      return record;
    },
    [],
  );

  const enterFeedback = useCallback(
    (state: LiveSessionState, overall: DifficultyFeedback | null = "ok") => {
      cancelFlow();
      clearLiveSessionSnapshot();
      const pending = buildPendingRecord(state, overall);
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
      rating: SessionDifficultyRating;
      problematicExerciseIds: string[];
    }) => {
      if (persistLockRef.current) return;
      const state = liveRef.current;
      const pending = state.pendingRecord;
      if (!pending) return;
      persistLockRef.current = true;

      const overall =
        state.interruptedForPain || input.rating === "too_hard"
          ? state.interruptedForPain
            ? "pain"
            : "too_hard"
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
    const item = currentExercise(liveRef.current);
    if (!item) return;
    unlockSessionAudio();
    const lat = lateralityForItem(item);
    const continuous = isContinuousUnilateralHold(lat.protocol, item);
    const sideHint =
      lat.protocol === "unilateral_sequential"
        ? currentSideHint(continuous ? 0 : liveRef.current.sideIndex, lat)
        : "";
    holdCueRef.current = { sideChangeSpoken: false, endCounted: new Set() };
    startWorkoutMusic();
    if (item.durationSec && !item.reps) {
      const perSide = item.durationSec;
      const total = continuous ? perSide * 2 : perSide;
      setLive((prev) => ({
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
      setLive((prev) => ({
        ...prev,
        phase: "active_reps",
        holdPerSideSec: 0,
        spokenRep: 0,
        message: `Via. Segui il mio conteggio, senza fretta.${sideHint}`,
      }));
    }
  }, [unlockSessionAudio]);

  const startCountdown = useCallback(
    async (expectedGen?: number, fromValue = 3) => {
      const gen = expectedGen ?? ++flowGenRef.current;
      clearTimers();
      if (liveRef.current.paused) return;
      if (gen !== flowGenRef.current) return;
      unlockSessionAudio();

      const startAt = Math.max(1, Math.min(3, fromValue));
      setLive((prev) => ({
        ...prev,
        phase: "countdown",
        countdownValue: startAt,
        message:
          startAt === 3
            ? "Preparati. Iniziamo tra tre…"
            : `Riprendiamo da ${countdownWord(startAt as 1 | 2 | 3)}…`,
      }));

      if (startAt === 3) {
        await speakRef.current("Preparati. Iniziamo tra");
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
      }

      for (let value = startAt; value >= 1; value -= 1) {
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        setLive((prev) => ({
          ...prev,
          phase: "countdown",
          countdownValue: value,
          message: `${countdownWord(value as 1 | 2 | 3)}…`,
        }));
        tick(true);
        await speakRef.current(countdownWord(value as 1 | 2 | 3));
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        await new Promise<void>((resolve) => {
          timersRef.current.push(window.setTimeout(resolve, 280));
        });
      }

      if (gen !== flowGenRef.current || liveRef.current.paused) return;
      tick(true);
      setLive((prev) => ({ ...prev, message: "Via!" }));
      await speakRef.current("Via!");
      if (gen !== flowGenRef.current || liveRef.current.paused) return;
      beginActiveWork();
    },
    [beginActiveWork, clearTimers, tick, unlockSessionAudio],
  );

  const openExercise = useCallback(
    (index: number, state: LiveSessionState) => {
      const item = state.queue[index];
      if (!item) return;
      const gen = ++flowGenRef.current;
      stopRef.current();
      clearTimers();

      const blockLabel =
        item.block === "warmup"
          ? "Riscaldamento"
          : item.block === "cooldown"
            ? "Defaticamento"
            : "Parte principale";
      const blockChanged = state.announcedBlock !== item.block;
      const equipment = blockChanged
        ? equipmentForBlock(state.queue, item.block)
        : [];
      const equipmentNote =
        blockChanged && equipment.length > 0
          ? ` Per questo blocco prepara: ${equipment.join(", ")}.`
          : blockChanged
            ? " Corpo libero per questo blocco."
            : "";
      const lat = lateralityForItem(item);
      const sequential = lat.protocol === "unilateral_sequential";
      const sidesTotal = sequential ? 2 : 1;
      const parts = buildExerciseIntroParts(item, { blockLabel, equipmentNote });
      const message = parts.map((part) => part.text).join(" ");
      const logs = withLogSlot({ ...state, exerciseIndex: index });
      setLive({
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
        message,
        logs,
        paused: false,
        announcedBlock: item.block,
      });

      void (async () => {
        unlockSessionAudio();
        resetVoiceForNextSegment();
        const ok = await speakSequenceRef.current(parts);
        if (!ok || gen !== flowGenRef.current) return;
        if (liveRef.current.paused) return;
        setLive((prev) => ({
          ...prev,
          phase: "exercise_explain",
          message: sequential
            ? `${sideAnnounceMessage(lat, 0)} Preparati.`
            : "Preparati per iniziare.",
        }));
        if (sequential) {
          await speakRef.current(sideAnnounceMessage(lat, 0));
          if (gen !== flowGenRef.current || liveRef.current.paused) return;
        }
        await new Promise<void>((resolve) => {
          timersRef.current.push(window.setTimeout(resolve, 700));
        });
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        await startCountdown();
      })();
    },
    [clearTimers, resetVoiceForNextSegment, startCountdown, unlockSessionAudio],
  );

  const prepareNextSet = useCallback(
    (state: LiveSessionState, nextSet: number) => {
      const item = currentExercise(state);
      if (!item) return;
      // Fresh flow + hard speech reset so set 2+ cannot inherit a stuck engine
      // or a cancelled generation from the previous rest chain.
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
        await new Promise<void>((resolve) => {
          timersRef.current.push(window.setTimeout(resolve, 600));
        });
        if (gen !== flowGenRef.current || liveRef.current.paused) return;
        // Fresh countdown generation — do not reuse rest/set gen (avoids abort).
        await startCountdown();
      })();
    },
    [resetVoiceForNextSegment, startCountdown],
  );

  const prepareSession = useCallback(
    (sessionKind: "primary" | "secondary_mobility" = "primary") => {
      clearTimers();
      stopRef.current();
      persistLockRef.current = false;
      const settings = readProgramSettings();
      const built = buildSessionQueue(settings, { sessionKind });
      if (built.queue.length === 0) return;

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

      setWeek(built.week);
      setLive({
        phase: "prep",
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
        startedAt: null,
        interruptedForPain: false,
        prep: built.prep,
        pendingRecord: null,
        announcedBlock: null,
      });
      void speakRef.current(built.prep.everaIntro);
    },
    [clearTimers],
  );

  /** Preferred entry: picks secondary mobility if primary already done today and day allows 2. */
  const preparePreferredSession = useCallback(() => {
    const profile = readUserProfile();
    const history = readWorkoutHistory();
    if (profile) {
      const todayIndex = (() => {
        const js = new Date().getDay();
        return (js === 0 ? 6 : js - 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
      })();
      const slot = profile.schedule.find((s) => s.dayOfWeek === todayIndex);
      if (slot?.sessionsOnDay === 2 && primaryDoneToday(history)) {
        prepareSession("secondary_mobility");
        return;
      }
    }
    prepareSession("primary");
  }, [prepareSession]);

  const confirmReadyStart = useCallback(() => {
    const state = liveRef.current;
    if (state.phase !== "prep" || !state.prep) return;
    const welcome = `${state.prep.everaIntro} Quando sei pronta partiamo con il riscaldamento.`;
    const startedAt = new Date().toISOString();
    setLive({
      ...state,
      phase: "welcome",
      startedAt,
      message: welcome,
    });

    const profile = readUserProfile();
    if (profile) {
      writeUserProfile({
        ...profile,
        interruptedSession: {
          level: profile.level,
          sessionIndex: state.prep.sessionIndex ?? 0,
          sessionId: `live-${startedAt}`,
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
    const snapshot = readLiveSessionSnapshot();
    if (!snapshot) {
      setHasInterrupted(false);
      return;
    }
    clearTimers();
    stopRef.current();
    setWeek(snapshot.prep?.sessionNumber ?? 1);
    setLive({ ...snapshot, paused: true, message: "Sessione ripresa. Premi Riprendi per continuare." });
    setHasInterrupted(false);
  }, [clearTimers]);

  const goToConfirmOrRestAfterSides = useCallback(
    (state: LiveSessionState, actual: number, isHold: boolean) => {
      const logs = recordFinishedSet(state, actual);
      const item = currentExercise(state);
      if (!item) return;
      if (isHold) {
        const moreSets = state.setIndex + 1 < item.sets;
        const moreExercises = state.exerciseIndex + 1 < state.queue.length;
        const nextState = { ...state, logs, confirmedReps: actual, holdRemainingSec: 0 };
        if (!moreSets) {
          speakNow(exerciseCompleteMessage(item.definition.nameIt));
        }
        if (moreSets || (item.block === "main" && item.restSec > 0 && moreExercises)) {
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
        return;
      }
      const confirmMsg = confirmRepsMessage();
      setLive({
        ...state,
        logs,
        holdRemainingSec: 0,
        phase: "confirm_reps",
        confirmedReps: actual,
        message:
          "Ho contato le ripetizioni guidate. Ora indica quante ne hai eseguite davvero.",
      });
      speakNow(confirmMsg);
    },
    [enterFeedback, openExercise, speakNow],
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
      const sequential = lat.protocol === "unilateral_sequential";
      const continuous = isContinuousUnilateralHold(lat.protocol, item);

      stopWorkoutMusic();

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
        goToConfirmOrRestAfterSides(withLogs, 1, true);
        return;
      }

      const logs = appendSideLog(state, lat, {
        completed: !payload.skipped,
        skipped: Boolean(payload.skipped),
        actualReps: payload.actualReps,
        durationSecCompleted: payload.durationSecCompleted,
      });
      const withLogs = {
        ...state,
        logs,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        spokenRep: 0,
      };
      const moreSides =
        sequential && !continuous && state.sideIndex + 1 < state.sidesTotal;

      if (moreSides) {
        const switchSec = lat.sideSwitchSec;
        setLive({
          ...withLogs,
          phase: "side_switch",
          sideSwitchRemainingSec: switchSec,
          message: sideSwitchMessage(lat),
        });
        void speakRef.current(sideSwitchMessage(lat));
        return;
      }

      const actual =
        payload.actualReps ??
        (payload.durationSecCompleted != null ? 1 : item.reps ?? 1);
      const isHold = Boolean(item.durationSec && !item.reps);
      goToConfirmOrRestAfterSides(withLogs, actual, isHold);
    },
    [goToConfirmOrRestAfterSides],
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

      if (nextRemaining <= 3 && nextRemaining >= 1) {
        if (!holdCueRef.current.endCounted.has(nextRemaining)) {
          holdCueRef.current.endCounted.add(nextRemaining);
          speakNow(countdownWord(nextRemaining as 1 | 2 | 3));
        }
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
          await startCountdown();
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

        if (remaining <= 5 && initialSec >= 5 && !restCueRef.current.counted.has(remaining)) {
          restCueRef.current.counted.add(remaining);
          await speakRef.current(countdownWord(remaining));
          if (cancelled || gen !== flowGenRef.current) return;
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
      const moreSets = state.setIndex + 1 < item.sets;
      const endMsg = restEndMessage(moreSets);
      setLive((prev) => ({ ...prev, restRemainingSec: 0, message: endMsg }));
      await speakRef.current(endMsg);
      if (cancelled || gen !== flowGenRef.current || liveRef.current.paused) return;

      // Clear finishing before leaving rest so the next rest can start.
      restCueRef.current.finishing = false;

      if (moreSets) {
        prepareNextSetRef.current({ ...state, restRemainingSec: 0 }, state.setIndex + 1);
        return;
      }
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

  const confirmReps = useCallback(
    (actual: number) => {
      const state = liveRef.current;
      const item = currentExercise(state);
      if (!item) return;
      const safeActual = Number.isFinite(actual) ? Math.max(0, actual) : item.reps ?? 1;
      const logs = recordFinishedSet(state, safeActual);

      const moreSets = state.setIndex + 1 < item.sets;
      const moreExercises = state.exerciseIndex + 1 < state.queue.length;
      const nextState = { ...state, logs, confirmedReps: safeActual };

      if (!moreSets) {
        speakNow(exerciseCompleteMessage(item.definition.nameIt));
      }

      if (moreSets || (item.block === "main" && item.restSec > 0 && moreExercises)) {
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
    [openExercise, enterFeedback, speakNow],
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
      setLive({ ...prev, paused: true, message: "Sessione in pausa." });
      return;
    }
    resumeVoiceRef.current();
    setLive({ ...prev, paused: false, message: "Riprendiamo." });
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
    const parts = buildExerciseIntroParts(item, {
      blockLabel: "",
      equipmentNote: "",
    });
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

  const discardInterrupted = useCallback(() => {
    clearLiveSessionSnapshot();
    setHasInterrupted(false);
    const profile = readUserProfile();
    if (profile?.interruptedSession) {
      writeUserProfile({ ...profile, interruptedSession: null });
    }
  }, []);

  const finishSession = useCallback(() => {
    enterFeedback(liveRef.current);
  }, [enterFeedback]);

  // Keep session transition refs current without re-subscribing rest effects.
  prepareNextSetRef.current = prepareNextSet;
  openExerciseRef.current = openExercise;
  enterFeedbackRef.current = enterFeedback;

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
    startCountdown,
    confirmReps,
    togglePause,
    repeatInstructions,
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
