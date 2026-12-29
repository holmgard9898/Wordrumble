import { BubbleData, Position, ROWS, COLS, MIN_WORD_LENGTH, MAX_WORD_LENGTH } from '@/data/gameConstants';

export interface HandMove { from: Position; to: Position; }

interface Cell { letter: string; color: string; id: string; special: boolean; }
interface Found { word: string; positions: Position[]; }

const DIRS = [[-1,0],[1,0],[0,-1],[0,1]] as const;

function scanLines(board: Cell[], rows: Set<number>, cols: Set<number>,
  isValidWord: (w: string) => boolean, used: Set<string>): Found[] {
  const found: Found[] = [];
  const scan = (cells: { cell: Cell; pos: Position }[]) => {
    let i = 0;
    while (i < cells.length) {
      if (cells[i].cell.special) { i++; continue; }
      const color = cells[i].cell.color;
      let end = i;
      while (end < cells.length && !cells[end].cell.special && cells[end].cell.color === color) end++;
      for (let len = Math.min(end - i, MAX_WORD_LENGTH); len >= MIN_WORD_LENGTH; len--) {
        for (let s = i; s + len <= end; s++) {
          const word = cells.slice(s, s + len).map(x => x.cell.letter).join('').toLowerCase();
          if (!used.has(word) && isValidWord(word)) {
            found.push({ word, positions: cells.slice(s, s + len).map(x => x.pos) });
          }
        }
      }
      i = end === i ? i + 1 : end;
    }
  };
  rows.forEach(r => scan(Array.from({ length: COLS }, (_, c) => ({ cell: board[r * COLS + c], pos: { row: r, col: c } }))));
  cols.forEach(c => scan(Array.from({ length: ROWS }, (_, r) => ({ cell: board[r * COLS + c], pos: { row: r, col: c } }))));
  return found;
}

/** Kortaste svepsekvens som bildar målordet med hint-bubblorna, utan att
 *  något annat giltigt ord matchar på vägen. Returnerar första draget. */
export function solveFirstWord(
  grid: BubbleData[][], word: string, hintCells: Position[],
  isValidWord: (w: string) => boolean, used: Set<string>,
): HandMove | null {
  const target = word.toLowerCase();
  const L = target.length;
  if (hintCells.length !== L || grid.length !== ROWS) return null;

  const board0: Cell[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const b = grid[r][c];
    board0.push({ letter: b.letter.toLowerCase(), color: b.color, id: b.id,
      special: !!(b.asteroid || b.satellite || b.ufo || b.rock || b.dead) });
  }
  const targetIds = hintCells.map(p => grid[p.row][p.col].id);
  if (hintCells.some((p, i) => grid[p.row][p.col].letter.toLowerCase() !== target[i])) return null;

  // Alla möjliga målsegment (rad/kolumn)
  const segments: Position[][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c + L <= COLS; c++)
    segments.push(Array.from({ length: L }, (_, i) => ({ row: r, col: c + i })));
  for (let c = 0; c < COLS; c++) for (let r = 0; r + L <= ROWS; r++)
    segments.push(Array.from({ length: L }, (_, i) => ({ row: r + i, col: c })));

  const heuristic = (pos: Position[]) => {
    let best = Infinity;
    for (const seg of segments) {
      let sum = 0;
      for (let i = 0; i < L; i++) sum += Math.abs(pos[i].row - seg[i].row) + Math.abs(pos[i].col - seg[i].col);
      if (sum < best) best = sum;
    }
    return Math.ceil(best / 2); // ett byte flyttar max 2 målbubblor ett steg
  };

  const positionsOf = (board: Cell[]) => {
    const pos: Position[] = new Array(L);
    board.forEach((cell, idx) => {
      const i = targetIds.indexOf(cell.id);
      if (i >= 0) pos[i] = { row: Math.floor(idx / COLS), col: idx % COLS };
    });
    return pos;
  };

  // Redan bildat? Då behövs ingen hand.
  const allRows = new Set(Array.from({ length: ROWS }, (_, i) => i));
  const allCols = new Set(Array.from({ length: COLS }, (_, i) => i));
  if (scanLines(board0, allRows, allCols, isValidWord, used).some(f => f.word === target)) return null;

  interface Node { board: Cell[]; g: number; f: number; h: number; first: HandMove; }
  const open: Node[] = [];
  const push = (n: Node) => { open.push(n); };
  const pop = (): Node | undefined => {
    let bi = -1;
    for (let i = 0; i < open.length; i++)
      if (bi < 0 || open[i].f < open[bi].f || (open[i].f === open[bi].f && open[i].h < open[bi].h)) bi = i;
    return bi < 0 ? undefined : open.splice(bi, 1)[0];
  };
  const keyOf = (board: Cell[]) => board.map(c => c.special ? '#' : c.letter + c.color[0]).join('');
  const visited = new Map<string, number>();

  const startPos = positionsOf(board0);
  const h0 = heuristic(startPos);
  // Startnoden expanderas direkt nedan via en dummy med first satt per drag
  push({ board: board0, g: 0, f: h0, h: h0, first: null as unknown as HandMove });
  visited.set(keyOf(board0), 0);

  let expansions = 0;
  while (open.length && expansions < 30000) {
    const node = pop()!;
    expansions++;
    if (node.g >= 14) continue;
    const pos = positionsOf(node.board);
    for (let i = 0; i < L; i++) {
      for (const [dr, dc] of DIRS) {
        const r1 = pos[i].row, c1 = pos[i].col, r2 = r1 + dr, c2 = c1 + dc;
        if (r2 < 0 || r2 >= ROWS || c2 < 0 || c2 >= COLS) continue;
        const a = r1 * COLS + c1, b = r2 * COLS + c2;
        if (node.board[b].special) continue;
        const j = targetIds.indexOf(node.board[b].id);
        if (j >= 0 && j < i) continue; // samma byte genereras en gång
        const board = node.board.slice();
        [board[a], board[b]] = [board[b], board[a]];
        const move: HandMove = { from: { row: r1, col: c1 }, to: { row: r2, col: c2 } };
        const first = node.g === 0 ? move : node.first;

        const found = scanLines(board, new Set([r1, r2]), new Set([c1, c2]), isValidWord, used);
        if (found.length) {
          const hits = found.filter(f => f.word === target);
          const clean = hits.some(hit => {
            const cells = new Set(hit.positions.map(p => `${p.row}-${p.col}`));
            return found.every(f => f.positions.every(p => cells.has(`${p.row}-${p.col}`)));
          });
          if (clean) return first; // målordet bildat, inget oavsiktligt
          continue; // oavsiktlig matchning, förkasta draget
        }
        const g = node.g + 1;
        const key = keyOf(board);
        if ((visited.get(key) ?? Infinity) <= g) continue;
        visited.set(key, g);
        const h = heuristic(positionsOf(board));
        push({ board, g, f: g + h, h, first });
      }
    }
  }
  return null;
}
