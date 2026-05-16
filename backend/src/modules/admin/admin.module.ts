import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { User, UserSchema } from '../../schemas/user.schema';
import { Subscription, SubscriptionSchema } from '../../schemas/subscription.schema';
import { Progress, ProgressSchema } from '../../schemas/progress.schema';
import { ExamResult, ExamResultSchema } from '../../schemas/exam-result.schema';
import { ChatHistory, ChatHistorySchema } from '../../schemas/chat-history.schema';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Progress.name, schema: ProgressSchema },
      { name: ExamResult.name, schema: ExamResultSchema },
      { name: ChatHistory.name, schema: ChatHistorySchema },
    ]),
    SubscriptionsModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
