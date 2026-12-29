import { useState, useEffect, useCallback, useRef } from 'react';
import { adventureLevels } from '@/data/adventureLevels';
import { supabase } from '@/integrations/supabase/client';

const STORAGE_KEY = 'wr-adventure-progress';

interface ProgressState {
  completed: string[];
  stars: Record<string, number>;
}

function loadLocal(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { completed: parsed.completed ?? [], stars: parsed.stars ?? {} };
    }
  } catch {}
  return { completed: [], stars: {} };
}

function mergeCompleted(a: string[], b: string[]): string[] {
  return Array.from(new Set([...(a ?? []), ...(b ?? [])]));
}

function mergeStars(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...(a ?? {}) };
  for (const [id, n] of Object.entries(b ?? {})) {
    out[id] = Math.max(out[id] ?? 0, n ?? 0);
  }
  return out;
}

export function useAdventureProgress() {
  const [state, setState] = useState<ProgressState>(loadLocal);
  const hydratedRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate from cloud on mount + when auth state changes
  useEffect(() => {
    let cancelled = false;

    const pullFromCloud = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || cancelled) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('game_progress')
        .eq('user_id', session.user.id)
        .single();
      const remote = (profile?.game_progress as any)?.adventureCompleted as string[] | undefined;
      const remoteStars = (profile?.game_progress as any)?.adventureStars as Record<string, number> | undefined;
      if ((!remote && !remoteStars) || cancelled) {
        hydratedRef.current = true;
        return;
      }
      setState(prev => ({
        completed: mergeCompleted(prev.completed, remote ?? []),
        stars: mergeStars(prev.stars, remoteStars ?? {}),
      }));
      hydratedRef.current = true;
    };

    pullFromCloud();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, _session) => {
      // re-pull whenever the user logs in/out so progress follows the account
      hydratedRef.current = false;
      pullFromCloud();
    });

    return () => { cancelled = true; subscription.unsubscribe(); };
  }, []);

  // Persist locally + push to cloud (debounced) whenever state changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      // Server merges adventureCompleted (union only) — no direct column writes.
      await supabase.rpc('record_progress', {
        p_patch: { adventureCompleted: state.completed, adventureStars: state.stars } as any,
      });
    }, 800);

    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [state]);

  const isCompleted = useCallback((id: string) => state.completed.includes(id), [state.completed]);

  const isUnlocked = useCallback((id: string): boolean => {
    const idx = adventureLevels.findIndex(l => l.id === id);
    if (idx <= 0) return true;
    const prev = adventureLevels[idx - 1];
    return state.completed.includes(prev.id);
  }, [state.completed]);

  const markCompleted = useCallback((id: string, stars = 0) => {
    setState(prev => {
      const completed = prev.completed.includes(id) ? prev.completed : [...prev.completed, id];
      const best = Math.max(prev.stars[id] ?? 0, stars);
      if (completed === prev.completed && best === (prev.stars[id] ?? 0)) return prev;
      return { completed, stars: { ...prev.stars, [id]: best } };
    });
  }, []);

  const getStars = useCallback((id: string) => state.stars[id] ?? 0, [state.stars]);

  return { isCompleted, isUnlocked, markCompleted, getStars, completedCount: state.completed.length };
}
