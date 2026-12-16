import { useSyncExternalStore, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const COINS_KEY = 'wr-coins';
const listeners = new Set<() => void>();
function loadGuestCoins(): number {
  try {
    const value = Number(JSON.parse(localStorage.getItem(COINS_KEY) ?? '0'));
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch { return 0; }
}
let balance = loadGuestCoins();
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}
function publish(value: number, guest = false) {
  balance = value;
  // Guest coins are separate from the authoritative signed-in balance.
  if (guest) localStorage.setItem(COINS_KEY, JSON.stringify(value));
  listeners.forEach(listener => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
async function refresh() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user) { publish(loadGuestCoins()); return; }
  const { data, error: readError } = await supabase.from('profiles').select('coins').eq('user_id', session.user.id).single();
  if (readError) throw readError;
  publish(data.coins);
}

export function useCoins() {
  const coins = useSyncExternalStore(subscribe, () => balance);
  useEffect(() => {
    void enqueue(refresh).catch(() => {});
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // Defer auth-dependent work until the auth callback has released its lock.
      void enqueue(refresh).catch(() => {});
    });
    return () => subscription.unsubscribe();
  }, []);

  const addCoins = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    void enqueue(async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!session?.user) { publish(loadGuestCoins() + amount, true); return; }
      const { data, error: rpcError } = await supabase.rpc('add_coins', { p_amount: amount });
      if (rpcError) throw rpcError;
      publish(data);
    }).catch(() => {});
  }, []);

  const spendCoins = useCallback((amount: number): Promise<boolean> => enqueue(async () => {
    if (!Number.isFinite(amount) || amount <= 0) return false;
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session?.user) {
      const available = loadGuestCoins();
      if (available < amount) { publish(available); return false; }
      publish(available - amount, true);
      return true;
    }
    // Never grant an item based on an optimistic state updater.
    const { data, error: rpcError } = await supabase.rpc('spend_coins', { p_amount: amount });
    if (rpcError) throw rpcError;
    // A failed balance refresh must not turn a confirmed debit into a failed purchase.
    try { await refresh(); } catch { if (data === true) publish(Math.max(0, balance - amount)); }
    return data === true;
  }), []);

  return { coins, addCoins, spendCoins };
}
