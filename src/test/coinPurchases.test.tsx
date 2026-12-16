import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  session: vi.fn(), rpc: vi.fn(), profile: vi.fn(), authChange: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: { getSession: mocks.session, onAuthStateChange: mocks.authChange },
  rpc: mocks.rpc,
  from: () => ({ select: () => ({ eq: () => ({ single: mocks.profile }) }) }),
} }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('wr-coins', '350');
  mocks.session.mockResolvedValue({ data: { session: null }, error: null });
  mocks.authChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
});

async function mount() {
  const { useCoins } = await import('@/hooks/useCoins');
  const hooks = renderHook(() => useCoins());
  await act(async () => {});
  return hooks;
}

describe('coin purchases', () => {
  it('charges three consecutive guest purchases without refunds or false failures', async () => {
    const { result } = await mount();
    let results: boolean[] = [];
    await act(async () => { results = await Promise.all([result.current.spendCoins(100), result.current.spendCoins(100), result.current.spendCoins(100)]); });
    expect(results).toEqual([true, true, true]);
    expect(result.current.coins).toBe(50);
    expect(localStorage.getItem('wr-coins')).toBe('50');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('leaves coins unchanged when a guest cannot afford another purchase', async () => {
    localStorage.setItem('wr-coins', '100');
    const { result } = await mount();
    let results: boolean[] = [];
    await act(async () => { results = await Promise.all([result.current.spendCoins(100), result.current.spendCoins(100)]); });
    expect(results).toEqual([true, false]);
    expect(result.current.coins).toBe(0);
  });
  it('uses the account balance instead of resurrecting a larger guest balance', async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: 'player' } } }, error: null });
    mocks.profile.mockResolvedValue({ data: { coins: 200 }, error: null });
    const { result } = await mount();
    await waitFor(() => expect(result.current.coins).toBe(200));
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.profile.mockResolvedValue({ data: { coins: 100 }, error: null });
    let success = false;
    await act(async () => { success = await result.current.spendCoins(100); });
    expect(success).toBe(true);
    expect(result.current.coins).toBe(100);
    expect(localStorage.getItem('wr-coins')).toBe('350');
  });
  it('does not spend or report success when the account rejects the purchase', async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: 'player' } } }, error: null });
    mocks.profile.mockResolvedValue({ data: { coins: 50 }, error: null });
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    const { result } = await mount();
    let success = true;
    await act(async () => { success = await result.current.spendCoins(100); });
    expect(success).toBe(false);
    expect(result.current.coins).toBe(50);
  });
  it('preserves a confirmed purchase even if the following balance read fails', async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: 'player' } } }, error: null });
    mocks.profile.mockResolvedValue({ data: { coins: 200 }, error: null });
    const { result } = await mount();
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.profile.mockResolvedValue({ data: null, error: new Error('offline') });
    let success = false;
    await act(async () => { success = await result.current.spendCoins(100); });
    expect(success).toBe(true);
    expect(result.current.coins).toBe(100);
  });
  it('shares the updated balance across mounted consumers', async () => {
    const { useCoins } = await import('@/hooks/useCoins');
    const { result } = renderHook(() => ({ shop: useCoins(), game: useCoins() }));
    await act(async () => { await result.current.shop.spendCoins(100); });
    expect(result.current.shop.coins).toBe(250);
    expect(result.current.game.coins).toBe(250);
  });
});
