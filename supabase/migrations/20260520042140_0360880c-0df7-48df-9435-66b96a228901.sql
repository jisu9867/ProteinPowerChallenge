REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

DROP POLICY "Anyone can register a participant" ON public.participants;
CREATE POLICY "Anyone can register a participant"
ON public.participants FOR INSERT TO anon, authenticated
WITH CHECK (
  length(trim(name)) BETWEEN 1 AND 100
  AND length(trim(hospital)) BETWEEN 1 AND 200
  AND stage1_score BETWEEN 0 AND 100
  AND stage2_score BETWEEN 0 AND 100
  AND stage3_score BETWEEN 0 AND 500
);