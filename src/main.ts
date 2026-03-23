import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import compression from 'compression';
import * as path from 'node:path';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { AppConfig } from './config/config.types.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const appConfig = configService.get<AppConfig>('app')!;

  app.use(helmet());
  app.use(compression());

  app.enableCors({
    origin: appConfig.frontendUrl,
    credentials: true,
  });

  app.setGlobalPrefix(appConfig.apiPrefix);

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(
    new AllExceptionsFilter(),
    new PrismaExceptionFilter(),
  );

  app.useGlobalInterceptors(
    new TimeoutInterceptor(),
    new ResponseTransformInterceptor(),
  );

  if (appConfig.env !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(appConfig.name)
      .setDescription('API Documentation')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const storagePath = path.resolve(
    configService.get<string>('storage.localPath', './uploads'),
  );
  app.useStaticAssets(storagePath, { prefix: '/uploads' });

  app.enableShutdownHooks();

  await app.listen(appConfig.port);

  const logger = app.get(Logger);
  logger.log(
    `Application "${appConfig.name}" running on port ${appConfig.port} [${appConfig.env}]`,
    'Bootstrap',
  );
  if (appConfig.env !== 'production') {
    logger.log(
      `Swagger docs: http://localhost:${appConfig.port}/docs`,
      'Bootstrap',
    );
  }
}

bootstrap();
