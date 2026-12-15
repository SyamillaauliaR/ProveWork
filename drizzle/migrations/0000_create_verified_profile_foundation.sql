CREATE TYPE public.profile_visibility AS ENUM ('public', 'unlisted', 'private');
CREATE TYPE public.app_role AS ENUM ('talent', 'employer', 'verifier');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Talenta ProveWork',
  headline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  public_slug text NOT NULL UNIQUE,
  visibility public.profile_visibility NOT NULL DEFAULT 'unlisted',
  access_code_hash text,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_display_name_length CHECK (char_length(display_name) BETWEEN 2 AND 60),
  CONSTRAINT profiles_headline_length CHECK (char_length(headline) <= 120),
  CONSTRAINT profiles_bio_length CHECK (char_length(bio) <= 1200),
  CONSTRAINT profiles_location_length CHECK (char_length(location) <= 80),
  CONSTRAINT profiles_slug_format CHECK (public_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(public_slug) BETWEEN 3 AND 80)
);
CREATE INDEX profiles_visibility_idx ON public.profiles (visibility);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read explicitly public profiles" ON public.profiles FOR SELECT TO anon USING (visibility = 'public');
CREATE POLICY "Users read their own or public profiles" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR visibility = 'public');
CREATE POLICY "Users create their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
CREATE INDEX user_roles_user_id_role_idx ON public.user_roles (user_id, role);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  address text NOT NULL UNIQUE,
  provider text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wallets_address_format CHECK (address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$')
);
CREATE INDEX wallets_profile_id_idx ON public.wallets (profile_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wallets TO authenticated;
GRANT ALL ON public.wallets TO service_role;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own wallet" ON public.wallets FOR SELECT TO authenticated USING (profile_id = (select auth.uid()));
CREATE POLICY "Users add their own wallet" ON public.wallets FOR INSERT TO authenticated WITH CHECK (profile_id = (select auth.uid()));
CREATE POLICY "Users update their own wallet" ON public.wallets FOR UPDATE TO authenticated USING (profile_id = (select auth.uid())) WITH CHECK (profile_id = (select auth.uid()));
CREATE POLICY "Users remove their own wallet" ON public.wallets FOR DELETE TO authenticated USING (profile_id = (select auth.uid()));

CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  normalized_name text NOT NULL UNIQUE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT skills_name_length CHECK (char_length(name) BETWEEN 2 AND 60)
);
CREATE INDEX skills_created_by_idx ON public.skills (created_by);
GRANT SELECT ON public.skills TO anon;
GRANT SELECT, INSERT ON public.skills TO authenticated;
GRANT ALL ON public.skills TO service_role;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read the skill catalog" ON public.skills FOR SELECT TO anon USING (true);
CREATE POLICY "Signed-in users read the skill catalog" ON public.skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users add their own skills to the catalog" ON public.skills FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()));

CREATE TABLE public.profile_skills (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, skill_id)
);
CREATE INDEX profile_skills_skill_id_idx ON public.profile_skills (skill_id);
GRANT SELECT, INSERT, DELETE ON public.profile_skills TO authenticated;
GRANT ALL ON public.profile_skills TO service_role;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own profile skills" ON public.profile_skills FOR SELECT TO authenticated USING (profile_id = (select auth.uid()));
CREATE POLICY "Users add their own profile skills" ON public.profile_skills FOR INSERT TO authenticated WITH CHECK (profile_id = (select auth.uid()));
CREATE POLICY "Users remove their own profile skills" ON public.profile_skills FOR DELETE TO authenticated USING (profile_id = (select auth.uid()));

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_employer_id_created_at_idx ON public.tasks (employer_id, created_at DESC);
CREATE INDEX tasks_status_created_at_idx ON public.tasks (status, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read open or owned tasks" ON public.tasks FOR SELECT TO authenticated USING (status = 'open' OR employer_id = (select auth.uid()));
CREATE POLICY "Employers create their own tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (employer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'employer')));
CREATE POLICY "Employers update their own tasks" ON public.tasks FOR UPDATE TO authenticated USING (employer_id = (select auth.uid())) WITH CHECK (employer_id = (select auth.uid()));

CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  talent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  talent_name text NOT NULL,
  proof_text text NOT NULL,
  proof_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'scored', 'approved', 'rejected')),
  ai_score numeric(5,2) CHECK (ai_score BETWEEN 0 AND 100),
  ai_summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX submissions_task_id_idx ON public.submissions (task_id);
CREATE INDEX submissions_talent_id_created_at_idx ON public.submissions (talent_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.submissions TO authenticated;
GRANT ALL ON public.submissions TO service_role;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Talent and task owners read submissions" ON public.submissions FOR SELECT TO authenticated USING (talent_id = (select auth.uid()) OR task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid())));
CREATE POLICY "Talent submit their own evidence" ON public.submissions FOR INSERT TO authenticated WITH CHECK (talent_id = (select auth.uid()) AND task_id IN (SELECT id FROM public.tasks WHERE status = 'open'));
CREATE POLICY "Talent and task owners update permitted submissions" ON public.submissions FOR UPDATE TO authenticated USING (talent_id = (select auth.uid()) OR task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid()))) WITH CHECK (talent_id = (select auth.uid()) OR task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid())));

CREATE TABLE public.attestations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  submission_id uuid NOT NULL UNIQUE REFERENCES public.submissions(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  talent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  task_title text NOT NULL,
  level text NOT NULL CHECK (level IN ('Bronze', 'Silver', 'Gold')),
  score_snapshot numeric(5,2) NOT NULL CHECK (score_snapshot BETWEEN 0 AND 100),
  attestation_hash text NOT NULL CHECK (attestation_hash ~ '^[0-9a-f]{64}$'),
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'revoked')),
  tx_signature text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX attestations_talent_id_status_issued_at_idx ON public.attestations (talent_id, status, issued_at DESC);
CREATE INDEX attestations_submission_id_idx ON public.attestations (submission_id);
CREATE INDEX attestations_task_id_idx ON public.attestations (task_id);
GRANT SELECT, INSERT, UPDATE ON public.attestations TO authenticated;
GRANT ALL ON public.attestations TO service_role;
ALTER TABLE public.attestations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Talent and task owners read attestations" ON public.attestations FOR SELECT TO authenticated USING (talent_id = (select auth.uid()) OR task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid())));
CREATE POLICY "Task owners issue attestations" ON public.attestations FOR INSERT TO authenticated WITH CHECK (task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid())));
CREATE POLICY "Task owners revoke their attestations" ON public.attestations FOR UPDATE TO authenticated USING (task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid()))) WITH CHECK (task_id IN (SELECT id FROM public.tasks WHERE employer_id = (select auth.uid())));

CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  target text NOT NULL,
  detail text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_actor_id_created_at_idx ON public.audit_events (actor_id, created_at DESC);
GRANT SELECT, INSERT ON public.audit_events TO authenticated;
GRANT ALL ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own audit events" ON public.audit_events FOR SELECT TO authenticated USING (actor_id = (select auth.uid()));
CREATE POLICY "Users record their own audit events" ON public.audit_events FOR INSERT TO authenticated WITH CHECK (actor_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER wallets_set_updated_at BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tasks_set_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER submissions_set_updated_at BEFORE UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  candidate_name text;
BEGIN
  candidate_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), NULLIF(NEW.raw_user_meta_data->>'name', ''), 'Talenta ProveWork');
  IF char_length(candidate_name) < 2 OR char_length(candidate_name) > 60 THEN
    candidate_name := 'Talenta ProveWork';
  END IF;
  INSERT INTO public.profiles (id, display_name, public_slug)
  VALUES (NEW.id, candidate_name, 'talenta-' || substring(replace(NEW.id::text, '-', '') FROM 1 FOR 12));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'talent');
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.skills (name, normalized_name, created_by) VALUES
  ('Desain UI', 'desain ui', NULL),
  ('Riset pengguna', 'riset pengguna', NULL),
  ('Penulisan konten', 'penulisan konten', NULL),
  ('Analisis data', 'analisis data', NULL),
  ('Pemasaran digital', 'pemasaran digital', NULL),
  ('Dukungan pelanggan', 'dukungan pelanggan', NULL),
  ('Pengembangan web', 'pengembangan web', NULL),
  ('Manajemen proyek', 'manajemen proyek', NULL);