-- Public users should only receive the fields needed by the ranking screen.
DROP POLICY IF EXISTS "Anyone can view ranking" ON public.participants;
REVOKE SELECT ON public.participants FROM anon;

CREATE OR REPLACE FUNCTION public.get_public_ranking()
RETURNS TABLE (
  id UUID,
  name TEXT,
  total_score INT,
  created_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    participants.id,
    participants.name,
    participants.total_score,
    participants.created_at
  FROM public.participants
  ORDER BY participants.total_score DESC, participants.created_at ASC
  LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.get_public_ranking() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_ranking() TO anon, authenticated;

-- Never grant administrator access merely because a user signed up.
DROP TRIGGER IF EXISTS on_auth_user_created_admin ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user_admin();
