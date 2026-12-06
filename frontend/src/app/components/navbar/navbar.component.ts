import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';

// Top bar shown on every protected page (not on login / register).
@Component({
  selector: 'app-navbar',
  template: `
    <nav class="navbar">
      <span class="brand">PackageTracker</span>
      @if (auth.getUser(); as user) {
        <span class="right">
          <span class="name">{{ user.name }}</span>
          <span class="role" [class]="'role role-' + user.role">{{ user.role }}</span>
          <button class="logout" (click)="auth.logout()">Logout</button>
        </span>
      }
    </nav>
  `,
  styles: `
    .navbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 14px 28px; background: #1e293b; border-bottom: 1px solid #334155;
      position: sticky; top: 0; z-index: 10;
    }
    .brand { font-weight: 700; font-size: 1.15rem; color: #f1f5f9; letter-spacing: .01em; }
    .right { display: flex; align-items: center; gap: 14px; }
    .name { color: #f1f5f9; font-weight: 500; }
    .role { padding: 3px 12px; border-radius: 999px; font-size: .72rem; font-weight: 700; color: #fff; letter-spacing: .05em; }
    .role-USER { background: #3b82f6; }
    .role-COURIER { background: #f97316; }
    .role-ADMIN { background: #ef4444; }
    .logout { background: transparent; border: 1px solid #475569; color: #f1f5f9; padding: 6px 14px; }
    .logout:hover:not(:disabled) { background: #334155; }
  `,
})
export class NavbarComponent {
  auth = inject(AuthService);
}
