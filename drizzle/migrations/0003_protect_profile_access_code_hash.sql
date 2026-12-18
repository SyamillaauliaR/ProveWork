DROP POLICY "Anyone can read explicitly public profiles" ON public.profiles;
ALTER POLICY "Users read their own or public profiles" ON public.profiles USING (id = (select auth.uid()));
REVOKE SELECT ON public.profiles FROM anon;