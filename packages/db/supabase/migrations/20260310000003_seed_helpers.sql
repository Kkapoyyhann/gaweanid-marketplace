-- ============================================================================
-- GaweanID — Seed helper (test-data only)
--   seed_set_worker_location(user_id, lng, lat): set a worker's GEOGRAPHY point
--   by user_id. SECURITY DEFINER, intended to be called by the SERVICE ROLE
--   from the test-data seeder (service role has no auth.uid(), so the normal
--   update_worker_location() RPC can't target the right row).
--   Not granted to anon/authenticated — service role bypasses RLS/grants.
-- ============================================================================

CREATE OR REPLACE FUNCTION seed_set_worker_location(
  p_user_id UUID,
  p_lng     DOUBLE PRECISION,
  p_lat     DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE worker_profiles
  SET location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
  WHERE user_id = p_user_id;
$$;

COMMENT ON FUNCTION seed_set_worker_location IS 'Test-data seeding only: set worker location by user_id (service role).';
