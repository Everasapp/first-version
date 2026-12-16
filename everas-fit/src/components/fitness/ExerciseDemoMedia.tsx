"use client";

import { useEffect, useRef, useState } from "react";

type ExerciseDemoMediaProps = {
  imageSrc: string;
  imageKey: string;
  videoSrc?: string | null;
  /** Optional next demo to warm the browser cache (Intermediate WU chain). */
  nextVideoSrc?: string | null;
  alt: string;
  /** When true, pause playback; resume when false. */
  paused: boolean;
};

/**
 * Exercise demo media: muted looping MP4 when available, otherwise WebP.
 * Same layout shell as the previous static image.
 */
export function ExerciseDemoMedia({
  imageSrc,
  imageKey,
  videoSrc,
  nextVideoSrc,
  alt,
  paused,
}: ExerciseDemoMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [videoSrc, imageKey]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoSrc || failed) return;
    if (paused) {
      el.pause();
      return;
    }
    void el.play().catch(() => {
      setFailed(true);
    });
  }, [paused, videoSrc, failed, imageKey]);

  if (videoSrc && !failed) {
    return (
      <>
        <video
          key={videoSrc}
          ref={videoRef}
          src={videoSrc}
          className="block h-auto w-full object-contain object-center"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          onError={() => setFailed(true)}
          aria-label={alt}
        />
        {nextVideoSrc ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption -- silent preload only
          <video
            src={nextVideoSrc}
            preload="auto"
            muted
            playsInline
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
