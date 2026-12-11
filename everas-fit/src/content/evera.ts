export const EVERA = {
  name: "Evera",
  /** TTS spelling: acute É avoids Italian voices saying "è Vera". */
  spokenName: "Évera",
  role: "Personal trainer digitale",
  ageNote: "Circa 30 anni",
  personality: [
    "professionale",
    "rassicurante",
    "incoraggiante",
    "energica",
    "paziente",
    "autorevole",
    "naturale",
  ] as const,
  welcomeIntro:
    "Ciao, sono Evera, la tua personal trainer digitale. Ti accompagnerò nel tuo percorso verso un corpo più forte, attivo e in salute.",
  voicePreview:
    "Ciao, sono Évera, la tua personal trainer digitale. Oggi lavoreremo insieme sulla tua forza e sul tuo benessere. Sei pronta? Iniziamo!",
  workoutDayMessage:
    "Buongiorno! Oggi lavoreremo sulla tua forza. Sei pronta per iniziare?",
  restDayMessage:
    "Oggi ci prendiamo cura del recupero. Se ti va, puoi dedicare qualche minuto alla mobilità o a una passeggiata.",
  squatChair: {
    name: "Squat alla sedia",
    instructions:
      "Posizionati davanti a una sedia stabile. Scendi lentamente come per sederti, tocca leggermente il bordo con i glutei, poi risali spingendo sui talloni. Mantieni il petto aperto e il nucleo attivo. Respira con controllo.",
  },
  images: {
    original: "/images/evera/evera-original.webp",
    avatar: "/images/evera/evera-avatar.webp",
    portrait: "/images/evera/evera-portrait.webp",
    halfBody: "/images/evera/evera-half-body.webp",
  },
  videos: {
    welcome: "/videos/evera/evera-welcome.mp4",
  },
} as const;
