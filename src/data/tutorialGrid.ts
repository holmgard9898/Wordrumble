import { BubbleData, BubbleColor, ROWS, COLS } from './gameConstants';
import type { GameLanguage } from './languages';
import { getLanguageConfig } from './languages';

interface TutorialWordSetup {
  word: string;
  l1: string;
  l2: string;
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
  pl: { word: 'KOT', l1: 'K', l2: 'O', l3: 'T' },
  cs: { word: 'PES', l1: 'P', l2: 'E', l3: 'S' },
};

// Fyllnadsfärgerna undviker oavsiktliga ord innan tutorialsvepet.
const FILLER_COLORS: BubbleColor[] = ['blue', 'yellow', 'pink'];

let tutorialIdCounter = 1;

const SURGE_TUTORIAL_WORDS: Record<GameLanguage, string[]> = {
  en: ['AXE', 'JET'],
  sv: ['KEX', 'FIX'],
  de: ['AXT'],
  es: ['LUZ', 'PEZ'],
  fr: ['JEU', 'GAZ'],
  it: ['QUI', 'ZOO'],
  pt: ['PAZ', 'VOZ'],
  nl: ['TAX', 'BOX'],
  no: ['SYV', 'ØYE'],
  da: ['KÆK'],
  fi: ['YHÄ'],
  pl: ['LEW', 'NOS'],
  cs: ['PES', 'LES'],
};

function createWordTutorialGrid(
  lang: GameLanguage,
  setup: TutorialWordSetup,
  oneStepTarget = false,
): BubbleData[][] {
  const { letterPool, letterValues } = getLanguageConfig(lang);

  // Matcha språkets vanliga Classic-fördelning utanför den förbestämda demonstrationen.
  const grid: BubbleData[][] = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      const letter = letterPool[Math.floor(Math.random() * letterPool.length)];
      const color = FILLER_COLORS[(r + c) % FILLER_COLORS.length];
      return {
        id: `tut-${tutorialIdCounter++}`,
        letter,
        value: letterValues[letter.toUpperCase()] ?? 1,
        color,
      };
    })
  );

  // The target word sits on row 5; Surge keeps its matching middle tile one row above.
  const targetRow = 5;
  const col1 = 1;
  const col2 = 2;
  const col3 = 3;

  grid[targetRow][col1] = {
    id: `tut-target-1-${tutorialIdCounter++}`,
    letter: setup.l1,
    value: letterValues[setup.l1.toUpperCase()] ?? 1,
    color: 'red',
  };
  grid[targetRow][col2] = {
    id: `tut-target-mid-${tutorialIdCounter++}`,
    letter: setup.l2,
    value: letterValues[setup.l2.toUpperCase()] ?? 1,
    color: 'green',
  };
  grid[targetRow][col3] = {
    id: `tut-target-3-${tutorialIdCounter++}`,
    letter: setup.l3,
    value: letterValues[setup.l3.toUpperCase()] ?? 1,
    color: 'red',
  };

  if (oneStepTarget) {
    grid[targetRow - 1][col2] = {
      id: `tut-target-mid-red-${tutorialIdCounter++}`,
      letter: setup.l2,
      value: letterValues[setup.l2.toUpperCase()] ?? 1,
      color: 'red',
    };
  } else {
    grid[targetRow - 1][col2] = {
      id: `tut-filler-mid-${tutorialIdCounter++}`,
      letter: 'X',
      value: letterValues['X'] ?? 1,
      color: 'blue',
    };
    grid[targetRow - 2][col2] = {
      id: `tut-target-mid-red-${tutorialIdCounter++}`,
      letter: setup.l2,
      value: letterValues[setup.l2.toUpperCase()] ?? 1,
      color: 'red',
    };
  }

  return grid;
}

export function createTutorialGrid(lang: GameLanguage): BubbleData[][] {
  return createWordTutorialGrid(lang, TUTORIAL_SETUPS[lang] || TUTORIAL_SETUPS.en);
}

export function createSurgeTutorialGrid(
  lang: GameLanguage,
  isValidWord: (word: string) => boolean,
): BubbleData[][] {
  const { letterPool, letterValues } = getLanguageConfig(lang);
  const preferredWords = SURGE_TUTORIAL_WORDS[lang] ?? SURGE_TUTORIAL_WORDS.en;
  const preferred = preferredWords.find((word) => isValidWord(word.toLowerCase()));
  const fallbackLetters = [...new Set(letterPool)];
  const candidates = preferred ? [preferred] : [];

  if (!preferred) {
    for (const first of fallbackLetters) {
      for (const second of fallbackLetters) {
        for (const third of fallbackLetters) {
          candidates.push(`${first}${second}${third}`);
        }
      }
    }
  }

  const word = candidates.find((candidate) => {
    const score = [...candidate].reduce((total, letter) => total + (letterValues[letter.toUpperCase()] ?? 1), 0);
    return score >= 10 && score < 15 && isValidWord(candidate.toLowerCase());
  });
  if (!word) {
    throw new Error(`Unable to create a Surge tutorial word for language "${lang}".`);
  }

  return createWordTutorialGrid(lang, {
    word,
    l1: word[0],
    l2: word[1],
    l3: word[2],
  }, true);
}
