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

  useEffect(() => {
    setFailed(false);
  }, [videoSrc, imageKey]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoSrc || failed) return;

    const sync = () => {
      if (playback === "playing") {
        void el.play().catch(() => {
          setFailed(true);
        });
        return;
      }
      el.pause();
      if (playback === "poster") {
        try {
          el.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is ready.
        }
      }
    };

    sync();

    const onLoaded = () => {
      if (playback === "poster") {
        try {
          el.currentTime = 0;
        } catch {
          // ignore
        }
        el.pause();
      } else if (playback === "playing") {
        void el.play().catch(() => setFailed(true));
      } else {
        el.pause();
      }
    };

    el.addEventListener("loadeddata", onLoaded);
    return () => {
      el.removeEventListener("loadeddata", onLoaded);
      el.pause();
    };
  }, [playback, videoSrc, failed, imageKey]);

  if (videoSrc && !failed) {
    return (
      <>
        <video
          key={videoSrc}
          ref={videoRef}
          src={videoSrc}
          className="block h-auto w-full object-contain object-center"
          loop
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          // Session phase owns start — never autoplay on mount.
          autoPlay={false}
          onError={() => setFailed(true)}
          aria-label={alt}
        />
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
      </>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={imageKey}
      src={imageSrc}
      alt={alt}
      className="block h-auto w-full object-contain object-center"
      loading="eager"
      decoding="async"
      fetchPriority="high"
      draggable={false}
    />
  );
}
