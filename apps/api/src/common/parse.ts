import { NotFoundException } from '@nestjs/common';
import { httpError } from './http-errors';

const MAX_DB_INT = 2_147_483_647;

export function isDbId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_DB_INT;
}

export function parseId(raw: string): number {
  const value = /^[1-9][0-9]{0,9}$/.test(raw) ? Number(raw) : Number.NaN;
  if (!isDbId(value)) throw new NotFoundException();
  return value;
}

export function isText(value: unknown): value is string {
  return typeof value === 'string' && !value.includes('\u0000');
}

export function asRecord(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

export function isPresent(value: unknown): boolean {
  return value !== undefined && value !== null;
}

export function isCoordinate(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;
}

export const LATITUDE_MAX = 90;
export const LONGITUDE_MAX = 180;
const QUERY_COORDINATE = /^-?\d{1,3}(\.\d{1,20})?$/;

export function parseQueryCoordinate(value: unknown, limit: number): number {
  const parsed = typeof value === 'string' && QUERY_COORDINATE.test(value) ? Number(value) : Number.NaN;
  if (!isCoordinate(parsed, limit)) throw httpError('BAD_REQUEST');
  return parsed;
}
