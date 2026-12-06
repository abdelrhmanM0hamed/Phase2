import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NavbarComponent } from '../../components/navbar/navbar.component';

// Briefly shown while each role is sent to its own page.
@Component({
  selector: 'app-dashboard',
  imports: [NavbarComponent],
  template: `
    <app-navbar />
    <main class="container"><p class="empty">Redirecting...</p></main>
  `,
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  ngOnInit() {
    const target: Record<string, string> = { USER: '/customer', COURIER: '/courier', ADMIN: '/admin' };
    const role = this.auth.getRole();
    this.router.navigate([(role && target[role]) || '/login']);
  }
}
