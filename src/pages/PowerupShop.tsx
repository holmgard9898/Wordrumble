import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Coins, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSfx } from '@/hooks/useSfx';
import { useGameBackground } from '@/hooks/useGameBackground';
import { useMenuMusic } from '@/hooks/useMenuMusic';
import { useCoins } from '@/hooks/useCoins';
import { useTranslation } from '@/hooks/useTranslation';
import { useSettings } from '@/contexts/SettingsContext';
import { usePowerupInventory, POWERUP_COST, type PowerupId } from '@/hooks/usePowerupInventory';
import { BubbleTitle } from '@/components/BubbleTitle';
import { BackButton } from '@/components/MenuButton';
import { toast } from 'sonner';

interface PowerupDef {
  id: PowerupId;
  emoji: string;
  nameSv: string;
  nameEn: string;
  descSv: string;
  descEn: string;
}

const POWERUPS: PowerupDef[] = [
  { id: 'swapletter', emoji: '🔤', nameSv: 'Byt bokstav', nameEn: 'Swap letter', descSv: 'Byt bokstav på en bricka under spelet.', descEn: 'Swap a tile’s letter during play.' },
  { id: 'swapcolor', emoji: '🎨', nameSv: 'Byt färg', nameEn: 'Swap color', descSv: 'Byt färg på en bricka under spelet.', descEn: 'Swap a tile’s color during play.' },
  { id: 'rocket', emoji: '🚀', nameSv: 'Raket', nameEn: 'Rocket', descSv: 'Skjut upp en raket och spräck en hel kolumn.', descEn: 'Fire a rocket and pop an entire column.' },
];

const PowerupShop = () => {
  useMenuMusic();
  const navigate = useNavigate();
  const { playClick } = useSfx();
  const bg = useGameBackground();
  const { coins, spendCoins } = useCoins();
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { inventory, add } = usePowerupInventory();
  const lang = settings.language;
  const purchaseLock = useRef(false);
  const [buying, setBuying] = useState(false);

  const buy = async (id: PowerupId) => {
    if (purchaseLock.current) return;
    purchaseLock.current = true;
    setBuying(true);
    playClick();
    try {
      if (await spendCoins(POWERUP_COST)) {
        add(id, 1);
        toast.success(lang === 'sv' ? 'Powerup köpt!' : 'Powerup purchased!');
      } else {
        toast.error(lang === 'sv' ? 'För få mynt' : 'Not enough coins');
      }
    } catch {
      toast.error(lang === 'sv' ? 'Köpet kunde inte genomföras. Försök igen.' : 'Purchase could not be completed. Try again.');
    } finally {
      purchaseLock.current = false;
      setBuying(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col items-center p-4 ${bg.className}`} style={bg.style}>
      <div className="mb-2 mt-4"><BubbleTitle text={lang === 'sv' ? 'Powerups' : 'Powerups'} size="md" /></div>
      <div className="flex items-center gap-2 mb-6">
        <Coins className="w-5 h-5 text-yellow-400" />
        <span className="text-yellow-400 font-bold">{Math.round(coins * 100) / 100} coins</span>
      </div>

      <p className="text-white/70 text-sm text-center max-w-sm mb-6">
        {lang === 'sv'
          ? 'Köp powerups för att använda i äventyrsläget. Varje powerup kostar 100 mynt och förbrukas vid användning.'
          : 'Buy powerups to use in Adventure mode. Each powerup costs 100 coins and is consumed on use.'}
      </p>

      <div className="w-full max-w-md flex flex-col gap-3">
        {POWERUPS.map(p => {
          const owned = inventory[p.id] ?? 0;
          const canAfford = coins >= POWERUP_COST;
          return (
            <div key={p.id} className="rounded-2xl p-4 flex items-center gap-4" style={{ backgroundImage: 'url(./nine_slice_knot_square.png)', backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.25)' }}>
              <div className="w-14 h-14 flex items-center justify-center text-4xl shrink-0" style={{ background: 'transparent' }}>
                {p.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold" style={{ color: '#4a2f1a' }}>{lang === 'sv' ? p.nameSv : p.nameEn}</div>
                <div className="text-xs leading-tight" style={{ color: '#6b4a2a' }}>{lang === 'sv' ? p.descSv : p.descEn}</div>
                <div className="text-xs mt-1" style={{ color: '#6b4a2a' }}>
                  {lang === 'sv' ? 'Du äger:' : 'Owned:'} <span className="font-bold" style={{ color: '#4a2f1a' }}>{owned}</span>
                </div>
              </div>
              <Button
                onClick={() => buy(p.id)}
                aria-label={`${lang === 'sv' ? 'Köp' : 'Buy'} ${lang === 'sv' ? p.nameSv : p.nameEn}`}
                disabled={!canAfford || buying}
                className="gap-1 shrink-0"
                style={{
                  backgroundImage: 'url(./nine_slice_knot_square.png)',
                  backgroundSize: '100% 100%',
                  backgroundRepeat: 'no-repeat',
                  backgroundColor: 'transparent',
                  color: '#4a2f1a',
                  border: 'none',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                  opacity: canAfford ? 1 : 0.55,
                }}
              >
                <Plus className="w-4 h-4" />
                <Coins className="w-3.5 h-3.5" style={{ color: '#a16207' }} />
                <span className="font-bold">{POWERUP_COST}</span>
              </Button>
            </div>
          );
        })}
      </div>

      <BackButton onClick={() => { playClick(); navigate('/shop'); }} icon={<ArrowLeft className="w-4 h-4" />} label={t.shop} className="mt-8" />
    </div>
  );
};

export default PowerupShop;
