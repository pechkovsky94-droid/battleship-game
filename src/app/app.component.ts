import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from './services/game.service';
import { SetupComponent } from './components/setup/setup.component';
import { GameComponent } from './components/game/game.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, SetupComponent, GameComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  readonly phase = computed(() => this.gameService.state().phase);
  readonly isSetup = computed(() => this.phase() === 'setup');

  constructor(private gameService: GameService) {}
}
