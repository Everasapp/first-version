"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Square } from "lucide-react";
import { BrandLogo } from "@/src/components/layout/BrandLogo";
import { Button } from "@/src/components/ui/Button";
import { Badge } from "@/src/components/ui/Badge";
import { PRODUCT } from "@/src/content/product";
import { EVERA } from "@/src/content/evera";
import { it } from "@/src/i18n/it";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { usePrefersReducedMotion } from "@/src/hooks/usePrefersReducedMotion";
import { useUserProfile } from "@/src/hooks/useUserProfile";

export function WelcomeScreen() {
  const router = useRouter();
  const { enterDemo } = useDemoSession();
  const { ready, hasProfile } = useUserProfile();
  const videoRef = useRef<HTMLVideoElement>(null);
  const startLockRef = useRef(false);
  /** When true, ignore any pending autoplay/play() promises. */
  const stoppedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const stopVideo = () => {
    stoppedRef.current = true;
    startLockRef.current = false;
    const video = videoRef.current;
    if (!video) {
      setIsPlaying(false);
      return;
    }
    video.pause();
    video.muted = true;
    video.volume = 0;
    try {
      video.currentTime = 0;
    } catch {
      // ignore seek errors while unloading
    }
    setMuted(true);
    setIsPlaying(false);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      if (stoppedRef.current) {
        video.pause();
        video.muted = true;
        video.volume = 0;
        return;
      }
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      startLockRef.current = false;
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      stoppedRef.current = true;
      video.pause();
      video.muted = true;
      video.volume = 0;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const video = videoRef.current;
    if (!video || startLockRef.current) return;

    stoppedRef.current = false;
    startLockRef.current = true;

    const startOnce = async () => {
      // Single playback path only — no HTML autoPlay attribute (avoids double audio).
      video.pause();
      video.currentTime = 0;
      video.volume = 1;
      video.muted = false;
      setMuted(false);

      try {
        await video.play();
        if (stoppedRef.current) {
          video.pause();
          video.muted = true;
          video.volume = 0;
          return;
        }
        setAutoplayBlocked(false);
      } catch {
        if (stoppedRef.current) return;
        video.muted = true;
        setMuted(true);
        setAutoplayBlocked(true);
        try {
          await video.play();
          if (stoppedRef.current) {
            video.pause();
            video.muted = true;
            video.volume = 0;
          }
        } catch {
          startLockRef.current = false;
          setIsPlaying(false);
        }
      }
    };

    void startOnce();

    return () => {
      stoppedRef.current = true;
      video.pause();
      video.muted = true;
      video.volume = 0;
      startLockRef.current = false;
    };
  }, [reducedMotion]);

  const playVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    stoppedRef.current = false;
    video.volume = 1;
    video.muted = false;
    setMuted(false);
    setAutoplayBlocked(false);
    if (video.ended || video.paused) {
      if (video.ended) video.currentTime = 0;
      startLockRef.current = true;
      void video.play().catch(() => {
        if (stoppedRef.current) return;
        startLockRef.current = false;
        setIsPlaying(false);
      });
      return;
    }
    // Already playing muted: unmute without restarting (no second stream).
  };

  const startProfileCreation = () => {
    stopVideo();
    if (!ready) return;
    router.push("/onboarding");
  };

  const goHome = () => {
    stopVideo();
    if (!ready) return;
    enterDemo();
    router.push("/home");
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--ef-bg)] text-[var(--ef-text)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgb(34_211_197_/_22%),transparent_36%),radial-gradient(circle_at_90%_8%,rgb(139_92_246_/_28%),transparent_42%),linear-gradient(180deg,rgb(11_16_38)_0%,rgb(15_22_48)_55%,rgb(11_16_38)_100%)]" />

      <div
        className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5"
        style={{
          paddingTop: "calc(1rem + var(--ef-safe-top))",
          paddingBottom: "calc(1rem + var(--ef-safe-bottom))",
        }}
      >
        <BrandLogo priority size="welcome" className="self-center" />

        <div className="mt-5 flex flex-1 flex-col justify-center gap-4">
          <div className="flex flex-col items-center text-center">
            <div className="relative w-full max-w-[280px] overflow-hidden rounded-[1.5rem] border border-[rgb(34_211_197_/_28%)] shadow-[var(--ef-shadow-glow)]">
              <video
                ref={videoRef}
                className="aspect-square h-auto w-full bg-[rgb(15_22_48)] object-cover object-center"
                src={EVERA.videos.welcome}
                poster={EVERA.images.portrait}
                playsInline
                preload="auto"
                controls={false}
                aria-label={`Video di presentazione di ${EVERA.name}`}
              />
            </div>

            <div className="mt-3 flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isPlaying ? (
                  <Button
                    variant="secondary"
                    onClick={playVideo}
                    aria-label="Avvia video di Evera con audio"
                  >
                    <Play className="size-4" aria-hidden />
                    Play
                  </Button>
                ) : (
                  <Button variant="ghost" onClick={stopVideo} aria-label="Ferma video di Evera">
                    <Square className="size-4" aria-hidden />
                    Stop
                  </Button>
                )}
                {isPlaying && muted ? (
                  <Button
                    variant="secondary"
                    onClick={playVideo}
                    aria-label="Attiva audio di Evera"
                  >
                    Attiva audio
                  </Button>
                ) : null}
              </div>
              {autoplayBlocked && muted ? (
                <p className="text-center text-[11px] text-[var(--ef-text-secondary)]">
                  Il browser ha avviato il video senza audio. Tocca Play o Attiva audio.
                </p>
              ) : null}
            </div>

            <Badge tone="primary" className="mt-4">
              {PRODUCT.taglineIt}
            </Badge>
            <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--ef-text-secondary)]">
              La tua coach digitale
            </p>
            <h1 className="mt-1 text-[2rem] font-extrabold tracking-tight text-[var(--ef-text)]">
              {EVERA.name}
            </h1>
          </div>

          <p className="text-center text-[15px] font-medium leading-relaxed text-[var(--ef-text)]">
            {EVERA.welcomeIntro}
          </p>

          <div className="rounded-2xl border border-[var(--ef-border)] bg-[rgb(21_29_53_/_82%)] p-4 text-center text-sm leading-relaxed text-[var(--ef-text-secondary)]">
            Allenamenti adattivi, progresso chiaro e una guida che ti conosce, pensata per donne
            adulte dai 18 anni in su. Nessuna email richiesta: il profilo resta su questo
            dispositivo.
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <Button size="lg" className="w-full" onClick={startProfileCreation} disabled={!ready}>
            {it.welcome.start}
          </Button>
          {hasProfile ? (
            <Button size="lg" variant="secondary" className="w-full" onClick={goHome} disabled={!ready}>
              Vai alla Home
            </Button>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              className="w-full"
              onClick={startProfileCreation}
              disabled={!ready}
            >
              {it.welcome.login}
            </Button>
          )}
          <p className="text-center text-xs text-[var(--ef-text-secondary)]">
            {hasProfile
              ? "Profilo trovato su questo browser. Puoi crearne uno nuovo o aprire la Home."
              : "Crea il tuo profilo locale, senza account email."}
          </p>
          <p className="text-center text-[10px] leading-relaxed text-[var(--ef-text-secondary)]">
            {PRODUCT.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}
