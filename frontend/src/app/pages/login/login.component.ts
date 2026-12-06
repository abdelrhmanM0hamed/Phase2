import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-wrap">
      <div class="card auth-card">
        <h1>PackageTracker</h1>
        <p class="sub">Sign in to your account</p>
        <form (ngSubmit)="submit()">
          <label>Email
            <input type="email" name="email" [(ngModel)]="email" placeholder="you@example.com" required />
          </label>
          <label>Password
            <input type="password" name="password" [(ngModel)]="password" placeholder="Your password" required />
          </label>
          @if (error()) { <p class="error">{{ error() }}</p> }
          <button type="submit" class="block" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Login' }}
          </button>
        </form>
        <p class="switch">Don't have an account? <a routerLink="/register">Register</a></p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = signal('');
  loading = signal(false);

  submit() {
    this.error.set('');
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message ?? 'Login failed. Is the server running?');
      },
    });
  }
}
