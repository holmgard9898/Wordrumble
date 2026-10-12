import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

const COINS_KEY = 'wr-coins';

export function useCoins() {
  const syncingRef = useRef(false);

  const [coins, setCoins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(COINS_KEY);
      return saved ? Number(JSON.parse(saved)) : 0;
    } catch {
      return 0;
    }
  });

  // Load from DB on mount & merge (keep highest)
  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('coins')
        .eq('user_id', session.user.id)
        .single();
      if (profile && typeof profile.coins === 'number') {
        setCoins(prev => Math.max(prev, profile.coins));
      }
    };
    load();
  }, []);

  // Save to localStorage; server balance changes go through validated RPCs
  useEffect(() => {
    localStorage.setItem(COINS_KEY, JSON.stringify(coins));
  }, [coins]);

  const addCoins = useCallback((amount: number) => {
    setCoins((prev) => prev + amount);
    void supabase.rpc('add_coins', { p_amount: amount }).then(({ data, error }) => {
      if (!error && typeof data === 'number') setCoins(data);
    });
  }, []);

  const spendCoins = useCallback((amount: number): boolean => {
    let success = false;
    setCoins((prev) => {
      if (prev >= amount) {
        success = true;
        return prev - amount;
      }
      return prev;
    });
    if (success) {
      void supabase.rpc('spend_coins', { p_amount: amount }).then(({ data, error }) => {
        // Revert locally if the server rejected the spend (insufficient funds)
        if (error || data !== true) setCoins((prev) => prev + amount);
      });
    }
    return success;
  }, []);

  return { coins, addCoins, spendCoins };
}
