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

function seekTo(el: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      el.removeEventListener("seeked", done);
      el.removeEventListener("loadeddata", done);
      resolve();
    };
    el.addEventListener("seeked", done);
    el.addEventListener("loadeddata", done);
    try {
      el.currentTime = time;
    } catch {
      resolve();
    }
    // If already at target with data, seeked may not fire.
    if (el.readyState >= 2 && Math.abs(el.currentTime - time) < 0.05) {
      done();
    }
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

  useEffect(() => {
    setFailed(false);
    setFrameReady(false);
    wasPlayingRef.current = false;
  }, [videoSrc, imageKey]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoSrc || failed) return;
    let cancelled = false;

    const run = async () => {
      if (playback === "playing") {
        if (!wasPlayingRef.current) {
          await seekTo(el, 0);
          if (cancelled) return;
        }
        try {
          await el.play();
          if (cancelled) return;
          wasPlayingRef.current = true;
          setFrameReady(true);
        } catch {
          if (!cancelled) setFailed(true);
        }
        return;
      }

      // Intro / countdown / rest: pause — do not call play() (avoids motion before timer).
      el.pause();
      wasPlayingRef.current = false;

      if (playback === "poster") {
        // Tiny offset helps Safari paint a still frame without playing.
        await seekTo(el, 0.001);
        if (cancelled) return;
        el.pause();
        setFrameReady(true);
        return;
      }

      if (el.readyState >= 2) {
        setFrameReady(true);
      } else {
        await seekTo(el, 0.001);
        if (cancelled) return;
        el.pause();
        setFrameReady(true);
      }
    };

    void run();

    return () => {
      cancelled = true;
      el.pause();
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
            if (playback !== "playing") {
              try {
                el.currentTime = 0.001;
              } catch {
                // ignore
              }
              el.pause();
            }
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
