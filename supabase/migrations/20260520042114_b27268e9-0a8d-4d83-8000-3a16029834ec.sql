-- Admin role enum + table
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Admins can view roles"
ON public.user_roles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Participants table
CREATE TABLE public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  hospital TEXT NOT NULL,
  stage1_score INT NOT NULL DEFAULT 0,
  stage2_score INT NOT NULL DEFAULT 0,
  stage3_score INT NOT NULL DEFAULT 0,
  total_score INT GENERATED ALWAYS AS (stage1_score + stage2_score + stage3_score) STORED,
  stage1_attempts INT NOT NULL DEFAULT 0,
  stage2_popped INT NOT NULL DEFAULT 0,
  stage3_cleared BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

-- Anyone (including anonymous) may insert
CREATE POLICY "Anyone can register a participant"
ON public.participants FOR INSERT TO anon, authenticated
WITH CHECK (true);

-- Only admins read
CREATE POLICY "Admins can view participants"
ON public.participants FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update participants"
ON public.participants FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete participants"
ON public.participants FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX participants_total_score_idx ON public.participants (total_score DESC);
CREATE INDEX participants_created_at_idx ON public.participants (created_at DESC);