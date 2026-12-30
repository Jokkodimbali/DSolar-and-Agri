import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';
import { frenchValidationException } from './shared/filters/french-messages';
import { LoggingInterceptor } from './shared/interceptors/logging.interceptor';

const rootHealthPayload = () => ({
  status: 'ok',
  service: 'd-solar-and-agri-api',
  timestamp: new Date().toISOString(),
});

function allowedOrigins(): string[] {
  const configured = (process.env.CORS_ORIGINS ?? '').split(',');
  const defaults = ['https://www.d-solarandagri.com', 'https://d-solarandagri.com', process.env.FRONTEND_URL ?? ''];
  const local = process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://localhost:4173'];
  return [...configured, ...defaults, ...local].map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const expressApp = app as unknown as NestExpressApplication;
  expressApp.useBodyParser('json', { limit: '2mb' });
  expressApp.useBodyParser('urlencoded', { extended: true, limit: '2mb' });
  const prismaService = app.get(PrismaService);
  await prismaService.enableShutdownHooks(app);

  // Adresse réelle du client derrière le proxy de l'hébergeur.
  expressApp.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 1));
  expressApp.disable('x-powered-by');
  app.use((_request: Request, response: Response, next: () => void) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    next();
  });

  app.enableCors({ origin: allowedOrigins(), credentials: true });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: frenchValidationException,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/', (_request: Request, response: Response) => {
    response.status(200).json(rootHealthPayload());
  });
  httpAdapter.head('/', (_request: Request, response: Response) => {
    response.status(200).end();
  });

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
