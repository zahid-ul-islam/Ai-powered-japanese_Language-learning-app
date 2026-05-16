import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../schemas/user.schema';
import { Subscription, SubscriptionDocument } from '../../schemas/subscription.schema';
import { UpdateUserDto } from './dto/update-user.dto';
import { SubscriptionStatus } from '../../common/enums';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Subscription.name) private subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async findById(userId: string) {
    const user = await this.userModel.findById(userId).select('-password').exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(userId: string, updateDto: UpdateUserDto) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateDto }, { new: true })
      .select('-password')
      .exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    this.logger.log(`User profile updated: ${user.email}`);
    return user;
  }

  async getProfile(userId: string) {
    const user = await this.findById(userId);
    const subscription = await this.subscriptionModel
      .findOne({ userId, status: SubscriptionStatus.ACTIVE } as any)
      .sort({ createdAt: -1 })
      .exec();

    return {
      user,
      subscription,
    };
  }

  async getDashboardStats(userId: string) {
    const user = await this.findById(userId);
    const subscription = await this.subscriptionModel
      .findOne({ userId, status: SubscriptionStatus.ACTIVE } as any)
      .sort({ createdAt: -1 })
      .exec();

    return {
      xp: user.xp,
      streakDays: user.streakDays,
      currentLevel: user.currentLevel,
      targetLevel: user.targetLevel,
      skillScores: user.skillScores,
      plan: subscription?.plan || 'free',
      dailyAiUsageCount: user.dailyAiUsageCount,
    };
  }

  async addXp(userId: string, xp: number) {
    const user = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $inc: { xp } },
        { new: true },
      )
      .select('-password')
      .exec();
    return user;
  }

  async updateStreak(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) return;

    const now = new Date();
    const lastActive = user.lastActiveAt;

    if (lastActive) {
      const diffHours = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60);
      if (diffHours >= 24 && diffHours < 48) {
        // Continue streak
        user.streakDays += 1;
      } else if (diffHours >= 48) {
        // Reset streak
        user.streakDays = 1;
      }
      // If less than 24 hours, don't change streak
    } else {
      user.streakDays = 1;
    }

    user.lastActiveAt = now;
    await user.save();
    return user.streakDays;
  }

  async updateSkillScore(userId: string, skill: string, score: number) {
    const updateKey = `skillScores.${skill}`;
    await this.userModel.findByIdAndUpdate(userId, {
      $set: { [updateKey]: score },
    });
  }

  async incrementDailyAiUsage(userId: string): Promise<{ allowed: boolean; count: number }> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('User not found');

    const now = new Date();
    const resetAt = user.dailyAiUsageResetAt;

    // Reset counter if it's a new day
    if (!resetAt || now.toDateString() !== resetAt.toDateString()) {
      user.dailyAiUsageCount = 0;
      user.dailyAiUsageResetAt = now;
    }

    // Get subscription to determine limit
    const subscription = await this.subscriptionModel
      .findOne({ userId, status: SubscriptionStatus.ACTIVE } as any)
      .exec();

    const plan = subscription?.plan || 'free';
    const limits: Record<string, number> = {
      free: 10,
      pro: 100,
      premium: 999999,
    };

    const limit = limits[plan] || 10;

    if (user.dailyAiUsageCount >= limit) {
      return { allowed: false, count: user.dailyAiUsageCount };
    }

    user.dailyAiUsageCount += 1;
    await user.save();

    return { allowed: true, count: user.dailyAiUsageCount };
  }
}

