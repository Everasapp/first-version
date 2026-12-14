"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { everaVoice } from "@/src/lib/evera/voice-service";
import {
  averageSpeedMps,
  estimateCaloriesKcal,
  estimateDistanceFromSteps,
  strideMetersFromHeightCm,
} from "./estimates";
import { acceptGpsSegment, haversineMeters } from "./geoDistance";
import { requestPersistentStorage } from "@/src/lib/persist/idb";
import {
  appendWalkSession,
  clearLiveWalkSnapshot,
  ensureWalkStorageHydrated,
  readLiveWalkSnapshot,
  readWalkVoiceEnabled,
  saveLiveWalkSnapshot,
  upsertWalkSession,
  walkRecordFromLive,
  writeWalkVoiceEnabled,
} from "./storage";
import {
  motionApiSupported,
  requestMotionPermission,
  StepDetector,
} from "./stepDetector";
import type { LiveWalkSnapshot, WalkPhase, WalkSessionRecord } from "./types";
import {
  walkEndMessage,
  walkMilestoneMessage,
  walkMotionInterruptedMessage,
  walkPauseMessage,
  walkResumeMessage,
  walkStartMessage,
} from "./voiceCues";
import { requestWakeLock, type WakeLockHandle, wakeLockSupported } from "./wakeLock";

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `walk-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export type WalkLiveStats = {
  steps: number;
  durationSec: number;
  distanceMeters: number | null;
  distanceSource: LiveWalkSnapshot["distanceSource"];
  caloriesKcal: number | null;
  averageSpeedMps: number | null;
  paused: boolean;
  motionInterrupted: boolean;
  gpsUnavailable: boolean;
  motionSupported: boolean;
  gpsSupported: boolean;
  wakeLockActive: boolean;
};

const EMPTY_STATS: WalkLiveStats = {
  steps: 0,
  durationSec: 0,
  distanceMeters: null,
  distanceSource: "unavailable",
  caloriesKcal: null,
  averageSpeedMps: null,
  paused: false,
  motionInterrupted: false,
  gpsUnavailable: false,
  motionSupported: false,
  gpsSupported: false,
  wakeLockActive: false,
};

export function useWalkSession(options?: { heightCm?: number | null; weightKg?: number | null }) {
  const heightCm = options?.heightCm ?? null;
  const weightKg = options?.weightKg ?? null;

  const [phase, setPhase] = useState<WalkPhase>("idle");
  const [stats, setStats] = useState<WalkLiveStats>(EMPTY_STATS);
  const [lastRecord, setLastRecord] = useState<WalkSessionRecord | null>(null);
  const [voiceEnabled, setVoiceEnabledState] = useState(true);
  const [permissionNote, setPermissionNote] = useState<string | null>(null);
  const [recoverable, setRecoverable] = useState<LiveWalkSnapshot | null>(null);

  const detectorRef = useRef(new StepDetector());
  const idRef = useRef<string | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const elapsedActiveMsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const stepsRef = useRef(0);
  const gpsDistanceRef = useRef(0);
  const usedGpsRef = useRef(false);
  const lastGpsRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  const pausedRef = useRef(false);
  const motionInterruptedRef = useRef(false);
  const gpsUnavailableRef = useRef(false);
  const voiceEnabledRef = useRef(true);
  const announcedStepsRef = useRef(new Set<number>());
  const announcedMinutesRef = useRef(new Set<number>());
  const wakeRef = useRef<WakeLockHandle | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const motionHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);

  const stride = strideMetersFromHeightCm(heightCm);

  const recomputeDerived = useCallback(
    (steps: number, durationSec: number, gpsMeters: number, usedGps: boolean) => {
      let distanceMeters: number | null = null;
      let distanceSource: LiveWalkSnapshot["distanceSource"] = "unavailable";
      if (usedGps && gpsMeters > 0) {
        distanceMeters = Math.round(gpsMeters * 10) / 10;
        distanceSource = "gps";
      } else {
        const est = estimateDistanceFromSteps(steps, stride);
        if (est) {
          distanceMeters = est.meters;
          distanceSource = est.source;
        }
      }
      const caloriesKcal = estimateCaloriesKcal({
        steps,
        distanceMeters,
        durationSec,
        weightKg,
      });
      return {
        distanceMeters,
        distanceSource,
        caloriesKcal,
        averageSpeedMps: averageSpeedMps(distanceMeters, durationSec),
      };
    },
    [stride, weightKg],
  );

  const persistLive = useCallback(() => {
    const id = idRef.current;
    const startedAt = startedAtRef.current;
    if (!id || !startedAt) return;
    const durationSec = Math.floor(elapsedActiveMsRef.current / 1000);
    const derived = recomputeDerived(
      stepsRef.current,
      durationSec,
      gpsDistanceRef.current,
      usedGpsRef.current,
    );
    const snap: LiveWalkSnapshot = {
      id,
      startedAt,
      updatedAt: Date.now(),
      elapsedActiveMs: elapsedActiveMsRef.current,
      steps: stepsRef.current,
      distanceMeters: derived.distanceMeters,
      distanceSource: derived.distanceSource,
      caloriesKcal: derived.caloriesKcal,
      paused: pausedRef.current,
      motionInterrupted: motionInterruptedRef.current,
      gpsUnavailable: gpsUnavailableRef.current,
      lastLat: lastGpsRef.current?.lat ?? null,
      lastLng: lastGpsRef.current?.lng ?? null,
    };
    saveLiveWalkSnapshot(snap);
    // Progressive history so calendar/history survive browser close.
    upsertWalkSession(walkRecordFromLive(snap, "in_progress"));
  }, [recomputeDerived]);

  const pushStats = useCallback(() => {
    const durationSec = Math.floor(elapsedActiveMsRef.current / 1000);
    const derived = recomputeDerived(
      stepsRef.current,
      durationSec,
      gpsDistanceRef.current,
      usedGpsRef.current,
    );
    setStats({
      steps: stepsRef.current,
      durationSec,
      distanceMeters: derived.distanceMeters,
      distanceSource: derived.distanceSource,
      caloriesKcal: derived.caloriesKcal,
      averageSpeedMps: derived.averageSpeedMps,
      paused: pausedRef.current,
      motionInterrupted: motionInterruptedRef.current,
      gpsUnavailable: gpsUnavailableRef.current,
      motionSupported: motionApiSupported(),
      gpsSupported: typeof navigator !== "undefined" && "geolocation" in navigator,
      wakeLockActive: wakeRef.current != null,
    });
  }, [recomputeDerived]);

  const speakIfEnabled = useCallback((text: string) => {
    if (!voiceEnabledRef.current) return;
    void everaVoice.speak(text);
  }, []);

  const stopSensors = useCallback(() => {
    if (motionHandlerRef.current) {
      window.removeEventListener("devicemotion", motionHandlerRef.current);
      motionHandlerRef.current = null;
    }
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (visibilityHandlerRef.current) {
      document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
      visibilityHandlerRef.current = null;
    }
    void wakeRef.current?.release();
    wakeRef.current = null;
  }, []);

  const startSensors = useCallback(() => {
    detectorRef.current.reset();

    const onMotion = (event: DeviceMotionEvent) => {
      if (pausedRef.current) return;
      const acc = event.accelerationIncludingGravity;
      if (!acc || acc.x == null || acc.y == null || acc.z == null) {
        if (!motionInterruptedRef.current) {
          motionInterruptedRef.current = true;
          speakIfEnabled(walkMotionInterruptedMessage());
          pushStats();
          persistLive();
        }
        return;
      }
      const now = performance.now();
      if (detectorRef.current.push(acc.x, acc.y, acc.z, now)) {
        stepsRef.current += 1;
        const durationSec = Math.floor(elapsedActiveMsRef.current / 1000);
        const msg = walkMilestoneMessage({
          steps: stepsRef.current,
          durationSec,
          announcedSteps: announcedStepsRef.current,
          announcedMinutes: announcedMinutesRef.current,
        });
        if (msg) speakIfEnabled(msg);
        pushStats();
      }
    };
    motionHandlerRef.current = onMotion;
    window.addEventListener("devicemotion", onMotion);

    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          if (pausedRef.current) return;
          const { latitude, longitude, accuracy } = pos.coords;
          const t = pos.timestamp;
          const prev = lastGpsRef.current;
          if (prev) {
            const d = haversineMeters(prev.lat, prev.lng, latitude, longitude);
            const elapsed = t - prev.t;
            if (
              acceptGpsSegment({
                distanceMeters: d,
                accuracyMeters: accuracy,
                elapsedMs: elapsed,
              })
            ) {
              gpsDistanceRef.current += d;
              usedGpsRef.current = true;
              pushStats();
            }
          }
          lastGpsRef.current = { lat: latitude, lng: longitude, t };
          gpsUnavailableRef.current = false;
        },
        () => {
          gpsUnavailableRef.current = true;
          pushStats();
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
      );
    } else {
      gpsUnavailableRef.current = true;
    }

    const onVis = () => {
      if (document.visibilityState === "hidden") {
        // PWA cannot reliably count steps in background — flag interruption.
        if (!pausedRef.current) {
          motionInterruptedRef.current = true;
          persistLive();
          pushStats();
        }
      } else if (document.visibilityState === "visible" && !pausedRef.current) {
        void requestWakeLock().then((h) => {
          wakeRef.current = h;
          pushStats();
        });
      }
    };
    visibilityHandlerRef.current = onVis;
    document.addEventListener("visibilitychange", onVis);

    void requestWakeLock().then((h) => {
      wakeRef.current = h;
      pushStats();
    });
  }, [persistLive, pushStats, speakIfEnabled]);

  // Active elapsed timer — persist at least every 5s while active or paused.
  useEffect(() => {
    if (phase !== "active" && phase !== "paused") return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      if (phase === "active") {
        const now = Date.now();
        if (lastTickRef.current != null) {
          elapsedActiveMsRef.current += now - lastTickRef.current;
        }
        lastTickRef.current = now;
        const durationSec = Math.floor(elapsedActiveMsRef.current / 1000);
        const msg = walkMilestoneMessage({
          steps: stepsRef.current,
          durationSec,
          announcedSteps: announcedStepsRef.current,
          announcedMinutes: announcedMinutesRef.current,
        });
        if (msg) speakIfEnabled(msg);
      }
      pushStats();
      if (tick % 5 === 0) persistLive();
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, persistLive, pushStats, speakIfEnabled]);

  // Flush on hide / page freeze — do not rely on beforeunload alone.
  useEffect(() => {
    if (phase !== "active" && phase !== "paused") return;
    const flush = () => {
      if (phase === "active" && lastTickRef.current != null) {
        elapsedActiveMsRef.current += Date.now() - lastTickRef.current;
        lastTickRef.current = Date.now();
      }
      persistLive();
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("freeze", flush as EventListener);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("freeze", flush as EventListener);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [phase, persistLive]);

  useEffect(() => {
    ensureWalkStorageHydrated();
    void requestPersistentStorage();
    setVoiceEnabledState(readWalkVoiceEnabled());
    voiceEnabledRef.current = readWalkVoiceEnabled();
    const live = readLiveWalkSnapshot();
    // Keep recoverable indefinitely until user resumes or finishes — no silent drop.
    if (live && live.elapsedActiveMs >= 0) {
      setRecoverable(live);
    }
    setStats((s) => ({
      ...s,
      motionSupported: motionApiSupported(),
      gpsSupported: typeof navigator !== "undefined" && "geolocation" in navigator,
    }));
  }, []);

  useEffect(() => () => stopSensors(), [stopSensors]);

  const setVoiceEnabled = useCallback((enabled: boolean) => {
    voiceEnabledRef.current = enabled;
    setVoiceEnabledState(enabled);
    writeWalkVoiceEnabled(enabled);
  }, []);

  const start = useCallback(async () => {
    setPhase("permission");
    setPermissionNote(null);
    setLastRecord(null);

    if (!motionApiSupported()) {
      setPermissionNote(
        "Questo dispositivo non espone i sensori di movimento alla PWA. I passi non possono essere rilevati qui.",
      );
      setPhase("idle");
      return;
    }

    const motion = await requestMotionPermission();
    if (motion === "denied") {
      setPermissionNote(
        "Autorizzazione movimento negata. Abilitala nelle impostazioni del browser per contare i passi.",
      );
      setPhase("idle");
      return;
    }
    if (motion === "unsupported") {
      setPermissionNote("Sensori di movimento non disponibili in questo browser.");
      setPhase("idle");
      return;
    }

    idRef.current = newId();
    startedAtRef.current = new Date().toISOString();
    elapsedActiveMsRef.current = 0;
    lastTickRef.current = Date.now();
    stepsRef.current = 0;
    gpsDistanceRef.current = 0;
    usedGpsRef.current = false;
    lastGpsRef.current = null;
    pausedRef.current = false;
    motionInterruptedRef.current = false;
    gpsUnavailableRef.current = false;
    announcedStepsRef.current = new Set();
    announcedMinutesRef.current = new Set();
    setRecoverable(null);
    clearLiveWalkSnapshot();

    startSensors();
    setPhase("active");
    pushStats();
    persistLive();
    speakIfEnabled(walkStartMessage());
  }, [persistLive, pushStats, speakIfEnabled, startSensors]);

  const pause = useCallback(() => {
    if (phase !== "active") return;
    pausedRef.current = true;
    if (lastTickRef.current != null) {
      elapsedActiveMsRef.current += Date.now() - lastTickRef.current;
      lastTickRef.current = null;
    }
    setPhase("paused");
    persistLive();
    pushStats();
    speakIfEnabled(walkPauseMessage());
  }, [phase, persistLive, pushStats, speakIfEnabled]);

  const resume = useCallback(() => {
    if (phase !== "paused") return;
    pausedRef.current = false;
    lastTickRef.current = Date.now();
    setPhase("active");
    persistLive();
    pushStats();
    speakIfEnabled(walkResumeMessage());
  }, [phase, persistLive, pushStats, speakIfEnabled]);

  const finishWithStatus = useCallback(
    (status: "completed" | "partial") => {
      if (phase !== "active" && phase !== "paused") return;
      if (lastTickRef.current != null && !pausedRef.current) {
        elapsedActiveMsRef.current += Date.now() - lastTickRef.current;
        lastTickRef.current = null;
      }
      stopSensors();
      const durationSec = Math.floor(elapsedActiveMsRef.current / 1000);
      const derived = recomputeDerived(
        stepsRef.current,
        durationSec,
        gpsDistanceRef.current,
        usedGpsRef.current,
      );
      const record: WalkSessionRecord = {
        id: idRef.current ?? newId(),
        startedAt: startedAtRef.current ?? new Date().toISOString(),
        endedAt: new Date().toISOString(),
        durationSec,
        steps: stepsRef.current,
        distanceMeters: derived.distanceMeters,
        distanceSource: derived.distanceSource,
        caloriesKcal: derived.caloriesKcal,
        averageSpeedMps: derived.averageSpeedMps,
        motionInterrupted: motionInterruptedRef.current,
        gpsUnavailable: gpsUnavailableRef.current,
        status,
      };
      appendWalkSession(record);
      setLastRecord(record);
      setPhase("summary");
      pushStats();
      speakIfEnabled(walkEndMessage(record.steps, record.durationSec));
    },
    [phase, pushStats, recomputeDerived, speakIfEnabled, stopSensors],
  );

  const finish = useCallback(() => {
    finishWithStatus("completed");
  }, [finishWithStatus]);

  /** Termina e salva progressi (partial) — from recovery or mid-session. */
  const finishPartial = useCallback(() => {
    if (phase === "active" || phase === "paused") {
      finishWithStatus("partial");
      return;
    }
    const live = recoverable ?? readLiveWalkSnapshot();
    if (!live) return;
    const record = walkRecordFromLive(live, "partial");
    appendWalkSession(record);
    setLastRecord(record);
    setRecoverable(null);
    setPhase("summary");
    setStats({
      ...EMPTY_STATS,
      steps: record.steps,
      durationSec: record.durationSec,
      distanceMeters: record.distanceMeters,
      distanceSource: record.distanceSource,
      caloriesKcal: record.caloriesKcal,
      averageSpeedMps: record.averageSpeedMps,
      motionInterrupted: record.motionInterrupted,
      gpsUnavailable: record.gpsUnavailable,
      motionSupported: motionApiSupported(),
      gpsSupported: typeof navigator !== "undefined" && "geolocation" in navigator,
    });
  }, [finishWithStatus, phase, recoverable]);

  const discard = useCallback(() => {
    // Prefer saving partial progress over silent discard when there is progress.
    const live = recoverable ?? readLiveWalkSnapshot();
    if (live && (live.steps > 0 || live.elapsedActiveMs >= 15_000)) {
      appendWalkSession(walkRecordFromLive(live, "partial"));
    }
    stopSensors();
    clearLiveWalkSnapshot();
    idRef.current = null;
    startedAtRef.current = null;
    setPhase("idle");
    setStats(EMPTY_STATS);
    setLastRecord(null);
    setRecoverable(null);
  }, [recoverable, stopSensors]);

  const resumeRecovered = useCallback(() => {
    const live = recoverable;
    if (!live) return;
    idRef.current = live.id;
    startedAtRef.current = live.startedAt;
    elapsedActiveMsRef.current = live.elapsedActiveMs;
    stepsRef.current = live.steps;
    gpsDistanceRef.current =
      live.distanceSource === "gps" && live.distanceMeters != null
        ? live.distanceMeters
        : 0;
    usedGpsRef.current = live.distanceSource === "gps";
    lastGpsRef.current =
      live.lastLat != null && live.lastLng != null
        ? { lat: live.lastLat, lng: live.lastLng, t: Date.now() }
        : null;
    pausedRef.current = false;
    motionInterruptedRef.current = live.motionInterrupted;
    gpsUnavailableRef.current = live.gpsUnavailable;
    lastTickRef.current = Date.now();
    setRecoverable(null);
    void (async () => {
      const motion = await requestMotionPermission();
      if (motion !== "granted") {
        setPermissionNote("Non posso riprendere senza autorizzazione ai sensori.");
        return;
      }
      startSensors();
      setPhase("active");
      pushStats();
      persistLive();
    })();
  }, [persistLive, pushStats, recoverable, startSensors]);

  return {
    phase,
    stats,
    lastRecord,
    permissionNote,
    voiceEnabled,
    setVoiceEnabled,
    wakeLockSupported: wakeLockSupported(),
    recoverable,
    start,
    pause,
    resume,
    finish,
    finishPartial,
    discard,
    resumeRecovered,
  };
}
