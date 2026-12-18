import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Route, Routes, useParams } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SettingsProvider } from "@/contexts/SettingsContext";
import MainMenu from "./pages/MainMenu";
import SingleplayerMenu from "./pages/SingleplayerMenu";
import MultiplayerMenu from "./pages/MultiplayerMenu";
import GamePage from "./pages/GamePage";
import MultiplayerGamePage from "./pages/MultiplayerGamePage";
import SettingsPage from "./pages/SettingsPage";
import Statistics from "./pages/Statistics";
import Shop from "./pages/Shop";
import PowerupShop from "./pages/PowerupShop";
import DailyChallengePage from "./pages/DailyChallengePage";
import AuthPage from "./pages/AuthPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFound from "./pages/NotFound";
import AdventureMap from "./pages/AdventureMap";
import AdventureGamePage from "./pages/AdventureGamePage";
import InfoPage from "./pages/InfoPage";
import { RouteSeo } from "./components/RouteSeo";
import { supabase } from "./integrations/supabase/client";

const queryClient = new QueryClient();


// wr_access_token_fix: fånga #access_token innan HashRouter tror att det är en sida
if (typeof window !== "undefined" && window.location.hash.includes("access_token")) {
  const _params = new URLSearchParams(window.location.hash.replace(/^#\/?/, ""));
  const _at = _params.get("access_token");
  const _rt = _params.get("refresh_token");
  if (_at && _rt) {
    supabase.auth.setSession({ access_token: _at, refresh_token: _rt });
    window.location.hash = "#/";
  } else {
    window.location.hash = "#/";
  }
}
export const AdventureLevelRoute = () => {
  const { levelId } = useParams();
  return <AdventureGamePage key={levelId} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SettingsProvider>
        <Toaster />
        <Sonner />
        <HashRouter>
          <RouteSeo />
          {/* Spel-skal: får aldrig bli större än fönstret det ligger i.
              Sidor scrollar INNE i skalet, aldrig utanför det. */}
          <div
            style={{
              width: "100%",
              height: "100dvh",
              maxHeight: "100dvh",
              margin: "0 auto",
              overflowX: "hidden",
              overflowY: "auto",
              position: "relative",
            }}
          >
            <Routes>
              <Route path="/" element={<MainMenu />} />
              <Route path="/play" element={<SingleplayerMenu />} />
              <Route path="/challenge" element={<MultiplayerMenu />} />
              <Route path="/match/:matchId" element={<MultiplayerGamePage />} />
              <Route path="/game/:mode" element={<GamePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/statistics" element={<Statistics />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/shop/powerups" element={<PowerupShop />} />
              <Route path="/daily" element={<DailyChallengePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/info" element={<InfoPage />} />
              <Route path="/adventure" element={<AdventureMap />} />
              <Route path="/adventure/map/2" element={<AdventureMap mapNumber={2} />} />
              <Route path="/adventure/map/3" element={<AdventureMap mapNumber={3} />} />
              <Route path="/adventure/:levelId" element={<AdventureLevelRoute />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </HashRouter>
      </SettingsProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
