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

/**
 * Paint the first decoded frame while staying paused.
 * Needed on Safari/iOS where a never-played video often stays blank.
 */
async function paintFirstFrame(el: HTMLVideoElement): Promise<boolean> {
  el.muted = true;
  try {
    if (el.readyState < 2) {
      await new Promise<void>((resolve, reject) => {
        const onReady = () => {
          cleanup();
          resolve();
        };
        const onError = () => {
          cleanup();
          reject(new Error("video load failed"));
        };
        const cleanup = () => {
          el.removeEventListener("loadeddata", onReady);
          el.removeEventListener("error", onError);
        };
        el.addEventListener("loadeddata", onReady);
        el.addEventListener("error", onError);
        el.load();
      });
    }
    await el.play();
    el.pause();
    el.currentTime = 0;
    return true;
  } catch {
    try {
      el.pause();
      el.currentTime = 0;
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Reusable exercise demo media for the EverasFit catalog.
 * Timer/session phase is the sole playback authority; video end never advances the queue.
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
  /** True once a video frame is visible (poster/frozen/playing). */
  const [frameReady, setFrameReady] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFrameReady(false);
  }, [videoSrc, imageKey]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoSrc || failed) return;
    let cancelled = false;

    const run = async () => {
      if (playback === "playing") {
        if (!frameReady) {
          const painted = await paintFirstFrame(el);
          if (cancelled) return;
          if (painted) setFrameReady(true);
        }
        try {
          await el.play();
        } catch {
          if (!cancelled) setFailed(true);
        }
        return;
      }

      el.pause();

      // poster: always show first frame. frozen without a painted frame: same.
      // frozen after play: keep the current frame (session pause / rest).
      if (playback === "poster" || !frameReady) {
        const painted = await paintFirstFrame(el);
        if (cancelled) return;
        if (painted) setFrameReady(true);
        el.pause();
      }
    };

    void run();

    return () => {
      cancelled = true;
      el.pause();
    };
    // frameReady intentionally omitted — avoids re-entrant paint loops
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync on phase/src only
  }, [playback, videoSrc, failed, imageKey]);

  const showVideo = Boolean(videoSrc) && !failed;

  return (
    <div className="relative w-full">
      {/* WebP always available; hidden once the video frame is painted. */}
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
          onError={() => setFailed(true)}
          aria-label={alt}
        />
      ) : null}

      {nextVideoSrc ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- silent preload only
        <video
          key={`preload-${nextVideoSrc}`}
          src={nextVideoSrc}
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
