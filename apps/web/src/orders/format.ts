import { isDistrictSlug, type District } from '../catalog/hooks';
import type { Dictionary } from '../i18n';
import type { Address } from './types';

function two(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function formatPhone(phone: string): string {
  const match = /^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return match ? `+998 ${match[1]} ${match[2]} ${match[3]} ${match[4]}` : phone;
}

export function districtName(id: number, districts: District[] | undefined, t: Dictionary): string {
  const slug = districts?.find((district) => district.id === id)?.slug;
  if (!slug) {
    return '';
  }
  return isDistrictSlug(slug) ? t.districts[slug] : slug;
}

export function addressLine(address: Address, districts: District[] | undefined, t: Dictionary): string {
  return [
    districtName(address.districtId, districts, t),
    address.street,
    address.house,
    address.apartment ? t.order.apartmentShort(address.apartment) : '',
    address.landmark ?? '',
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}

export function mapLink(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`;
}

export function initialsOf(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}
