import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { BoardComponent } from '../board/board.component';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule, BoardComponent],
  templateUrl: './game.component.html',
  styleUrls: ['./game.component.scss']
})
export class GameComponent {
  readonly state = this.gameService.state;
  readonly currentPlayer = this.gameService.currentPlayer;
  readonly opponent = this.gameService.opponent;
  readonly placementPlayer = this.gameService.placementPlayer;
  readonly currentPlacingShip = this.gameService.currentPlacingShip;

  previewCells = signal<{ row: number; col: number; valid: boolean }[]>([]);

  readonly isPlacementPhase = computed(() => this.state().phase === 'placement');
  readonly isBattlePhase = computed(() => this.state().phase === 'battle');
  readonly isGameOver = computed(() => this.state().phase === 'game-over');

  readonly currentPlacingShipInfo = computed(() => {
    const ship = this.currentPlacingShip();
    if (!ship) return null;
    const s = this.state();
    const allShips = s.players[s.placementPlayerIndex].ships;
    const remaining = allShips.filter(sh => !sh.isPlaced).length;
    return { ship, remaining, total: allShips.length };
  });

  readonly placedShipsCount = computed(() => {
    const s = this.state();
    return s.players[s.placementPlayerIndex].ships.filter(sh => sh.isPlaced).length;
  });

  readonly remainingShips = computed(() => {
    const s = this.state();
    return s.players[s.placementPlayerIndex].ships.filter(sh => !sh.isPlaced);
  });

  constructor(private gameService: GameService) {}

  onPlacementCellClick(event: { row: number; col: number }): void {
    if (!this.isPlacementPhase()) return;
    const result = this.gameService.placeShip(event.row, event.col);
    if (result) {
      this.previewCells.set([]);
    }
  }

  onPlacementHover(event: { row: number; col: number }): void {
    if (!this.isPlacementPhase()) return;
    const cells = this.gameService.getPreviewCells(event.row, event.col);
    this.previewCells.set(cells);
  }

  onPlacementLeave(): void {
    this.previewCells.set([]);
  }

  toggleOrientation(): void {
    this.gameService.toggleOrientation();
    this.previewCells.set([]);
  }

  autoPlace(): void {
    this.previewCells.set([]);
    this.gameService.autoPlaceShips();
  }

  onShoot(event: { row: number; col: number }): void {
    if (!this.isBattlePhase()) return;
    this.gameService.shoot(event.row, event.col);
  }

  resetGame(): void {
    this.gameService.resetGame();
    this.previewCells.set([]);
  }

  getOrientationLabel(): string {
    return this.state().isHorizontal ? '→ Горизонталь' : '↓ Вертикаль';
  }
}
