// wr_facebook_instant: FBInstant SDK, laddas bara pa Facebook
declare const FBInstant: any;

export function isFacebookInstant(): boolean {
  const h = window.location.hostname;
  return h.includes("facebook") || h.includes("fbcdn") || h.includes("fbsbx") || h.includes("instant") ||
    new URLSearchParams(window.location.search).has("fb");
}

function loadSdk(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).FBInstant) return resolve();
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/fbinstant.7.1.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("FBInstant SDK kunde inte laddas"));
    document.head.appendChild(s);
  });
}

export async function initFacebookInstant(): Promise<void> {
  if (!isFacebookInstant()) return;
  try {
    await loadSdk();
    await FBInstant.initializeAsync();
    FBInstant.setLoadingProgress(100);
    await FBInstant.startGameAsync();
    const player = {
      id: FBInstant.player.getID(),
      name: FBInstant.player.getName(),
      photo: FBInstant.player.getPhoto(),
    };
    localStorage.setItem("wr_fb_player", JSON.stringify(player));
    console.log("[WordRumble FB]", player);
  } catch (e) {
    console.warn("[WordRumble FB] init misslyckades, startar anda", e);
  }
}

// Placement ID from Audience Network / Monetization Manager.
// Set VITE_FB_REWARDED_PLACEMENT_ID in .env when created.
const REWARDED_PLACEMENT_ID = (import.meta.env.VITE_FB_REWARDED_PLACEMENT_ID as string) || '';

let preloadedAd: any = null;

export async function preloadRewardedAd(): Promise<void> {
  if (!isFacebookInstant() || !REWARDED_PLACEMENT_ID || preloadedAd) return;
  try {
    const fb = (window as any).FBInstant;
    preloadedAd = await fb.getRewardedVideoAsync(REWARDED_PLACEMENT_ID);
    await preloadedAd.loadAsync();
  } catch {
    preloadedAd = null;
  }
}

export async function showRewardedAd(): Promise<boolean> {
  if (!isFacebookInstant() || !REWARDED_PLACEMENT_ID) return false;
  try {
    if (!preloadedAd) await preloadRewardedAd();
    if (!preloadedAd) return false;
    const ad = preloadedAd;
    preloadedAd = null;
    await ad.showAsync();
    preloadRewardedAd();
    return true;
  } catch {
    preloadedAd = null;
    return false;
  }
}
