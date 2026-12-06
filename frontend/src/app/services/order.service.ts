import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Courier, CreateOrderData, Order } from '../models/models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private api = environment.orderApi;

  createOrder(data: CreateOrderData): Observable<Order> {
    return this.http.post<Order>(`${this.api}/orders`, data);
  }

  getMyOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.api}/orders/my`);
  }

  getCourierOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.api}/orders/courier`);
  }

  getAllOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.api}/orders`);
  }

  getOrderById(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.api}/orders/${id}`);
  }

  cancelOrder(id: string): Observable<Order> {
    return this.http.patch<Order>(`${this.api}/orders/${id}/cancel`, {});
  }

  assignCourier(id: string, courierId: string, courierName: string, courierPhone: string): Observable<Order> {
    return this.http.patch<Order>(`${this.api}/orders/${id}/assign`, { courierId, courierName, courierPhone });
  }

  acceptOrder(id: string): Observable<Order> {
    return this.http.patch<Order>(`${this.api}/orders/${id}/accept`, {});
  }

  declineOrder(id: string): Observable<Order> {
    return this.http.patch<Order>(`${this.api}/orders/${id}/decline`, {});
  }

  updateStatus(id: string, status: string, note?: string): Observable<Order> {
    return this.http.patch<Order>(`${this.api}/orders/${id}/status`, { status, note });
  }

  deleteOrder(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.api}/orders/${id}`);
  }

  // Lives on the auth service, not the order service
  getCouriers(): Observable<Courier[]> {
    return this.http.get<Courier[]>(`${environment.authApi}/users/couriers`);
  }
}
