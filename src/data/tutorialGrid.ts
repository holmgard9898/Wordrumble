import { BubbleData, BubbleColor, ROWS, COLS } from './gameConstants';
import type { GameLanguage } from './languages';
import { getLanguageConfig } from './languages';

interface TutorialWordSetup {
  word: string; // 3 bokstäver, t.ex. CAT eller BIL
  l1: string;
  l2: string; // Bokstaven som ska svepas ner
  l3: string;
}

export const TUTORIAL_SETUPS: Record<GameLanguage, TutorialWordSetup> = {
  en: { word: 'CAT', l1: 'C', l2: 'A', l3: 'T' },
  sv: { word: 'BIL', l1: 'B', l2: 'I', l3: 'L' },
  de: { word: 'ROT', l1: 'R', l2: 'O', l3: 'T' },
  es: { word: 'SOL', l1: 'S', l2: 'O', l3: 'L' },
  fr: { word: 'LAC', l1: 'L', l2: 'A', l3: 'C' },
  it: { word: 'SOL', l1: 'S', l2: 'O', l3: 'L' },
  pt: { word: 'SOL', l1: 'S', l2: 'O', l3: 'L' },
  nl: { word: 'KAT', l1: 'K', l2: 'A', l3: 'T' },
  no: { word: 'BIL', l1: 'B', l2: 'I', l3: 'L' },
  da: { word: 'BIL', l1: 'B', l2: 'I', l3: 'L' },
  fi: { word: 'PUU', l1: 'P', l2: 'U', l3: 'U' },
};

// Fyllnadsfärgerna undviker oavsiktliga ord innan tutorialsvepet.
const FILLER_COLORS: BubbleColor[] = ['blue', 'yellow', 'pink'];

let tutorialIdCounter = 1;

export function createTutorialGrid(
  lang: GameLanguage
): BubbleData[][] {
  const setup = TUTORIAL_SETUPS[lang] || TUTORIAL_SETUPS.en;
  const { letterPool, letterValues } = getLanguageConfig(lang);

  // Matcha språkets vanliga Classic-fördelning utanför den förbestämda demonstrationen.
  const grid: BubbleData[][] = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      const letter = letterPool[Math.floor(Math.random() * letterPool.length)];
      const color = FILLER_COLORS[(r + c) % FILLER_COLORS.length];
      return {
        id: `tut-${tutorialIdCounter++}`,
        letter,
        value: letterValues[letter] ?? 1,
        color,
      };
    })
  );

  // Placera målordet på vänstra planhalvan: rad 5, kolumn 1, 2 och 3
  const targetRow = 5;
  const col1 = 1;
  const col2 = 2;
  const col3 = 3;


  // Vänster bokstav (RÖD)
  grid[targetRow][col1] = {
    id: `tut-target-1`,
    letter: setup.l1,
    value: letterValues[setup.l1] || 1,
    color: 'red',
  };

  // Mittenbokstav (GRÖN - fel färg!)
  grid[targetRow][col2] = {
    id: `tut-target-mid-green`,
    letter: setup.l2,
    value: letterValues[setup.l2] || 1,
    color: 'green',
  };

  // Höger bokstav (RÖD)
  grid[targetRow][col3] = {
    id: `tut-target-3`,
    letter: setup.l3,
    value: letterValues[setup.l3] || 1,
    color: 'red',
  };

  // En rad ovanför mitten (neutral fyllnad)
  grid[targetRow - 1][col2] = {
    id: `tut-filler-mid`,
    letter: 'X',
    value: 1,
    color: 'blue',
  };

  // Två rader ovanför mitten: RÖD matchande mittenbokstav som ska svepas ner!
  grid[targetRow - 2][col2] = {
    id: `tut-target-mid-red`,
    letter: setup.l2,
    value: letterValues[setup.l2] || 1,
    color: 'red',
  };

  return grid;
}

