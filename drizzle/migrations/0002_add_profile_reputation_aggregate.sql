CREATE OR REPLACE FUNCTION public.profile_reputation(_profile_id uuid)
RETURNS TABLE (attestation_count integer, average_score numeric)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT count(*)::integer, COALESCE(round(avg(score_snapshot)), 0)
  FROM public.attestations
  WHERE talent_id = _profile_id AND status = 'valid';
$$;
REVOKE EXECUTE ON FUNCTION public.profile_reputation(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.profile_reputation(uuid) TO authenticated, service_role;