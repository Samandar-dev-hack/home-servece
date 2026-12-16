import type { CategorySlug } from '../catalog/categories';
import type { PriceKind } from '../catalog/pricing';

export const orderStatuses = [
  'NEW',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'DONE_BY_MASTER',
  'CONFIRMED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export const timeSlots = ['ASAP', 'TODAY', 'TOMORROW'] as const;

export type TimeSlot = (typeof timeSlots)[number];

export type Address = {
  id: number;
  districtId: number;
  street: string;
  apartment: string | null;
  landmark: string | null;
};

export type NewAddress = {
  districtId: number;
  street: string;
  apartment?: string;
  landmark?: string;
};

export type OrderSummary = {
  id: number;
  serviceKey: string;
  category: CategorySlug;
  status: OrderStatus;
  urgent: boolean;
  timeSlot: TimeSlot;
  priceKind: PriceKind;
  baseAmount: number;
  surcharge: number;
  total: number;
  districtId: number;
  addressText: string;
  createdAt: string;
};

export type OrderDetail = OrderSummary & {
  description: string;
  events: Array<{ status: OrderStatus; createdAt: string }>;
  photos: Array<{ id: number }>;
  master: { fullName: string; phone: string | null } | null;
  etaMinutes: number | null;
  etaSetAt: string | null;
  cancelReason: string | null;
  canCancel: boolean;
};

export type CreateOrderInput = {
  serviceKey: string;
  description: string;
  urgent: boolean;
  timeSlot: TimeSlot;
  clientKey: string;
  addressId?: number;
  address?: NewAddress & { save?: boolean };
};
