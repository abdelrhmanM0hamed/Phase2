import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { Order } from '../../models/models';
import { NavbarComponent } from '../../components/navbar/navbar.component';

@Component({
  selector: 'app-customer',
  imports: [FormsModule, DatePipe, NavbarComponent],
  template: `
    <app-navbar />
    <main class="container">
      <div class="page-header">
        <h2>My Orders</h2>
        <button (click)="showForm.set(!showForm())">{{ showForm() ? 'Close' : '+ Create New Order' }}</button>
      </div>

      @if (message()) { <p class="error">{{ message() }}</p> }

      @if (showForm()) {
        <form class="card" style="margin-bottom: 24px" (ngSubmit)="create()">
          <h3>New order</h3>
          <div class="form-grid">
            <div class="section-title">Pickup</div>
            <label>Pickup address <input name="pa" [(ngModel)]="f.pickupAddress" required /></label>
            <label>Pickup city <input name="pc" [(ngModel)]="f.pickupCity" required /></label>

            <div class="section-title">Dropoff</div>
            <label>Dropoff address <input name="da" [(ngModel)]="f.dropoffAddress" required /></label>
            <label>Dropoff city <input name="dc" [(ngModel)]="f.dropoffCity" required /></label>
            <label>Recipient name <input name="rn" [(ngModel)]="f.recipientName" required /></label>
            <label>Recipient phone <input name="rp" [(ngModel)]="f.recipientPhone" required /></label>

            <div class="section-title">Package</div>
            <label class="full">Package description <input name="pd" [(ngModel)]="f.description" required /></label>
            <label>Weight (kg)
              <input type="number" step="0.01" min="0.01" name="w" [(ngModel)]="f.weightKg" required />
            </label>
            <label>Delivery time
              <input type="datetime-local" name="dt" [(ngModel)]="f.deliveryTime" required />
            </label>
            <label class="check full"><input type="checkbox" name="fr" [(ngModel)]="f.fragile" /> Fragile package</label>
          </div>
          <button type="submit">Submit Order</button>
        </form>
      }

      <div class="card table-wrap">
        <table>
          <thead>
            <tr><th>Tracking #</th><th>Status</th><th>Pickup city</th><th>Dropoff city</th><th>Created</th><th></th></tr>
          </thead>
          <tbody>
            @for (o of orders(); track o._id) {
              <tr>
                <td class="mono">{{ o.trackingNumber }}</td>
                <td><span class="badge" [class]="'badge status-' + o.status">{{ o.status }}</span></td>
                <td>{{ o.pickup.city }}</td>
                <td>{{ o.dropoff.city }}</td>
                <td>{{ o.createdAt | date: 'medium' }}</td>
                <td>
                  <div class="actions">
                    <button class="ghost sm" (click)="viewDetails(o)">View Details</button>
                    @if (o.status === 'PENDING') {
                      <button class="red sm" (click)="cancel(o)">Cancel</button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (orders().length === 0) { <p class="empty">No orders yet. Create your first one!</p> }
      </div>

      @if (detailError()) { <p class="error" style="margin-top: 24px">{{ detailError() }}</p> }

      @if (selected(); as order) {
        <section class="card details">
          <div class="page-header">
            <div>
              <h3 style="margin:0">Order <span class="mono">{{ order.trackingNumber }}</span></h3>
              <span class="badge" [class]="'badge status-' + order.status">{{ order.status }}</span>
            </div>
            <div class="actions">
              @if (order.status === 'PENDING') {
                <button class="red sm" (click)="cancel(order)">Cancel Order</button>
              }
              <button class="ghost sm" (click)="selected.set(null)">Close</button>
            </div>
          </div>

          <div class="detail-grid">
            <div>
              <h4>Pickup Location</h4>
              <p>{{ order.pickup.address }}<br />{{ order.pickup.city }}</p>
            </div>

            <div>
              <h4>Dropoff Location</h4>
              <p>
                {{ order.dropoff.address }}<br />{{ order.dropoff.city }}<br />
                Recipient: {{ order.dropoff.recipientName }}<br />
                Phone: {{ order.dropoff.recipientPhone }}
              </p>
            </div>

            <div>
              <h4>Package Details</h4>
              <p>
                {{ order.package.description }}<br />
                Weight: {{ order.package.weightKg }} kg<br />
                Fragile: {{ order.package.fragile ? 'Yes' : 'No' }}
              </p>
            </div>

            <div>
              <h4>Courier Information</h4>
              @if (order.courier) {
                <p>{{ order.courier.name }}<br />Phone: {{ order.courier.phone }}</p>
              } @else {
                <p class="muted">No courier assigned yet</p>
              }
            </div>
          </div>

          <h4>Status History</h4>
          <ul class="timeline">
            @for (h of order.statusHistory; track $index) {
              <li>
                <span class="badge" [class]="'badge status-' + h.status">{{ h.status }}</span>
                <span class="who">{{ h.byRole }}</span>
                @if (h.note) { <span class="note">{{ h.note }}</span> }
                <span class="when">{{ h.at | date: 'medium' }}</span>
              </li>
            }
          </ul>
        </section>
      }
    </main>
  `,
  styles: `
    .details { margin-top: 24px; }
    .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 8px; }
    h4 { margin: 16px 0 8px; font-size: .75rem; text-transform: uppercase; letter-spacing: .08em; color: #3b82f6; }
    .detail-grid p { margin: 0; line-height: 1.7; }
    .muted { color: #94a3b8; }
    .timeline { list-style: none; margin: 0; padding: 0; }
    .timeline li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #334155; }
    .timeline li:last-child { border-bottom: 0; }
    .who { color: #94a3b8; font-size: .8rem; font-weight: 600; }
    .note { flex: 1; min-width: 120px; }
    .when { color: #94a3b8; font-size: .8rem; margin-left: auto; }
  `,
})
export class CustomerComponent implements OnInit {
  private orderService = inject(OrderService);

  orders = signal<Order[]>([]);
  showForm = signal(false);
  message = signal('');
  selected = signal<Order | null>(null);
  detailError = signal('');

  f =this.emptyForm();

  ngOnInit() {
    this.load();
  }

  private emptyForm() {
    return {
      pickupAddress: '', pickupCity: '', dropoffAddress: '', dropoffCity: '',
      recipientName: '', recipientPhone: '', description: '',
      weightKg: null as number | null, fragile: false, deliveryTime: '',
    };
  }

  load() {
    this.orderService.getMyOrders().subscribe({
      next: (o) => this.orders.set(o),
      error: (e) => this.message.set(e.error?.message ?? 'Could not load orders'),
    });
  }

  create() {
    this.message.set('');
    this.orderService.createOrder({
      pickup: { address: this.f.pickupAddress, city: this.f.pickupCity },
      dropoff: {
        address: this.f.dropoffAddress, city: this.f.dropoffCity,
        recipientName: this.f.recipientName, recipientPhone: this.f.recipientPhone,
      },
      package: { description: this.f.description, weightKg: Number(this.f.weightKg), fragile: this.f.fragile },
      deliveryTime: new Date(this.f.deliveryTime).toISOString(),
    }).subscribe({
      next: () => {
        this.f = this.emptyForm();
        this.showForm.set(false);
        this.load();
      },
      error: (e) => this.message.set(e.error?.message ?? 'Could not create order'),
    });
  }

  // Fetch the full order from the API and show it below the table
  viewDetails(o: Order) {
    this.detailError.set('');
    this.orderService.getOrderById(o._id).subscribe({
      next: (order) => this.selected.set(order),
      error: (e) => this.detailError.set(e.error?.message ?? 'Could not load order details'),
    });
  }

  cancel(o: Order) {
    this.orderService.cancelOrder(o._id).subscribe({
      next: () => {
        this.load();
        // If the details panel is open for this order, refresh it too
        if (this.selected()?._id === o._id) this.viewDetails(o);
      },
      error: (e) => this.message.set(e.error?.message ?? 'Could not cancel order'),
    });
  }
}
