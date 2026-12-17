import { isServiceKey } from '../catalog/hooks';
import type { Dictionary } from '../i18n';

export function serviceTitle(key: string, t: Dictionary): string {
  return isServiceKey(key) ? t.categories.services[key] : key;
}

export function waitingText(minutes: number, t: Dictionary): string {
  if (minutes < 60) {
    return t.admin.orders.waitingFor(String(minutes));
  }
  if (minutes < 24 * 60) {
    return t.admin.orders.waitingHours(String(Math.floor(minutes / 60)));
  }
  return t.admin.orders.waitingDays(String(Math.floor(minutes / (24 * 60))));
}
