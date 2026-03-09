export type CellState = 'empty' | 'ship' | 'hit' | 'miss' | 'sunk' | 'blocked';

export type GamePhase = 'setup' | 'placement' | 'battle' | 'game-over';

export interface Cell {
  row: number;
  col: number;
  state: CellState;
  shipId?: number;
}

export interface Ship {
  id: number;
  size: number;
  cells: { row: number; col: number }[];
  hits: number;
  isSunk: boolean;
  isPlaced: boolean;
}

export interface Player {
  id: 1 | 2;
  name: string;
  board: Cell[][];
  ships: Ship[];
  shotsBoard: Cell[][];
}

export interface GameConfig {
  boardSize: number;
  ships: ShipConfig[];
}

export interface ShipConfig {
  size: number;
  count: number;
  name: string;
}

export interface GameState {
  config: GameConfig;
  players: [Player, Player];
  currentPlayerIndex: 0 | 1;
  phase: GamePhase;
  winner: Player | null;
  placementPlayerIndex: 0 | 1;
  currentPlacingShipIndex: number;
  isHorizontal: boolean;
  message: string;
}

export const DEFAULT_SHIP_CONFIGS: Record<number, ShipConfig[]> = {
  8: [
    { size: 3, count: 2, name: 'Крейсер' },
    { size: 2, count: 3, name: 'Эсминец' },
    { size: 1, count: 4, name: 'Катер' }
  ],
  10: [
    { size: 4, count: 1, name: 'Линкор' },
    { size: 3, count: 2, name: 'Крейсер' },
    { size: 2, count: 3, name: 'Эсминец' },
    { size: 1, count: 4, name: 'Катер' }
  ],
  12: [
    { size: 5, count: 1, name: 'Авианосец' },
    { size: 4, count: 2, name: 'Линкор' },
    { size: 3, count: 2, name: 'Крейсер' },
    { size: 2, count: 3, name: 'Эсминец' },
    { size: 1, count: 4, name: 'Катер' }
  ]
};
