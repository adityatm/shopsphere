import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';

import { join } from 'path';

import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ============================================================
  // GLOBAL VALIDATION
  // ============================================================

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // ============================================================
  // STATIC UPLOADS
  // ============================================================

  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });

  // ============================================================
  // CORS
  // ============================================================

  app.use(cookieParser());
  const frontendUrl = process.env.FRONTEND_URL;
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });

  // ============================================================
  // SWAGGER
  // ============================================================

  const config = new DocumentBuilder()
    .setTitle('ShopSphere API')
    .setDescription(
      'ShopSphere E-Commerce API documentation. ' +
        'Use this documentation to understand and test all available APIs.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  // ============================================================
  // SERVER
  // ============================================================

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
