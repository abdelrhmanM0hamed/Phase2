import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// The navbar is NOT here: each protected page includes <app-navbar /> itself,
// so login and register stay clean.
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  template: `<router-outlet />`,
})
export class App {}
