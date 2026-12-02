import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  standalone: true,
  template: `
    <div class="page-container">
      <h2>Home</h2>
      <p>Welcome to our application!</p>
    </div>
  `,
  styles: [`
    .page-container {
      padding: 10px 0;
    }
  `]
})
export class HomeComponent {}
export { HomeComponent as Home };
