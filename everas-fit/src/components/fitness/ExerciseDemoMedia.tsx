"use client";

import { useEffect, useRef, useState } from "react";
import type { DemoPlaybackState } from "@/src/fitness/demoPlayback";

type ExerciseDemoMediaProps = {
  imageSrc: string;
  imageKey: string;
  videoSrc?: string | null;
  /** Optional next demo to warm the browser cache (do not play). */
  nextVideoSrc?: string | null;
  alt: string;
  /**
   * Session-driven playback. Never autoplay on mount —
   * only `"playing"` starts the muted loop.
   */
  playback: DemoPlaybackState;
};

function isAbortError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err != null &&
    "name" in err &&
    (err as { name?: string }).name === "AbortError"
  );
}

/**
 * Wait until a seek fully settles before any play() call.
 * Avoids the early-resolve race (|Δt| < 0.05) that left demos paused after Via!
 */
function seekTo(el: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      el.removeEventListener("seeked", onSeeked);
      el.removeEventListener("loadeddata", onLoaded);
      el.removeEventListener("error", onError);
      resolve();
    };
    const onSeeked = () => finish();
    const onLoaded = () => {
      if (Math.abs(el.currentTime - time) < 0.04) finish();
    };
    const onError = () => finish();

    el.addEventListener("seeked", onSeeked);
    el.addEventListener("loadeddata", onLoaded);
    el.addEventListener("error", onError);

    try {
      // Already parked on the target with enough data — no seek event.
      if (el.readyState >= 2 && Math.abs(el.currentTime - time) < 0.02) {
        finish();
        return;
      }
      el.currentTime = time;
    } catch {
      finish();
      return;
    }

    // Safety: never hang the playback pipeline on a missing seeked event.
    window.setTimeout(finish, 400);
  });
}

/**
 * Reusable exercise demo media for the EverasFit catalog.
 * Before the work timer the video stays still (first frame); only `"playing"` loops.
 */
export function ExerciseDemoMedia({
  imageSrc,
  imageKey,
  videoSrc,
  nextVideoSrc,
  alt,
  playback,
}: ExerciseDemoMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const wasPlayingRef = useRef(false);
  const playbackRef = useRef(playback);
  playbackRef.current = playback;

  useEffect(() => {
    setFailed(false);
    setFrameReady(false);
    wasPlayingRef.current = false;
  }, [videoSrc, imageKey]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoSrc || failed) return;
    let cancelled = false;
    // When leaving for a new "playing" intent, do not pause in cleanup —
    // that AbortError race permanently stalled demos after Via!
    const shouldPauseOnCleanup = playback !== "playing";

    const run = async () => {
      if (playback === "playing") {
        el.muted = true;
        // Poster already parked near 0 with data — play immediately at Via
        // without another seek (seekTo was delaying motion until after "Via!").
        const readyAtStart =
          el.readyState >= 2 && el.currentTime < 0.05 && !wasPlayingRef.current;
        if (!readyAtStart && (!wasPlayingRef.current || el.paused)) {
          await seekTo(el, 0);
          if (cancelled || playbackRef.current !== "playing") return;
        }
        try {
          await el.play();
          if (cancelled || playbackRef.current !== "playing") return;
          wasPlayingRef.current = true;
          setFrameReady(true);
          // If a late seek/pause won the race, retry once while still in work.
          if (el.paused && playbackRef.current === "playing") {
            await el.play();
            if (cancelled) return;
          }
        } catch (err) {
          // Interrupted play from React effect churn — retry, don't kill the video.
          if (cancelled || isAbortError(err)) {
            if (!cancelled && playbackRef.current === "playing") {
              try {
                await el.play();
                if (!cancelled) {
                  wasPlayingRef.current = true;
                  setFrameReady(true);
                }
              } catch {
                // Keep the still frame; do not setFailed for transient aborts.
              }
            }
            return;
          }
          if (!cancelled) setFailed(true);
        }
        return;
      }

      // Intro / countdown / rest: pause — do not call play() (avoids motion before Via).
      el.pause();
      wasPlayingRef.current = false;

      if (playback === "poster") {
        // Prefetch + freeze first frame during name and 3-2-1 so Via can play().
        try {
          if (el.readyState < 2) el.load();
        } catch {
          // ignore
        }
        await seekTo(el, 0.001);
        if (cancelled) return;
        el.pause();
        setFrameReady(true);
        return;
      }

      // frozen: keep current frame if we already played; otherwise paint first frame.
      if (el.readyState >= 2 && wasPlayingRef.current === false && el.currentTime < 0.05) {
        await seekTo(el, 0.001);
        if (cancelled) return;
        el.pause();
      }
      setFrameReady(true);
    };

    void run();

    return () => {
      cancelled = true;
      if (shouldPauseOnCleanup) {
        el.pause();
      }
    };
  }, [playback, videoSrc, failed, imageKey]);

  const showVideo = Boolean(videoSrc) && !failed;

  return (
    <div className="relative w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={imageKey}
        src={imageSrc}
        alt={alt}
        className={`block h-auto w-full object-contain object-center ${
          showVideo && frameReady ? "invisible absolute inset-0" : ""
        }`}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        draggable={false}
      />

      {showVideo ? (
        <video
          key={videoSrc!}
          ref={videoRef}
          src={videoSrc!}
          poster={imageSrc}
          className={`block h-auto w-full object-contain object-center ${
            frameReady ? "" : "absolute inset-0 opacity-0"
          }`}
          loop
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          autoPlay={false}
          onLoadedData={() => {
            const el = videoRef.current;
            if (!el) return;
            // Never seek/pause while the work timer owns playback.
            if (playbackRef.current === "playing") {
              setFrameReady(true);
              return;
            }
            try {
              if (el.currentTime < 0.0005) el.currentTime = 0.001;
            } catch {
              // ignore
            }
            el.pause();
            setFrameReady(true);
          }}
          onError={() => setFailed(true)}
          aria-label={alt}
        />
      ) : null}

      {nextVideoSrc ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- silent preload only
        <video
          key={`preload-${nextVideoSrc}`}
          src={`${nextVideoSrc}#t=0.001`}
          preload="auto"
          muted
          playsInline
          autoPlay={false}
          className="pointer-events-none absolute h-0 w-0 opacity-0"
          aria-hidden
          tabIndex={-1}
        />
      ) : null}
    </div>
  );
}
