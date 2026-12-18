import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Coins, Check, ChevronLeft, ChevronRight, Lock, Video, HelpCircle } from 'lucide-react';
import { useSfx } from '@/hooks/useSfx';
import { useSettings, type GameBackground, type TileStyle } from '@/contexts/SettingsContext';
import { useGameBackground } from '@/hooks/useGameBackground';
import { useMenuMusic } from '@/hooks/useMenuMusic';
import { useCoins } from '@/hooks/useCoins';
import { useUnlocks } from '@/hooks/useUnlocks';
import { useTranslation } from '@/hooks/useTranslation';
import { showRewardedAd } from '@/lib/fb';
import { bgShopItems, tileShopItems, miscShopItems, type UnlockMethod } from '@/data/shopData';
import { BUBBLE_COLOR_STYLES, type BubbleColor } from '@/data/gameConstants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { BubbleTitle } from '@/components/BubbleTitle';
import { BackButton } from '@/components/MenuButton';
import cloudsBg from '@/assets/bg-clouds.jpg';
import woodBg from '@/assets/bg-wood.jpg';
import spaceBg from '@/assets/bg-space.jpg';
import volcanoBg from '@/assets/bg-volcano.jpg';
import beachBg from '@/assets/bg-beach.jpg';
import underwaterBg from '@/assets/bg-underwater.jpg';
import shipwreckBg from '@/assets/bg-shipwreck.jpg';
import caveBg from '@/assets/bg-cave.jpg';
import cityBg from '@/assets/bg-city.jpg';
import storybookBg from '@/assets/bg-storybook.jpg';
import moonBg from '@/assets/bg-moon.jpg';
import forestBg from '@/assets/bg-forest.jpg';
import spookyCastleBg from '@/assets/bg-spookycastle.jpg';
import christmasBg from '@/assets/bg-christmas.jpg';

// Pergament — samma 9-slice som MÅL-boxen i äventyret (bara för fyrkantiga knappar)
const PARCHMENT_BG = 'url(./nine_slice_knot_square.png)';
const PARCHMENT_TEXT = '#4a2f1a';
const PARCHMENT_SUBTEXT = '#6b4a2a';

const bgPreviews: Record<GameBackground, React.ReactNode> = {
  default: <div className="w-full h-full rounded-xl" style={{ background: 'linear-gradient(135deg, hsl(220, 60%, 12%) 0%, hsl(260, 50%, 18%) 50%, hsl(200, 55%, 15%) 100%)' }} />,
  storybook: <img src={storybookBg} alt="Storybook" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  clouds: <img src={cloudsBg} alt="Blue sky" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  wood: <img src={woodBg} alt="Walnut wood" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  space: <img src={spaceBg} alt="Space" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  volcano: <img src={volcanoBg} alt="Volcano" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  beach: <img src={beachBg} alt="Beach" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  underwater: <img src={underwaterBg} alt="Underwater" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  shipwreck: <img src={shipwreckBg} alt="Shipwreck" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  cave: <img src={caveBg} alt="Cave" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  city: <img src={cityBg} alt="City" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  moon: <img src={moonBg} alt="Moon" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  forest: <img src={forestBg} alt="Forest" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  spookycastle: <img src={spookyCastleBg} alt="Spooky Castle" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
  christmas: <img src={christmasBg} alt="Christmas" className="w-full h-full object-cover rounded-xl" loading="lazy" />,
};

const tileColors: BubbleColor[] = ['red', 'green', 'blue', 'yellow', 'pink'];
const CLIP_PATHS: Record<BubbleColor, string> = {
  red: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  green: 'none', blue: 'circle(50% at 50% 50%)', yellow: 'polygon(50% 10%, 90% 85%, 10% 85%)', pink: 'polygon(50% 5%, 90% 50%, 50% 95%, 10% 50%)',
};

function TilePreviewRow({ children }: { children: React.ReactNode }) {
  return <div className="w-full h-full rounded-xl flex items-center justify-center gap-1 p-2" style={{ background: 'rgba(0,0,0,0.5)' }}>{children}</div>;
}
function BubblePreview() { return <TilePreviewRow>{tileColors.map(c => { const s = BUBBLE_COLOR_STYLES[c]; return <div key={c} className="w-6 h-6 rounded-full flex items-center justify-center text- font-bold text-white" style={{ background: `radial-gradient(circle at 35% 30%, ${s.highlight}, ${s.bg})` }}>A</div>; })}</TilePreviewRow>; }
function RubikPreview() { return <TilePreviewRow>{tileColors.map(c => { const s = BUBBLE_COLOR_STYLES[c]; return <div key={c} className="w-6 h-6 flex items-center justify-center text- font-bold text-white" style={{ background: s.bg, border: '1.5px solid rgba(0,0,0,0.7)', borderRadius: '2px' }}>A</div>; })}</TilePreviewRow>; }
function ShapesPreview() { return <TilePreviewRow>{tileColors.map(c => { const s = BUBBLE_COLOR_STYLES[c]; const clip = CLIP_PATHS[c]; const isSquare = c === 'green'; return <div key={c} className="w-6 h-6 flex items-center justify-center relative"><div className="absolute inset-0" style={{ background: `radial-gradient(circle at 35% 30%, ${s.highlight}, ${s.bg})`, clipPath: isSquare ? 'none' : clip, borderRadius: isSquare ? '2px' : '0' }} /><span className="relative text- font-bold text-white z-10" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>A</span></div>; })}</TilePreviewRow>; }
function SoapBubblePreview() { return <TilePreviewRow>{tileColors.map(c => { const s = BUBBLE_COLOR_STYLES[c]; return <div key={c} className="w-6 h-6 rounded-full flex items-center justify-center relative" style={{ background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45), rgba(255,255,255,0.12) 35%, rgba(200,220,255,0.08) 60%, rgba(180,200,255,0.15))', border: '1px solid rgba(255,255,255,0.3)' }}><span className="text- font-black" style={{ color: s.bg, textShadow: `0 1px 0 ${s.highlight}` }}>A</span></div>; })}</TilePreviewRow>; }
function SportsPreview() { const balls = ['⚽', '🏑', '🏒', '🎾', '🏀']; return <TilePreviewRow>{balls.map((emoji, i) => <div key={i} className="w-6 h-6 rounded-full flex items-center justify-center relative"><span className="text-sm">{emoji}</span><span className="absolute text- font-black text-white z-10" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}>A</span></div>)}</TilePreviewRow>; }

const tilePreviews: Record<TileStyle, React.ReactNode> = { bubble: <BubblePreview />, rubik: <RubikPreview />, shapes: <ShapesPreview />, soapbubble: <SoapBubblePreview />, sports: <SportsPreview /> };

function UnlockMethodIcon({ method }: { method: UnlockMethod }) {
  if (method === 'coins') return <Coins className="w-3 h-3 text-yellow-400" />;
  if (method === 'ad') return <Video className="w-3 h-3 text-blue-400" />;
  if (method === 'achievement') return <HelpCircle className="w-3 h-3 text-purple-400" />;
  return null;
}

const Shop = () => {
  useMenuMusic();
  const navigate = useNavigate();
  const { playClick } = useSfx();
  const { settings, updateSettings } = useSettings();
  const bg = useGameBackground();
  const { coins, addCoins, spendCoins } = useCoins();
  const { isUnlocked, unlock } = useUnlocks();
  const { t } = useTranslation();
  const [infoItem, setInfoItem] = useState<{ name: string; description: string; method: UnlockMethod; cost?: number; itemId: string } | null>(null);

  const purchaseLock = useRef(false);
  const [buying, setBuying] = useState(false);

  const VISIBLE = 3;
  const [bgStart, setBgStart] = useState(() => { const idx = bgShopItems.findIndex(o => o.bgId === settings.background); return Math.max(0, Math.min(idx, bgShopItems.length - VISIBLE)); });
  const canLeft = bgStart > 0; const canRight = bgStart + VISIBLE < bgShopItems.length;
  const visibleBgs = bgShopItems.slice(bgStart, bgStart + VISIBLE);

  const TILE_VISIBLE = 3;
  const [tileStart, setTileStart] = useState(() => { const idx = tileShopItems.findIndex(o => o.tileId === settings.tileStyle); return Math.max(0, Math.min(idx, tileShopItems.length - TILE_VISIBLE)); });
  const canTileLeft = tileStart > 0; const canTileRight = tileStart + TILE_VISIBLE < tileShopItems.length;
  const visibleTiles = tileShopItems.slice(tileStart, tileStart + TILE_VISIBLE);

  // Translated shop item names
  const itemNames: Record<string, string> = {
    'bg-default': t.shopCosmicNight, 'bg-clouds': t.shopBlueSky, 'bg-wood': t.shopWalnut, 'bg-space': t.shopSpace,
    'bg-volcano': t.shopVolcano, 'bg-beach': t.shopBeach,
    'bg-shipwreck': t.shopShipwreck, 'bg-city': t.shopCity, 'bg-underwater': t.shopUnderwater, 'bg-cave': t.shopCave,
    'bg-forest': t.shopForest,
    'tile-bubble': t.shopBubbles, 'tile-rubik': 'Rubik', 'tile-shapes': t.shopShapes, 'tile-soapbubble': t.shopSoapBubbles, 'tile-sports': t.shopSport,
    'bg-christmas': t.shopChristmas,
  };

  const handleBgClick = (item: typeof bgShopItems[0]) => {
    playClick();
    if (isUnlocked(item.id)) updateSettings({ background: item.bgId });
    else setInfoItem({ name: itemNames[item.id] || item.name, description: item.unlockDescription, method: item.unlockMethod, cost: item.cost, itemId: item.id });
  };

  const handleTileClick = (item: typeof tileShopItems[0]) => {
    playClick();
    if (isUnlocked(item.id)) updateSettings({ tileStyle: item.tileId });
    else setInfoItem({ name: itemNames[item.id] || item.name, description: item.unlockDescription, method: item.unlockMethod, cost: item.cost, itemId: item.id });
  };

  const handleUnlock = async () => {
    if (!infoItem || purchaseLock.current) return;
    const item = infoItem;
    purchaseLock.current = true;
    setBuying(true);
    try {
      if (item.method === 'coins' && item.cost) {
        if (await spendCoins(item.cost)) { unlock(item.itemId); setInfoItem(null); }
        else toast.error(settings.language === 'sv' ? 'För få mynt' : 'Not enough coins');
      } else if (item.method === 'ad') { if (await showRewardedAd()) { unlock(item.itemId); setInfoItem(null); } else toast.error(settings.language === 'sv' ? 'Reklam är inte tillgänglig här' : 'Ads are not available here'); }
    } catch {
      toast.error(settings.language === 'sv' ? 'Köpet kunde inte genomföras. Försök igen.' : 'Purchase could not be completed. Try again.');
    } finally { purchaseLock.current = false; setBuying(false); }
  };

  const handleWatchAd = async () => { playClick(); if (await showRewardedAd()) addCoins(10); else toast.error(settings.language === 'sv' ? 'Reklam är inte tillgänglig här' : 'Ads are not available here'); };

  const renderCard = (opt: { id: string; name: string; preview: React.ReactNode }, isActive: boolean, locked: boolean, unlockMethod: UnlockMethod, onSelect: () => void) => (
    <button key={opt.id} onClick={onSelect} className="relative rounded-2xl overflow-hidden transition-all hover:scale-[1.03] active:scale-[0.97] flex-1" style={{ border: isActive ? '3px solid rgba(139,92,246,0.8)' : '3px solid rgba(255,255,255,0.1)', boxShadow: isActive ? '0 0 20px rgba(139,92,246,0.3)' : 'none' }}>
      <div className="aspect-[16/10] relative">{opt.preview}{locked && <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center" />}</div>
      <div className="absolute inset-x-0 bottom-0 p-2 text-center" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.7))' }}><span className="text-white text-sm font-medium">{itemNames[opt.id] || opt.name}</span></div>
      {isActive && !locked && <div className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.9)' }}><Check className="w-4 h-4 text-white" /></div>}
      {locked && <div className="absolute top-2 right-2 flex items-center gap-1"><div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}><Lock className="w-3 h-3 text-white/60" /></div><div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}><UnlockMethodIcon method={unlockMethod} /></div></div>}
    </button>
  );

const ArrowBtn = ({ direction, disabled, onClick: onArrowClick }: { direction: 'left' | 'right'; disabled: boolean; onClick: () => void }) => (
  <button
    onClick={() => { playClick(); onArrowClick(); }}
    disabled={disabled}
    className="shrink-0 w-10 h-10 flex items-center justify-center shadow-lg disabled:opacity-20 transition-all active:scale-90"
    style={{
      backgroundImage: 'url(./circlepergament.png)',
      backgroundSize: '100% 100%',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundColor: 'transparent',
      color: '#4a2f1a',
      border: 'none',
    }}
  >
    {direction === 'left' ? <ChevronLeft className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
  </button>
);

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 ${bg.className}`} style={bg.style}>
      <div className="mb-2"><BubbleTitle text={t.shop} size="md" /></div>
      <div className="flex items-center gap-2 mb-8"><Coins className="w-5 h-5 text-yellow-400" /><span className="text-yellow-400 font-bold">{Math.round(coins * 100) / 100} coins</span></div>

      <div className="w-full max-w-md space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-white/80 text-center mb-3">{t.backgrounds}</h2>
          <div className="flex items-center gap-2">
            <ArrowBtn direction="left" disabled={!canLeft} onClick={() => setBgStart(s => s - 1)} />
            <div className="grid grid-cols-3 gap-3 flex-1">{visibleBgs.map(item => { const locked = !isUnlocked(item.id); const active = !locked && settings.background === item.bgId; return renderCard({ id: item.id, name: item.name, preview: bgPreviews[item.bgId] }, active, locked, item.unlockMethod, () => handleBgClick(item)); })}</div>
            <ArrowBtn direction="right" disabled={!canRight} onClick={() => setBgStart(s => s + 1)} />
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white/80 text-center mb-3">{t.tiles}</h2>
          <div className="flex items-center gap-2">
            <ArrowBtn direction="left" disabled={!canTileLeft} onClick={() => setTileStart(s => s - 1)} />
            <div className="grid grid-cols-3 gap-3 flex-1">{visibleTiles.map(item => { const locked = !isUnlocked(item.id); const active = !locked && settings.tileStyle === item.tileId; return renderCard({ id: item.id, name: item.name, preview: tilePreviews[item.tileId] }, active, locked, item.unlockMethod, () => handleTileClick(item)); })}</div>
            <ArrowBtn direction="right" disabled={!canTileRight} onClick={() => setTileStart(s => s + 1)} />
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white/80 text-center mb-3">{t.other}</h2>
          <div className="grid grid-cols-3 gap-3">
            {miscShopItems.map(item => (
              <button key={item.id} onClick={() => {
                if (item.type === 'action') handleWatchAd();
                else if (item.type === 'navigate' && item.navigateTo) { playClick(); navigate(item.navigateTo); }
              }} className="relative rounded-2xl overflow-hidden transition-all hover:scale-[1.03] active:scale-[0.97] shadow-2xl" style={{ border: 'none', backgroundImage: PARCHMENT_BG, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' }}>
                <div className="aspect-[4/3] flex flex-col items-center justify-center gap-1 p-3">
                  <span className="text-3xl">{item.icon}</span>
                  <span className="text-sm font-semibold" style={{ color: PARCHMENT_TEXT }}>{item.id === 'watch-ad' ? t.shopWatchAd : item.id === 'adventure-mode' ? t.shopAdventure : item.id === 'daily-challenge' ? (settings.language === 'sv' ? 'Daglig utmaning' : 'Daily challenge') : item.id === 'powerups' ? (settings.language === 'sv' ? 'Powerups' : 'Powerups') : item.name}</span>
                  <span className="text- leading-tight text-center" style={{ color: PARCHMENT_SUBTEXT }}>{item.id === 'watch-ad' ? t.shopWatchAdDesc : item.id === 'adventure-mode' ? t.shopAdventureDesc : item.id === 'daily-challenge' ? (settings.language === 'sv' ? 'Ny utmaning varje dag. Tjäna upp till 50 mynt.' : 'A new challenge every day. Earn up to 50 coins.') : item.description}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <BackButton onClick={() => { playClick(); navigate('/'); }} icon={<ArrowLeft className="w-4 h-4" />} label={t.mainMenu} className="mt-8" />

      <Dialog open={!!infoItem} onOpenChange={(open) => !open && setInfoItem(null)}>
        <DialogContent className="max-w-xs rounded-2xl border-white/10" style={{ background: 'rgba(15,23,42,0.95)', backdropFilter: 'blur(20px)' }}>
          <DialogHeader>
            <DialogTitle className="text-white text-center text-lg">{infoItem?.name}</DialogTitle>
            <DialogDescription className="text-white/70 text-center text-sm pt-2">{infoItem?.description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 mt-2">
            {infoItem?.method === 'coins' && (
              <Button onClick={handleUnlock} disabled={buying || coins < (infoItem.cost ?? 0)} className="w-full gap-2" style={{ background: coins >= (infoItem.cost ?? 0) ? 'rgba(139,92,246,0.8)' : 'rgba(100,100,100,0.5)' }}>
                <Coins className="w-4 h-4 text-yellow-400" /> {t.buyFor} {infoItem.cost} coins
              </Button>
            )}
            {infoItem?.method === 'ad' && <Button onClick={handleUnlock} className="w-full gap-2" style={{ background: 'rgba(59,130,246,0.8)' }}><Video className="w-4 h-4" /> {t.watchAdUnlock}</Button>}
            {infoItem?.method === 'achievement' && <div className="text-center text-white/50 text-sm py-2"><HelpCircle className="w-5 h-5 mx-auto mb-1 text-purple-400" />{t.achievementUnlock}</div>}
            <Button onClick={() => setInfoItem(null)} variant="ghost" className="w-full text-white/60 hover:text-white hover:bg-white/10">{t.close}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Shop;
