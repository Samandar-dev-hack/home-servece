import { isDistrictSlug, type District } from '../catalog/hooks';
import type { Dictionary } from '../i18n';
import type { Address } from './types';

function format(iso: string, language: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(language, { hourCycle: 'h23', ...options }).format(date);
}

export function formatDate(iso: string, language: string): string {
  return format(iso, language, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatTime(iso: string, language: string): string {
  return format(iso, language, { hour: '2-digit', minute: '2-digit' });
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
  return `https://yandex.uz/maps/?pt=${longitude},${latitude}&z=18&l=map`;
}

export function initialsOf(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}
