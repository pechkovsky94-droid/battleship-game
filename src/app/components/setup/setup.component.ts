import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameService } from '../../services/game.service';
import { GameConfig, ShipConfig, DEFAULT_SHIP_CONFIGS } from '../../models/game.models';

@Component({
  selector: 'app-setup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './setup.component.html',
  styleUrls: ['./setup.component.scss']
})
export class SetupComponent {
  boardSizes = [8, 10, 12];
  selectedSize = signal(10);

  shipConfigs = computed<ShipConfig[]>(() => {
    return JSON.parse(JSON.stringify(DEFAULT_SHIP_CONFIGS[this.selectedSize()]));
  });

  editableConfigs = signal<ShipConfig[]>(JSON.parse(JSON.stringify(DEFAULT_SHIP_CONFIGS[10])));

  readonly SHIP_NAMES: Record<number, string> = {
    1: 'Катер',
    2: 'Эсминец',
    3: 'Крейсер',
    4: 'Линкор',
    5: 'Авианосец'
  };

  constructor(private gameService: GameService) {}

  selectSize(size: number): void {
    this.selectedSize.set(size);
    this.editableConfigs.set(JSON.parse(JSON.stringify(DEFAULT_SHIP_CONFIGS[size])));
  }

  getMaxCount(size: number): number {
    const maxCells = Math.floor(this.selectedSize() * this.selectedSize() * 0.2);
    return Math.min(5, Math.floor(maxCells / size));
  }

  updateCount(index: number, delta: number): void {
    const configs = [...this.editableConfigs()];
    const cfg = { ...configs[index] };
    cfg.count = Math.max(0, Math.min(this.getMaxCount(cfg.size), cfg.count + delta));
    configs[index] = cfg;
    this.editableConfigs.set(configs);
  }

  totalShipCells(): number {
    return this.editableConfigs().reduce((sum, c) => sum + c.size * c.count, 0);
  }

  maxAllowedCells(): number {
    return Math.floor(this.selectedSize() * this.selectedSize() * 0.25);
  }

  isValid(): boolean {
    const hasShips = this.editableConfigs().some(c => c.count > 0);
    return hasShips && this.totalShipCells() <= this.maxAllowedCells();
  }

  startGame(): void {
    if (!this.isValid()) return;
    const config: GameConfig = {
      boardSize: this.selectedSize(),
      ships: this.editableConfigs().filter(c => c.count > 0)
    };
    this.gameService.startGame(config);
  }

  getShipVisual(size: number): string[] {
    return Array(size).fill('■');
  }
}
