import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, Swords, ShoppingBag, BarChart3, Settings, Map } from 'lucide-react';
import { useSfx } from '@/hooks/useSfx';
import { useGameBackground } from '@/hooks/useGameBackground';
import { useMenuMusic } from '@/hooks/useMenuMusic';
import { useTranslation } from '@/hooks/useTranslation';
import { useDailyChallenge } from '@/hooks/useDailyChallenge';
import { DailyChallengePopup } from '@/components/DailyChallengePopup';
import { MenuButton } from '@/components/MenuButton';
import { Snowfall } from '@/components/Snowfall';
import { SeoHead } from '@/components/SeoHead';
import { MascotBubble } from '@/components/tutorial/MascotBubble';
import logoUrl from '@/assets/word-rumble-logo.png';

// Daglig utmaning-popen är avstängd tills vi har fler dagliga utmaningar i poolen.
// Sätt till true igen när DAILY_CHALLENGES har växt.
const DAILY_POPUP_ENABLED = false;

const MENU_TOUR_KEY = 'wr_menu_tour_completed';

// Första starten går direkt till första Adventure-nivån istället för
// Classic-tutorialen. Sätt till false för att återaktivera tutorialen.
const FIRST_LAUNCH_TO_ADVENTURE = true;

const MainMenu = () => {
  useMenuMusic();
  const navigate = useNavigate();
  const { playClick } = useSfx();
  const bg = useGameBackground();
  const { t } = useTranslation();
  const { shouldShowPopup, markPopupShown } = useDailyChallenge();
  const [popupOpen, setPopupOpen] = useState(false);
  const [tourStep, setTourStep] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (DAILY_POPUP_ENABLED && shouldShowPopup) {
      const id = setTimeout(() => { setPopupOpen(true); markPopupShown(); }, 600);
      return () => clearTimeout(id);
    }
  }, [shouldShowPopup, markPopupShown]);

  // Vid allra första starten: gå direkt till första Adventure-nivån
  // (eller Classic-tutorialen om FIRST_LAUNCH_TO_ADVENTURE är false).
  // Efteråt: visa 2-stegs-rundturen en gång.
  useEffect(() => {
    const tutorialDone = localStorage.getItem('wr_tutorial_completed');
    if (!tutorialDone) {
      if (FIRST_LAUNCH_TO_ADVENTURE) {
        try { localStorage.setItem('wr_tutorial_completed', 'true'); } catch { /* ignore */ }
        navigate('/adventure/adv-1', { replace: true });
      } else {
        navigate('/game/classic', { replace: true });
      }
      return;
    }
    const tourDone = localStorage.getItem(MENU_TOUR_KEY);
    if (!tourDone) {
      setTourStep(1);
    }
  }, [navigate]);

  const finishTour = () => {
    try { localStorage.setItem(MENU_TOUR_KEY, 'true'); } catch { /* ignore */ }
    setTourStep(0);
  };

  const handleTourNext = () => {
    playClick();
    if (tourStep === 1) {
      setTourStep(2);
    } else {
      finishTour();
    }
  };

  const go = (path: string) => {
    if (tourStep > 0) finishTour();
    playClick();
    navigate(path);
  };

  const goAdventure = () => {
    if (tourStep > 0) finishTour();
    playClick();
    let last = 1;
    try { last = parseInt(localStorage.getItem('wr-adventure-last-map') || '1', 10) || 1; } catch { /* ignore */ }
    if (last === 2) navigate('/adventure/map/2');
    else if (last === 3) navigate('/adventure/map/3');
    else navigate('/adventure');
  };

  const highlightPair = tourStep === 1;
  const highlightAdventure = tourStep === 2;

  return (
    <div
      className={`relative h-[100dvh] overflow-hidden flex flex-col items-center justify-end pt-[6vh] pb-[14vh] px-4 ${bg.className}`}
      style={{ ...bg.style, backgroundPosition: 'center 55%', backgroundSize: 'cover' }}
    >
      <SeoHead
        title="Word Rumble — Bubble Word Puzzle Game"
        description="Play Word Rumble: swap colorful bubbles to form words, beat adventure levels, and challenge friends in async multiplayer."
        path="/"
      />
      <Snowfall />

      {/* Mjuk mörk ton bakom de markerade knapparna – blockerar aldrig klick */}
      {tourStep > 0 && (
        <div className="fixed inset-0 z-30 bg-black/45 pointer-events-none transition-opacity" />
      )}

      {/* Här har jag ändrat mt-[22vh] till mt-[30vh] för att sänka loggan */}
      <div className="relative z-10 w-full max-w-[16rem] sm:max-w-[18rem] flex justify-center mt-[40vh] mb-[-4vh]">
        <img
          src={logoUrl}
          alt="Word Rumble"
          className="w-full h-auto select-none pointer-events-none drop-shadow-[0_8px_22px_rgba(0,0,0,0.45)]"
          draggable={false}
        />
      </div>

      <div className="relative z-40 flex flex-col gap-4 w-full max-w-xs">
        <div
          className={`flex flex-col gap-4 rounded-2xl transition-all duration-300 ${
            highlightPair
              ? 'p-1.5 -m-1.5 ring-4 ring-amber-300/90 shadow-[0_0_28px_rgba(252,211,77,0.65)] bg-black/15'
              : ''
          }`}
        >
          <MenuButton onClick={() => go('/play')} icon={<Gamepad2 className="w-5 h-5" />} label={t.play} gradient="blue" />
          <MenuButton onClick={() => go('/challenge')} icon={<Swords className="w-5 h-5" />} label={t.challenge} gradient="red" />
        </div>

        <div
          className={`rounded-2xl transition-all duration-300 ${
            highlightAdventure
              ? 'p-1.5 -m-1.5 ring-4 ring-amber-300/90 shadow-[0_0_28px_rgba(252,211,77,0.75)] animate-pulse'
              : ''
          }`}
        >
          <MenuButton onClick={goAdventure} icon={<Map className="w-5 h-5" />} label={t.adventureTitle} gradient="amber" />
        </div>

        <MenuButton onClick={() => go('/shop')} icon={<ShoppingBag className="w-5 h-5" />} label={t.shop} gradient="green" />
        <div className="grid grid-cols-2 gap-3 mt-1">
          <MenuButton onClick={() => go('/statistics')} icon={<BarChart3 className="w-4 h-4" />} label={t.statistics} gradient="purple" size="md" />
          <MenuButton onClick={() => go('/settings')} icon={<Settings className="w-4 h-4" />} label={t.settingsTitle} gradient="purple" size="md" />
        </div>
      </div>

      {tourStep > 0 && (
        <MascotBubble
          message={tourStep === 1 ? t.tutMenuPlayChallenge : t.tutMenuAdventure}
          nextLabel={tourStep === 1 ? t.tutNext : t.tutGotIt}
          onNext={handleTourNext}
          onSkip={finishTour}
        />
      )}

      {DAILY_POPUP_ENABLED && <DailyChallengePopup open={popupOpen} onOpenChange={setPopupOpen} />}
    </div>
  );
};

export default MainMenu;
