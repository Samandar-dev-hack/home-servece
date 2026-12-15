import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { bodyParseErrorHandler } from './body-parse-error';
import { ErrorFilter } from './error.filter';
import { createSmsSender } from './sms/create-sms-sender';
import { SmsSender } from './sms/sms-sender';

const MIN_JWT_SECRET_LENGTH = 32;

function assertJwtSecret(): void {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET yo'q yoki ${MIN_JWT_SECRET_LENGTH} belgidan qisqa: ilova ishga tushmaydi`);
  }
}

export type AppOptions = { smsSender?: SmsSender };

export async function createApp(options: AppOptions = {}): Promise<INestApplication> {
  assertJwtSecret();
  const smsSender = options.smsSender ?? createSmsSender(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule.create({ smsSender }), {
    logger: ['error', 'warn'],
    bodyParser: false,
  });
  app.setGlobalPrefix('api');
  app.useBodyParser('json');
  app.use(bodyParseErrorHandler);
  app.use(cookieParser());
  app.useGlobalFilters(new ErrorFilter());
  return app;
}
