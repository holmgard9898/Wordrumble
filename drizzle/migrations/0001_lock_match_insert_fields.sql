CREATE OR REPLACE FUNCTION public.enforce_matches_insert_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Server-side code (service role) has no auth.uid(); only constrain player inserts
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.status NOT IN ('waiting', 'active') THEN
    RAISE EXCEPTION 'Invalid initial match status';
  END IF;
  NEW.player1_score := 0;
  NEW.player2_score := 0;
  NEW.winner_id := NULL;
  NEW.completed_at := NULL;
  NEW.player1_rounds_data := '[]'::jsonb;
  NEW.player2_rounds_data := '[]'::jsonb;
  NEW.shared_used_words := '[]'::jsonb;
  NEW.current_round := 1;
  NEW.current_phase := 1;
  NEW.is_ai_match := false;
  NEW.current_turn := NEW.player1_id;
  IF NEW.total_rounds < 1 OR NEW.total_rounds > 3 THEN
    NEW.total_rounds := 2;
  END IF;
  IF NEW.player2_id = NEW.player1_id THEN
    RAISE EXCEPTION 'Cannot challenge yourself';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_matches_insert_rules ON public.matches;
CREATE TRIGGER enforce_matches_insert_rules
BEFORE INSERT ON public.matches
FOR EACH ROW EXECUTE FUNCTION public.enforce_matches_insert_rules();