import { Injectable, signal, computed } from '@angular/core';
import {
  Cell,
  CellState,
  GameConfig,
  GameState,
  Player,
  Ship,
  ShipConfig,
  DEFAULT_SHIP_CONFIGS,
  GamePhase
} from '../models/game.models';

@Injectable({ providedIn: 'root' })
export class GameService {
  private _state = signal<GameState>(this.createInitialState());

  readonly state = this._state.asReadonly();

  readonly currentPlayer = computed(() => {
    const s = this._state();
    return s.players[s.currentPlayerIndex];
  });

  readonly opponent = computed(() => {
    const s = this._state();
    return s.players[s.currentPlayerIndex === 0 ? 1 : 0];
  });

  readonly placementPlayer = computed(() => {
    const s = this._state();
    return s.players[s.placementPlayerIndex];
  });

  readonly currentPlacingShip = computed(() => {
    const s = this._state();
    const player = s.players[s.placementPlayerIndex];
    const allShips = player.ships;
    return allShips[s.currentPlacingShipIndex] ?? null;
  });

  private createInitialState(): GameState {
    return {
      config: { boardSize: 10, ships: DEFAULT_SHIP_CONFIGS[10] },
      players: [
        this.createPlayer(1, 'Игрок 1', 10, []),
        this.createPlayer(2, 'Игрок 2', 10, [])
      ],
      currentPlayerIndex: 0,
      phase: 'setup',
      winner: null,
      placementPlayerIndex: 0,
      currentPlacingShipIndex: 0,
      isHorizontal: true,
      message: 'Добро пожаловать в Морской Бой!'
    };
  }

  startGame(config: GameConfig): void {
    const ships1 = this.createShips(config.ships);
    const ships2 = this.createShips(config.ships);
    this._state.set({
      config,
      players: [
        this.createPlayer(1, 'Игрок 1', config.boardSize, ships1),
        this.createPlayer(2, 'Игрок 2', config.boardSize, ships2)
      ],
      currentPlayerIndex: 0,
      phase: 'placement',
      winner: null,
      placementPlayerIndex: 0,
      currentPlacingShipIndex: 0,
      isHorizontal: true,
      message: 'Игрок 1: расставьте свои корабли'
    });
  }

  toggleOrientation(): void {
    this._state.update(s => ({ ...s, isHorizontal: !s.isHorizontal }));
  }

  placeShip(row: number, col: number): boolean {
    const s = this._state();
    const ship = this.currentPlacingShip();
    if (!ship) return false;

    const playerIdx = s.placementPlayerIndex;
    const player = s.players[playerIdx];
    const board = this.cloneBoard(player.board);
    const cells = this.getShipCells(row, col, ship.size, s.isHorizontal);

    if (!this.canPlace(board, cells, s.config.boardSize)) return false;

    cells.forEach(c => {
      board[c.row][c.col] = { ...board[c.row][c.col], state: 'ship', shipId: ship.id };
    });

    const updatedShip: Ship = { ...ship, cells, isPlaced: true };
    const updatedShips = player.ships.map(sh => sh.id === ship.id ? updatedShip : sh);
    const updatedPlayer: Player = { ...player, board, ships: updatedShips };
    const updatedPlayers = [...s.players] as [Player, Player];
    updatedPlayers[playerIdx] = updatedPlayer;

    const nextShipIdx = s.currentPlacingShipIndex + 1;
    const allPlacedForPlayer = nextShipIdx >= updatedShips.length;

    if (allPlacedForPlayer && playerIdx === 0) {
      this._state.set({
        ...s,
        players: updatedPlayers,
        placementPlayerIndex: 1,
        currentPlacingShipIndex: 0,
        isHorizontal: true,
        message: 'Игрок 2: расставьте свои корабли'
      });
    } else if (allPlacedForPlayer && playerIdx === 1) {
      this._state.set({
        ...s,
        players: updatedPlayers,
        phase: 'battle',
        currentPlayerIndex: 0,
        message: 'Игрок 1: ваш ход! Атакуйте флот противника'
      });
    } else {
      this._state.set({
        ...s,
        players: updatedPlayers,
        currentPlacingShipIndex: nextShipIdx
      });
    }
    return true;
  }

  autoPlaceShips(): void {
    const s = this._state();
    const playerIdx = s.placementPlayerIndex;
    const player = s.players[playerIdx];
    let board = this.cloneBoard(player.board);
    const ships = player.ships.map(ship => ({ ...ship }));

    for (const ship of ships) {
      let placed = false;
      let attempts = 0;
      while (!placed && attempts < 1000) {
        attempts++;
        const horizontal = Math.random() > 0.5;
        const row = Math.floor(Math.random() * s.config.boardSize);
        const col = Math.floor(Math.random() * s.config.boardSize);
        const cells = this.getShipCells(row, col, ship.size, horizontal);
        if (this.canPlace(board, cells, s.config.boardSize)) {
          cells.forEach(c => {
            board[c.row][c.col] = { ...board[c.row][c.col], state: 'ship', shipId: ship.id };
          });
          ship.cells = cells;
          ship.isPlaced = true;
          placed = true;
        }
      }
    }

    const updatedPlayer: Player = { ...player, board, ships };
    const updatedPlayers = [...s.players] as [Player, Player];
    updatedPlayers[playerIdx] = updatedPlayer;

    if (playerIdx === 0) {
      this._state.set({
        ...s,
        players: updatedPlayers,
        placementPlayerIndex: 1,
        currentPlacingShipIndex: 0,
        isHorizontal: true,
        message: 'Игрок 2: расставьте свои корабли'
      });
    } else {
      this._state.set({
        ...s,
        players: updatedPlayers,
        phase: 'battle',
        currentPlayerIndex: 0,
        message: 'Игрок 1: ваш ход! Атакуйте флот противника'
      });
    }
  }

  shoot(row: number, col: number): void {
    const s = this._state();
    if (s.phase !== 'battle') return;

    const attackerIdx = s.currentPlayerIndex;
    const defenderIdx = attackerIdx === 0 ? 1 : 0;
    const defender = s.players[defenderIdx];
    const attacker = s.players[attackerIdx];

    const targetCell = defender.board[row][col];
    if (targetCell.state === 'hit' || targetCell.state === 'miss' || targetCell.state === 'sunk' || targetCell.state === 'blocked') return;

    const defenderBoard = this.cloneBoard(defender.board);
    const attackerShots = this.cloneBoard(attacker.shotsBoard);
    let defenderShips = defender.ships.map(s => ({ ...s }));
    let message = '';
    let nextPlayerIndex = attackerIdx;
    let phase: GamePhase = 'battle';
    let winner = null;

    if (targetCell.state === 'ship') {
      defenderBoard[row][col] = { ...targetCell, state: 'hit' };
      attackerShots[row][col] = { ...attackerShots[row][col], state: 'hit' };

      const shipId = targetCell.shipId!;
      const ship = defenderShips.find(sh => sh.id === shipId)!;
      const updatedShip = { ...ship, hits: ship.hits + 1 };
      updatedShip.isSunk = updatedShip.hits >= updatedShip.size;

      if (updatedShip.isSunk) {
        updatedShip.cells.forEach(c => {
          defenderBoard[c.row][c.col] = { ...defenderBoard[c.row][c.col], state: 'sunk' };
          attackerShots[c.row][c.col] = { ...attackerShots[c.row][c.col], state: 'sunk' };
        });
        this.markSurroundingMisses(defenderBoard, attackerShots, updatedShip.cells, s.config.boardSize);
        message = `ПОТОПЛЕН! Игрок ${attacker.id} потопил корабль! Ход продолжается`;
      } else {
        message = `ПОПАДАНИЕ! Игрок ${attacker.id} попал! Ход продолжается`;
      }

      defenderShips = defenderShips.map(sh => sh.id === shipId ? updatedShip : sh);

      const allSunk = defenderShips.every(sh => sh.isSunk);
      if (allSunk) {
        phase = 'game-over';
        winner = attacker;
        message = `ПОБЕДА! Игрок ${attacker.id} победил! Все корабли потоплены!`;
      }
    } else {
      defenderBoard[row][col] = { ...targetCell, state: 'miss' };
      attackerShots[row][col] = { ...attackerShots[row][col], state: 'miss' };
      nextPlayerIndex = defenderIdx as 0 | 1;
      const nextPlayer = s.players[nextPlayerIndex];
      message = `МИМО. Ход переходит к Игроку ${nextPlayer.id}`;
    }

    const updatedDefender: Player = { ...defender, board: defenderBoard, ships: defenderShips };
    const updatedAttacker: Player = { ...attacker, shotsBoard: attackerShots };
    const updatedPlayers = [...s.players] as [Player, Player];
    updatedPlayers[defenderIdx] = updatedDefender;
    updatedPlayers[attackerIdx] = updatedAttacker;

    this._state.set({
      ...s,
      players: updatedPlayers,
      currentPlayerIndex: nextPlayerIndex,
      phase,
      winner,
      message
    });
  }

  resetGame(): void {
    this._state.set(this.createInitialState());
  }

  getPreviewCells(row: number, col: number): { row: number; col: number; valid: boolean }[] {
    const s = this._state();
    const ship = this.currentPlacingShip();
    if (!ship) return [];
    const player = s.players[s.placementPlayerIndex];
    const cells = this.getShipCells(row, col, ship.size, s.isHorizontal);
    const valid = this.canPlace(player.board, cells, s.config.boardSize);
    return cells.map(c => ({ ...c, valid }));
  }

  private getShipCells(row: number, col: number, size: number, horizontal: boolean) {
    const cells = [];
    for (let i = 0; i < size; i++) {
      cells.push(horizontal ? { row, col: col + i } : { row: row + i, col });
    }
    return cells;
  }

  private canPlace(board: Cell[][], cells: { row: number; col: number }[], size: number): boolean {
    for (const c of cells) {
      if (c.row < 0 || c.row >= size || c.col < 0 || c.col >= size) return false;
      if (board[c.row][c.col].state === 'ship') return false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = c.row + dr;
          const nc = c.col + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            if (board[nr][nc].state === 'ship') return false;
          }
        }
      }
    }
    return true;
  }

  private markSurroundingMisses(
    defBoard: Cell[][],
    shotBoard: Cell[][],
    shipCells: { row: number; col: number }[],
    boardSize: number
  ): void {
    shipCells.forEach(c => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = c.row + dr;
          const nc = c.col + dc;
          if (nr >= 0 && nr < boardSize && nc >= 0 && nc < boardSize) {
            if (defBoard[nr][nc].state === 'empty') {
              defBoard[nr][nc] = { ...defBoard[nr][nc], state: 'blocked' };
            }
            if (shotBoard[nr][nc].state === 'empty') {
              shotBoard[nr][nc] = { ...shotBoard[nr][nc], state: 'blocked' };
            }
          }
        }
      }
    });
  }

  private createBoard(size: number): Cell[][] {
    return Array.from({ length: size }, (_, row) =>
      Array.from({ length: size }, (_, col) => ({ row, col, state: 'empty' as CellState }))
    );
  }

  private cloneBoard(board: Cell[][]): Cell[][] {
    return board.map(row => row.map(cell => ({ ...cell })));
  }

  private createShips(configs: ShipConfig[]): Ship[] {
    const ships: Ship[] = [];
    let id = 1;
    for (const cfg of configs) {
      for (let i = 0; i < cfg.count; i++) {
        ships.push({ id: id++, size: cfg.size, cells: [], hits: 0, isSunk: false, isPlaced: false });
      }
    }
    return ships;
  }

  private createPlayer(id: 1 | 2, name: string, boardSize: number, ships: Ship[]): Player {
    return {
      id,
      name,
      board: this.createBoard(boardSize),
      ships,
      shotsBoard: this.createBoard(boardSize)
    };
  }
}
