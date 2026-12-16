/**
 * Unlock workout audio + Evera speech on a real user gesture (tap).
 * Call synchronously from click handlers before navigating to /allenamento,
 * so autoStart speech after navigation is allowed on Safari/iOS.
 */

import { unlockMetronomeAudio } from "@/src/lib/audio/metronomeTick";
import { unlockWorkoutMusic } from "@/src/lib/audio/workoutMusic";

export function unlockSessionAudioFromGesture(): void {
  if (typeof window === "undefined") return;

  unlockMetronomeAudio();
  unlockWorkoutMusic();

  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.resume();
    // Empty utterance during the gesture unlocks speechSynthesis for later speaks.
    const warm = new SpeechSynthesisUtterance(" ");
    warm.volume = 0;
    warm.rate = 1;
    warm.onend = () => {
      try {
        synth.cancel();
      } catch {
        // ignore
      }
    };
    synth.speak(warm);
  } catch {
    // ignore — later speak may still work after AudioContext unlock
  }
}
