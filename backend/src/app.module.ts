import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';

// Feature Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AiModule } from './modules/ai/ai.module';
import { LessonsModule } from './modules/lessons/lessons.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { ProgressModule } from './modules/progress/progress.module';
import { ExamsModule } from './modules/exams/exams.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    // Global Config
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // MongoDB Connection
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 60,  // 60 requests per minute
      },
    ]),

    // Feature Modules
    AuthModule,
    UsersModule,
    AiModule,
    LessonsModule,
    SubscriptionsModule,
    ProgressModule,
    ExamsModule,
    AdminModule,
  ],
})
export class AppModule {}
