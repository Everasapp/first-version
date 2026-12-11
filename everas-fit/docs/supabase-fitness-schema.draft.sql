-- DRAFT ONLY — DO NOT APPLY WITHOUT EXPLICIT APPROVAL
-- Target project: pxybrwkbbcghegcezxbn
-- Goal: isolate EverasFit data from EVERAS public schema.

-- create schema fitness;
-- grant usage on schema fitness to authenticated, service_role;

-- Example future tables (all with RLS: user can only access own rows):
-- fitness.profiles (id uuid pk references auth.users, display_name, age_band, level, onboarding_completed_at, ...)
-- fitness.preferences (...)
-- fitness.limitations (...)
-- fitness.equipment (...)
-- fitness.exercises (...)
-- fitness.programs (...)
-- fitness.program_weeks (...)
-- fitness.sessions (...)
-- fitness.session_sets (...)
-- fitness.body_measurements (...)
-- fitness.audio_preferences (...)
-- fitness.notifications (...)

-- IMPORTANT:
-- Shared Auth will fire EVERAS public.handle_new_user today.
-- Phase 2 must decide: shared project with gated trigger metadata, or separate Supabase project.
-- Never expose service-role keys to the EverasFit frontend.
