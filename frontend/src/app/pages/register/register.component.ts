import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-wrap">
      <div class="card auth-card">
        <h1>Create account</h1>
        <p class="sub">Join PackageTracker</p>
        <form (ngSubmit)="submit()">
          <label>Full name
            <input name="name" [(ngModel)]="name" placeholder="Jane Doe" required />
          </label>
          <label>Email
            <input type="email" name="email" [(ngModel)]="email" placeholder="you@example.com" required />
          </label>
          <label>Phone
            <input name="phone" [(ngModel)]="phone" placeholder="01000000000" required />
          </label>
          <label>Password
            <input type="password" name="password" [(ngModel)]="password" placeholder="Choose a password" required />
          </label>
          @if (error()) { <p class="error">{{ error() }}</p> }
          <button type="submit" class="block" [disabled]="loading()">
            {{ loading() ? 'Creating...' : 'Register' }}
          </button>
        </form>
        <p class="switch">Already have an account? <a routerLink="/login">Login</a></p>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  name = '';
  email = '';
  phone = '';
  password = '';
  error = signal('');
  loading = signal(false);

  submit() {
    this.error.set('');
    this.loading.set(true);
    this.auth.register(this.name, this.email, this.phone, this.password).subscribe({
      next: () => this.router.navigate(['/login']),
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message ?? 'Registration failed. Is the server running?');
      },
    });
  }
}
