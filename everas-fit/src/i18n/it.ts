export type Dictionary = {
  nav: {
    home: string;
    workouts: string;
    progress: string;
    profile: string;
  };
  welcome: {
    start: string;
    login: string;
    demoHint: string;
  };
  home: {
    greeting: string;
    todayWorkout: string;
    restDay: string;
    startWorkout: string;
    myProgress: string;
    seeAll: string;
    weekOf: string;
    ofProgram: string;
    nextMeasurement: string;
    demoBanner: string;
    emptyProgressTitle: string;
    emptyProgressBody: string;
  };
  workouts: {
    title: string;
    subtitle: string;
    empty: string;
  };
  progress: {
    title: string;
    subtitle: string;
    empty: string;
  };
  profile: {
    title: string;
    subtitle: string;
    empty: string;
    exitDemo: string;
  };
  common: {
    offline: string;
    loading: string;
    error: string;
  };
};

export const it: Dictionary = {
  nav: {
    home: "Home",
    workouts: "Allenamenti",
    progress: "Progressi",
    profile: "Profilo",
  },
  welcome: {
    start: "Inizia il tuo percorso",
    login: "Registrati",
    demoHint: "Registrati con nome e email su questo dispositivo",
  },
  home: {
    greeting: "Ciao",
    todayWorkout: "Allenamento di oggi",
    restDay: "Giorno di riposo",
    startWorkout: "Inizia allenamento",
    myProgress: "I miei progressi",
    seeAll: "Vedi tutto",
    weekOf: "Settimana",
    ofProgram: "del programma",
    nextMeasurement: "Prossima misurazione",
    demoBanner: "Dati dimostrativi, non sono risultati reali",
    emptyProgressTitle: "Inizia a tracciare i tuoi progressi",
    emptyProgressBody:
      "Dopo i primi allenamenti e le misurazioni iniziali, qui vedrai storico, grafici e confronti con la situazione di partenza.",
  },
  workouts: {
    title: "Allenamenti",
    subtitle: "Calendario e programma settimanale",
    empty: "Il calendario completo arriverà nella Fase 3.",
  },
  progress: {
    title: "Progressi",
    subtitle: "Completamento, lavoro muscolare e osservazioni di Evera",
    empty: "Completa il primo allenamento per vedere i tuoi progressi reali.",
  },
  profile: {
    title: "Profilo",
    subtitle: "Dati personali, obiettivi e impostazioni locali",
    empty: "Completa l'onboarding per creare il tuo profilo su questo dispositivo.",
    exitDemo: "Torna alla welcome",
  },
  common: {
    offline: "Sei offline. Puoi continuare a esplorare la shell dell’app.",
    loading: "Caricamento…",
    error: "Qualcosa non ha funzionato. Riprova.",
  },
};
