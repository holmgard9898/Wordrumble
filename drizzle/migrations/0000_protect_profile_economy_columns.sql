-- Block direct client writes to economy/progress columns on profiles.
-- Clients may only update display_name and avatar_url; coins, game_progress and
-- unlocked_items change only through the server-validated functions below.

REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url, updated_at) ON public.profiles TO authenticated;

-- Add coins (ad rewards, daily challenge rewards). Bounded per call.
CREATE OR REPLACE FUNCTION public.add_coins(p_amount integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_coins integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 500 THEN
    RAISE EXCEPTION 'invalid amount';
  END IF;
  UPDATE public.profiles
     SET coins = coins + p_amount, updated_at = now()
   WHERE user_id = v_uid
   RETURNING coins INTO v_coins;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile not found';
  END IF;
  RETURN v_coins;
END;
$$;

-- Spend coins; fails when balance is insufficient.
CREATE OR REPLACE FUNCTION public.spend_coins(p_amount integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 100000 THEN
    RAISE EXCEPTION 'invalid amount';
  END IF;
  UPDATE public.profiles
     SET coins = coins - p_amount, updated_at = now()
   WHERE user_id = v_uid AND coins >= p_amount;
  RETURN FOUND;
END;
$$;

-- Unlock a shop item; only known item ids are accepted.
CREATE OR REPLACE FUNCTION public.unlock_item(p_item text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_allowed text[] := ARRAY[
    'bg-default','bg-storybook','bg-clouds','bg-wood','bg-space','bg-volcano',
    'bg-beach','bg-shipwreck','bg-city','bg-underwater','bg-cave','bg-moon','bg-forest',
    'tile-bubble','tile-rubik','tile-shapes','tile-soapbubble','tile-sports'
  ];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_item IS NULL OR NOT (p_item = ANY (v_allowed)) THEN
    RAISE EXCEPTION 'unknown item';
  END IF;
  UPDATE public.profiles
     SET unlocked_items = CASE
           WHEN unlocked_items @> to_jsonb(ARRAY[p_item]) THEN unlocked_items
           ELSE unlocked_items || to_jsonb(ARRAY[p_item])
         END,
         updated_at = now()
   WHERE user_id = v_uid;
  RETURN FOUND;
END;
$$;

-- Record game progress. Numeric stats only ever increase (GREATEST) and are
-- clamped to sane bounds; adventureCompleted entries can only be added.
CREATE OR REPLACE FUNCTION public.record_progress(p_patch jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current jsonb;
  v_merged jsonb;
  v_key text;
  v_num_keys text[] := ARRAY['classicPlayed','surgeBestMoves','bestSingleWordScore','onlineWins','bombBestScore'];
  v_new_completed text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_patch IS NULL OR jsonb_typeof(p_patch) <> 'object' THEN
    RAISE EXCEPTION 'invalid patch';
  END IF;

  SELECT game_progress INTO v_current FROM public.profiles WHERE user_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile not found';
  END IF;
  v_merged := COALESCE(v_current, '{}'::jsonb);

  FOREACH v_key IN ARRAY v_num_keys LOOP
    IF p_patch ? v_key THEN
      IF jsonb_typeof(p_patch -> v_key) <> 'number' THEN
        RAISE EXCEPTION 'invalid value for %', v_key;
      END IF;
      v_merged := jsonb_set(
        v_merged,
        ARRAY[v_key],
        to_jsonb(LEAST(1000000, GREATEST(
          COALESCE((v_merged ->> v_key)::integer, 0),
          LEAST(1000000, GREATEST(0, (p_patch ->> v_key)::integer))
        )))
      );
    END IF;
  END LOOP;

  IF p_patch ? 'adventureCompleted' THEN
    IF jsonb_typeof(p_patch -> 'adventureCompleted') <> 'array' THEN
      RAISE EXCEPTION 'invalid adventureCompleted';
    END IF;
    SELECT COALESCE(array_agg(DISTINCT elem), '{}'::text[])
      INTO v_new_completed
      FROM (
        SELECT jsonb_array_elements_text(COALESCE(v_merged -> 'adventureCompleted', '[]'::jsonb)) AS elem
        UNION
        SELECT jsonb_array_elements_text(p_patch -> 'adventureCompleted')
      ) s
     WHERE length(elem) <= 100;
    v_merged := jsonb_set(v_merged, ARRAY['adventureCompleted'], to_jsonb(v_new_completed));
  END IF;

  UPDATE public.profiles
     SET game_progress = v_merged, updated_at = now()
   WHERE user_id = v_uid;
  RETURN v_merged;
END;
$$;

REVOKE ALL ON FUNCTION public.add_coins(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.spend_coins(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.unlock_item(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.record_progress(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_coins(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.spend_coins(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_item(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_progress(jsonb) TO authenticated;
