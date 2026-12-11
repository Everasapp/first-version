import type { Dictionary } from "./it";

/** English strings prepared for a later locale switch (Phase 7). */
export const en: Dictionary = {
  nav: {
    home: "Home",
    workouts: "Workouts",
    progress: "Progress",
    profile: "Profile",
  },
  welcome: {
    start: "Start your journey",
    login: "Sign in",
    demoHint: "Create your local profile, no email required",
  },
  home: {
    greeting: "Hi",
    todayWorkout: "Today’s workout",
    restDay: "Rest day",
    startWorkout: "Start workout",
    myProgress: "My progress",
    seeAll: "See all",
    weekOf: "Week",
    ofProgram: "of the program",
    nextMeasurement: "Next measurement",
    demoBanner: "Demo data, not real results",
    emptyProgressTitle: "Start tracking your progress",
    emptyProgressBody:
      "After your first workouts and baseline measurements, you’ll see history, charts, and comparisons here.",
  },
  workouts: {
    title: "Workouts",
    subtitle: "Calendar and weekly program",
    empty: "The full calendar arrives in Phase 3.",
  },
  progress: {
    title: "Progress",
    subtitle: "Measurements, history, and comparisons",
    empty: "No measurements yet. In Phase 5 you will log weight and circumferences.",
  },
  profile: {
    title: "Profile",
    subtitle: "Personal data, goals, and local settings",
    empty: "Complete onboarding to create your profile on this device.",
    exitDemo: "Back to welcome",
  },
  common: {
    offline: "You’re offline. You can still explore the app shell.",
    loading: "Loading…",
    error: "Something went wrong. Please try again.",
  },
};
