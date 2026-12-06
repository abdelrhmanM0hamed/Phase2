import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { Courier, Order } from '../../models/models';
import { NavbarComponent } from '../../components/navbar/navbar.component';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, DatePipe, NavbarComponent],
  template: `
    <app-navbar />
    <main class="container">
      <div class="page-header"><h2>All Orders</h2></div>

      @if (message()) { <p class="error">{{ message() }}</p> }
      @if (success()) { <p class="success">{{ success() }}</p> }

      <div class="card table-wrap">
        <table>
          <thead>
            <tr><th>Tracking #</th><th>Customer</th><th>Courier</th><th>Status</th><th>Date</th><th>Actions</th></tr>
          </thead>
          <tbody>
            @for (o of orders(); track o._id) {
              <tr>
                <td class="mono">{{ o.trackingNumber }}</td>
                <td>{{ o.customer.name }}</td>
                <td>{{ o.courier?.name || '-' }}</td>
                <td><span class="badge" [class]="'badge status-' + o.status">{{ o.status }}</span></td>
                <td>{{ o.createdAt | date: 'medium' }}</td>
                <td>
                  <div class="actions">
                    @if (assigningId() === o._id) {
                      <select [(ngModel)]="selectedCourierId">
                        <option value="">Select courier...</option>
                        @for (c of couriers(); track c._id) {
                          <option [value]="c._id">{{ c.name }}</option>
                        }
                      </select>
                      <button class="sm" (click)="assign(o)" [disabled]="!selectedCourierId">Assign</button>
                      <button class="ghost sm" (click)="assigningId.set(null)">Cancel</button>
                    } @else {
                      @if (o.status === 'PENDING' || o.status === 'ASSIGNED') {
                        <button class="sm" (click)="startAssign(o)">
                          {{ o.status === 'ASSIGNED' ? 'Reassign Courier' : 'Assign Courier' }}
                        </button>
                      }
                      <button class="red sm" (click)="remove(o)">Delete</button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (orders().length === 0) { <p class="empty">No orders in the system.</p> }
      </div>
    </main>
  `,
})
export class AdminComponent implements OnInit {
  private orderService = inject(OrderService);

  orders = signal<Order[]>([]);
  couriers = signal<Courier[]>([]);
  assigningId = signal<string | null>(null);
  message = signal('');
  success = signal('');
  selectedCourierId = '';

  ngOnInit() {
    this.load();
  }

  load() {
    this.orderService.getAllOrders().subscribe({
      next: (o) => this.orders.set(o),
      error: (e) => this.message.set(e.error?.message ?? 'Could not load orders'),
    });
  }

  // Open the dropdown for one order; fetch the courier list from the auth service
  startAssign(o: Order) {
    this.selectedCourierId = '';
    this.assigningId.set(o._id);
    this.orderService.getCouriers().subscribe({
      next: (c) => this.couriers.set(c),
      error: (e) => this.message.set(e.error?.message ?? 'Could not load couriers'),
    });
  }

  assign(o: Order) {
    const c = this.couriers().find((x) => x._id === this.selectedCourierId);
    if (!c) return;
    this.message.set('');
    this.success.set('');
    const verb = o.status === 'ASSIGNED' ? 'reassigned to' : 'assigned to';
    this.orderService.assignCourier(o._id, c._id, c.name, c.phone).subscribe({
      next: () => {
        this.assigningId.set(null);
        this.success.set(`Order ${o.trackingNumber} ${verb} ${c.name}.`);
        this.load();
      },
      error: (e) => this.message.set(e.error?.message ?? 'Could not assign courier'),
    });
  }

  remove(o: Order) {
    if (!confirm(`Delete order ${o.trackingNumber}?`)) return;
    this.orderService.deleteOrder(o._id).subscribe({
      next: () => this.load(),
      error: (e) => this.message.set(e.error?.message ?? 'Could not delete order'),
    });
  }
}
