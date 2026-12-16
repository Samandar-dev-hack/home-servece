import { OrderStatus, Prisma, PriceKind, ServiceCategory, TimeSlot } from '@prisma/client';

export const CANCELLABLE: readonly OrderStatus[] = ['NEW', 'ASSIGNED', 'ACCEPTED'];
const PHONE_VISIBLE: readonly OrderStatus[] = [
  'ACCEPTED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'DONE_BY_MASTER',
  'CONFIRMED',
];

export const ORDER_DETAIL_INCLUDE = {
  events: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { status: true, createdAt: true } },
  photos: { orderBy: { id: 'asc' }, select: { id: true } },
  master: { select: { fullName: true, phone: true } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<object>;
type OrderDetailRow = Prisma.OrderGetPayload<{ include: typeof ORDER_DETAIL_INCLUDE }>;

export type OrderSummary = {
  id: number;
  serviceKey: string;
  category: ServiceCategory;
  status: OrderStatus;
  urgent: boolean;
  timeSlot: TimeSlot;
  visitStart: string | null;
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
  contactPhone: string | null;
  canCancel: boolean;
  materialsAmount: number | null;
  masterNote: string | null;
  canConfirm: boolean;
  latitude: number | null;
  longitude: number | null;
};

export function toSummary(order: OrderRow): OrderSummary {
  return {
    id: order.id,
    serviceKey: order.serviceKey,
    category: order.category,
    status: order.status,
    urgent: order.urgent,
    timeSlot: order.timeSlot,
    visitStart: order.visitStart ? order.visitStart.toISOString() : null,
    priceKind: order.priceKind,
    baseAmount: order.baseAmount,
    surcharge: order.surcharge,
    total: order.total,
    districtId: order.districtId,
    addressText: order.addressText,
    createdAt: order.createdAt.toISOString(),
  };
}

export function toDetail(order: OrderDetailRow): OrderDetail {
  const showPhone = PHONE_VISIBLE.includes(order.status);
  return {
    ...toSummary(order),
    description: order.description,
    events: order.events.map((event) => ({ status: event.status, createdAt: event.createdAt.toISOString() })),
    photos: order.photos.map((photo) => ({ id: photo.id })),
    master: order.master
      ? { fullName: order.master.fullName, phone: showPhone ? order.master.phone : null }
      : null,
    etaMinutes: order.etaMinutes,
    etaSetAt: order.etaSetAt ? order.etaSetAt.toISOString() : null,
    cancelReason: order.cancelReason,
    contactPhone: order.contactPhone,
    canCancel: CANCELLABLE.includes(order.status),
    materialsAmount: order.materialsAmount,
    masterNote: order.masterNote,
    canConfirm: order.status === 'DONE_BY_MASTER',
    latitude: order.latitude,
    longitude: order.longitude,
  };
}
