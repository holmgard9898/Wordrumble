import React from "react";
import panelImg from "./nine_slice_knot_square.png";

// === 9-SLICE PANEL ===
// Bild: 600x600, snitt 24, ram 12px tunn, kvisthål + naturliga ådror, inga svarta streck
// Används för ALLA paneler - kvadrat + lång bar. Hörnen sträcks aldrig ut.

type PanelProps = {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

function Panel({ children, className = "", style }: PanelProps) {
  return (
    <div
      className={`game-panel ${className}`}
      style={{
        background: "transparent",
        border: "24px solid transparent",
        borderImageSource: `url(${panelImg})`,
        borderImageSlice: "24 fill",
        borderImageWidth: "24px",
        borderImageRepeat: "stretch",
        borderImageOutset: 0,
        boxSizing: "border-box",
        padding: "18px 22px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "#3b2a16",
        fontFamily: "Georgia, 'Times New Roman', serif",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// === GAME INFO ===
type GameInfoProps = {
  score: number;
  movesLeft: number;
  word: string;
  targetWord?: string;
  onReset?: () => void;
};

export default function GameInfo({
  score,
  movesLeft,
  word,
  targetWord,
  onReset,
}: GameInfoProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 24,
        alignItems: "center",
        width: "100%",
      }}
    >
      {/* POÄNG - kvadrat */}
      <Panel style={{ width: 420, height: 420 }}>
        <div style={{ fontSize: 14, letterSpacing: 3, opacity: 0.75 }}>POÄNG</div>
        <div style={{ fontSize: 48, lineHeight: 1.1 }}>{score}</div>
      </Panel>

      {/* ORD-BAREN - lång rektangel, samma 9-slice källa */}
      <Panel style={{ width: "100%", maxWidth: 1100, height: 200 }}>
        <div style={{ fontSize: 14, letterSpacing: 3, opacity: 0.75 }}>DITT ORD</div>
        <div style={{ fontSize: 36, letterSpacing: 4 }}>{word || "_ _ _ _ _"}</div>
        {targetWord ? (
          <div style={{ fontSize: 13, opacity: 0.6, marginTop: 6 }}>
            Mål: {targetWord}
          </div>
        ) : null}
      </Panel>

      {/* DRAG KVAR + RESET - rad */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
        <Panel style={{ width: 220, height: 140 }}>
          <div style={{ fontSize: 14, letterSpacing: 3, opacity: 0.75 }}>DRAG KVAR</div>
          <div style={{ fontSize: 28 }}>{movesLeft}</div>
        </Panel>

        <Panel style={{ width: 220, height: 140 }}>
          <button
            onClick={onReset}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 20,
              letterSpacing: 2,
              color: "#3b2a16",
            }}
          >
            ↺ BÖRJA OM
          </button>
        </Panel>
      </div>
    </div>
  );
}

export { Panel };
