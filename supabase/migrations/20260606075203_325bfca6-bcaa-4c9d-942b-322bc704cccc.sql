CREATE POLICY "Anyone can view ranking" ON public.participants FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.participants TO anon;