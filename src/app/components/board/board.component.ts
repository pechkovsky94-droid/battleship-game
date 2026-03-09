import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Cell, Ship } from '../../models/game.models';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './board.component.html',
  styleUrls: ['./board.component.scss']
})
export class BoardComponent {
  @Input() board: Cell[][] = [];
  @Input() ships: Ship[] = [];
  @Input() isEnemyBoard = false;
  @Input() isInteractive = false;
  @Input() previewCells: { row: number; col: number; valid: boolean }[] = [];
  @Input() label = '';
  @Input() hoverEnabled = true;

  @Output() cellClick = new EventEmitter<{ row: number; col: number }>();
  @Output() cellHover = new EventEmitter<{ row: number; col: number }>();
  @Output() cellLeave = new EventEmitter<void>();

  hoveredRow = signal(-1);
  hoveredCol = signal(-1);

  get boardSize(): number {
    return this.board.length;
  }

  get colLabels(): string[] {
    return Array.from({ length: this.boardSize }, (_, i) =>
      String.fromCharCode(65 + i)
    );
  }

  get rowLabels(): number[] {
    return Array.from({ length: this.boardSize }, (_, i) => i + 1);
  }

  getCellClass(row: number, col: number): string {
    const cell = this.board[row]?.[col];
    if (!cell) return '';
    const classes: string[] = ['cell'];
    const state = cell.state;

    if (this.isEnemyBoard) {
      if (state === 'hit') classes.push('hit');
      else if (state === 'miss') classes.push('miss');
      else if (state === 'sunk') classes.push('sunk');
      else if (state === 'blocked') classes.push('blocked');
      else if (state === 'empty') {
        classes.push('enemy-empty');
        if (this.isInteractive) classes.push('clickable');
      }
    } else {
      if (state === 'ship') classes.push('ship');
      else if (state === 'hit') classes.push('hit');
      else if (state === 'miss') classes.push('miss');
      else if (state === 'sunk') classes.push('sunk');
      else if (state === 'blocked') classes.push('blocked');
      else classes.push('empty');
    }

    const preview = this.previewCells.find(p => p.row === row && p.col === col);
    if (preview) {
      classes.push(preview.valid ? 'preview-valid' : 'preview-invalid');
    }

    return classes.join(' ');
  }

  getCellSymbol(row: number, col: number): string {
    const cell = this.board[row]?.[col];
    if (!cell) return '·';
    const state = cell.state;

    if (this.isEnemyBoard) {
      if (state === 'hit') return '✕';
      if (state === 'miss') return '•';
      if (state === 'sunk') return '█';
      if (state === 'blocked') return '•';
      return '~';
    } else {
      if (state === 'ship') return '■';
      if (state === 'hit') return '✕';
      if (state === 'miss') return '·';
      if (state === 'sunk') return '█';
      if (state === 'blocked') return '○';
      return '~';
    }
  }

  onCellClick(row: number, col: number): void {
    if (this.isInteractive) {
      this.cellClick.emit({ row, col });
    }
  }

  onCellHover(row: number, col: number): void {
    this.hoveredRow.set(row);
    this.hoveredCol.set(col);
    if (this.hoverEnabled) {
      this.cellHover.emit({ row, col });
    }
  }

  onCellLeave(): void {
    this.hoveredRow.set(-1);
    this.hoveredCol.set(-1);
    this.cellLeave.emit();
  }

  getShipCount(): number {
    return this.ships.length;
  }

  getSunkCount(): number {
    return this.ships.filter(s => s.isSunk).length;
  }
}
