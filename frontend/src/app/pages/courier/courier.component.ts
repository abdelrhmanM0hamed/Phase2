import { Component, inject, OnInit, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderService } from '../../services/order.service';
import { Order } from '../../models/models';
import { NavbarComponent } from '../../components/navbar/navbar.component';

@Component({
  selector: 'app-courier',
  imports: [NavbarComponent],
  template: `
    <app-navbar />
    <main class="container">
      <div class="page-header"><h2>My Assigned Orders</h2></div>

      @if (message()) { <p class="error">{{ message() }}</p> }

      <div class="grid">
        @for (o of orders(); track o._id) {
          <div class="card order">
            <div class="top">
              <span class="mono">{{ o.trackingNumber }}</span>
              <span class="badge" [class]="'badge status-' + o.status">{{ o.status }}</span>
            </div>
            <div class="route">{{ o.pickup.city }} <span class="arrow">&rarr;</span> {{ o.dropoff.city }}</div>
            <div class="meta">Recipient: {{ o.dropoff.recipientName }} &middot; {{ o.dropoff.recipientPhone }}</div>
            <div class="actions">
              @switch (o.status) {
                @case ('ASSIGNED') {
                  <button class="green" (click)="run(orderService.acceptOrder(o._id))">Accept</button>
                  <button class="red" (click)="run(orderService.declineOrder(o._id))">Decline</button>
                }
                @case ('ACCEPTED') {
                  <button (click)="run(orderService.updateStatus(o._id, 'PICKED_UP'))">Mark Picked Up</button>
                }
                @case ('PICKED_UP') {
                  <button (click)="run(orderService.updateStatus(o._id, 'IN_TRANSIT'))">Mark In Transit</button>
                }
                @case ('IN_TRANSIT') {
                  <button class="green" (click)="run(orderService.updateStatus(o._id, 'DELIVERED'))">Mark Delivered</button>
                }
              }
            </div>
          </div>
        }
      </div>

      @if (!loading() && orders().length === 0 && !message()) {
        <div class="card"><p class="empty">No orders are assigned to you yet.</p></div>
      }
    </main>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
    .order { display: flex; flex-direction: column; gap: 12px; transition: transform .15s, border-color .15s; }
    .order:hover { transform: translateY(-2px); border-color: #3b82f6; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .route { font-size: 1.15rem; font-weight: 600; }
    .arrow { color: #3b82f6; margin: 0 6px; }
    .meta { color: #94a3b8; font-size: .85rem; }
    .actions { margin-top: auto; padding-top: 4px; }
  `,
})
export class CourierComponent implements OnInit {
  orderService = inject(OrderService);

  orders = signal<Order[]>([]);
  message = signal('');
  loading = signal(true);

  ngOnInit() {
    this.load();
  }

  load() {
    this.orderService.getCourierOrders().subscribe({
      next: (o) => {
        this.orders.set(o);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.message.set(e.error?.message ?? 'Could not load orders. Is the order service running?');
      },
    });
  }

  // Subscribes to an action (accept / decline / status change) and reloads the list afterwards
  run(action: Observable<Order>) {
    this.message.set('');
    action.subscribe({
      next: () => this.load(),
      error: (e) => this.message.set(e.error?.message ?? 'Action failed'),
    });
  }
}
