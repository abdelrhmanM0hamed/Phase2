// Shared TypeScript types that describe the data coming from the backend.

export type Role = 'USER' | 'COURIER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
}

export interface Courier {
  _id: string;
  name: string;
  phone: string;
}

export interface Order {
  _id: string;
  trackingNumber: string;
  status: OrderStatus;
  customer: { id: string; name?: string };
  courier: { id: string; name?: string; phone?: string } | null;
  pickup: { address: string; city: string };
  dropoff: { address: string; city: string; recipientName: string; recipientPhone: string };
  package: { description: string; weightKg: number; fragile: boolean };
  deliveryTime: string;
  createdAt: string;
  statusHistory: StatusHistoryEntry[];
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  byId: string;
  byRole: Role;
  note?: string;
  at: string;
}

// The body sent to POST /orders
export interface CreateOrderData {
  pickup: { address: string; city: string };
  dropoff: { address: string; city: string; recipientName: string; recipientPhone: string };
  package: { description: string; weightKg: number; fragile: boolean };
  deliveryTime: string;
}
