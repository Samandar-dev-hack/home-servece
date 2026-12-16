import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { orderError } from './order.errors';
import { PhotoMime, detectPhoto } from './photo-body';

const MAX_PHOTOS = 3;
const EXTENSIONS: Record<PhotoMime, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

function apiRoot(): string {
  let dir = __dirname;
  while (!existsSync(join(dir, 'package.json')) && dirname(dir) !== dir) dir = dirname(dir);
  return dir;
}

function orderDir(orderId: number): string {
  return join(resolve(process.env.UPLOAD_DIR ?? join(apiRoot(), 'uploads')), 'orders', String(orderId));
}

export type StoredPhoto = { mime: string; data: Buffer };

@Injectable()
export class OrderPhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async add(customerId: number, orderId: number, body: unknown): Promise<{ id: number }> {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, customerId }, select: { id: true } });
    if (!order) throw new NotFoundException();
    const mime = detectPhoto(body);
    if (!mime || !Buffer.isBuffer(body)) throw orderError('PHOTO_INVALID');
    const dir = orderDir(orderId);
    const fileName = `${randomUUID()}${EXTENSIONS[mime]}`;
    const path = join(dir, fileName);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const [locked] = await tx.$queryRaw<{ status: OrderStatus }[]>`
          SELECT "status" FROM "Order" WHERE "id" = ${orderId} FOR NO KEY UPDATE`;
        if (locked?.status !== 'NEW') throw orderError('PHOTO_LOCKED');
        if ((await tx.orderPhoto.count({ where: { orderId } })) >= MAX_PHOTOS) throw orderError('PHOTO_LIMIT');
        await mkdir(dir, { recursive: true });
        await writeFile(path, body, { flag: 'wx' });
        return tx.orderPhoto.create({ data: { orderId, fileName, mime, size: body.length }, select: { id: true } });
      });
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }
  }

  async read(customerId: number, orderId: number, photoId: number): Promise<StoredPhoto> {
    const photo = await this.prisma.orderPhoto.findFirst({ where: { id: photoId, orderId, order: { customerId } } });
    if (!photo) throw new NotFoundException();
    const data = await readFile(join(orderDir(orderId), photo.fileName)).catch(() => null);
    if (!data) throw new NotFoundException();
    return { mime: photo.mime, data };
  }
}
