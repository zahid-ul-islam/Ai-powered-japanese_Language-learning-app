import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Global Prefix
  app.setGlobalPrefix('api');

  // Security
  app.use(helmet());

  // CORS for React Native + Web
  app.enableCors({
    origin: '*', // Restrict in production
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Global Validation Pipe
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

  // Global Response Transform
  app.useGlobalInterceptors(new TransformInterceptor());

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('SenseiAI API')
    .setDescription(
      'AI-Powered Japanese Language Learning Platform API — ' +
      'JLPT Preparation (N5-N1), Translation (EN/BN/JA), ' +
      'AI Tutor, Exam Generation & Marking, Progress Tracking',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('Auth', 'User registration and authentication')
    .addTag('Users', 'User profile and dashboard')
    .addTag('AI', 'AI tutor, translation, grammar, speaking, reading')
    .addTag('Lessons', 'Lesson management and content')
    .addTag('Exams', 'AI-generated exams and grading')
    .addTag('Progress', 'Learning progress and analytics')
    .addTag('Subscriptions', 'User subscription management')
    .addTag('Admin', 'Admin dashboard and management')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Start Server
  const port = process.env.PORT || 3001;
  await app.listen(port);

  logger.log(`🚀 SenseiAI Backend running on: http://localhost:${port}`);
  logger.log(`📚 Swagger API Docs: http://localhost:${port}/api/docs`);
  logger.log(`🤖 AI Model: DeepSeek v4 Flash via OpenRouter`);
}

bootstrap();
