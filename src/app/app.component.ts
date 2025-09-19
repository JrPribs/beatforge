import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SectionNavComponent } from './shared/components/section-nav.component';
import { TransportBarContainer } from './shared/containers/transport-bar.container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SectionNavComponent, TransportBarContainer],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('beatforge');
}
