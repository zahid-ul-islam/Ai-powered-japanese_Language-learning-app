import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../../schemas/user.schema';
import { Subscription, SubscriptionDocument } from '../../schemas/subscription.schema';
import { Progress, ProgressDocument } from '../../schemas/progress.schema';
import { ExamResult, ExamResultDocument } from '../../schemas/exam-result.schema';
import { ChatHistory, ChatHistoryDocument } from '../../schemas/chat-history.schema';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Subscription.name) private subscriptionModel: Model<SubscriptionDocument>,
    @InjectModel(Progress.name) private progressModel: Model<ProgressDocument>,
    @InjectModel(ExamResult.name) private examResultModel: Model<ExamResultDocument>,
    @InjectModel(ChatHistory.name) private chatHistoryModel: Model<ChatHistoryDocument>,
    private subscriptionsService: SubscriptionsService,
  ) {}

  // ─── Dashboard Stats ──────────────────────────────────────
  async getDashboardStats() {
    const [
      totalUsers,
      activeUsers,
      totalSubscriptions,
      subscriptionStats,
      totalLessonsCompleted,
      totalExamsTaken,
    ] = await Promise.all([
      this.userModel.countDocuments(),
      this.userModel.countDocuments({
        lastActiveAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      } as any),
      this.subscriptionModel.countDocuments({ status: 'active' } as any),
      this.subscriptionsService.getStats(),
      this.progressModel.countDocuments(),
      this.examResultModel.countDocuments(),
    ]);

    // New users this week
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newUsersThisWeek = await this.userModel.countDocuments({
      createdAt: { $gte: oneWeekAgo },
    } as any);

    return {
      users: {
        total: totalUsers,
        activeThisWeek: activeUsers,
        newThisWeek: newUsersThisWeek,
      },
      subscriptions: subscriptionStats,
      activity: {
        totalLessonsCompleted,
        totalExamsTaken,
      },
    };
  }

  // ─── User Management ──────────────────────────────────────
  async getAllUsers(filters: {
    search?: string;
    role?: string;
    level?: string;
    isActive?: string;
    page?: number;
    limit?: number;
  }) {
    const { search, role, level, isActive, page = 1, limit = 20 } = filters;
    const query: any = {};

    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) query.role = role;
    if (level) query.currentLevel = level;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const [users, total] = await Promise.all([
      this.userModel
        .find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.userModel.countDocuments(query),
    ]);

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserDetail(userId: string) {
    const user = await this.userModel.findById(userId).select('-password').exec();
    if (!user) throw new NotFoundException('User not found');

    const [subscription, progressCount, examCount, chatCount] = await Promise.all([
      this.subscriptionModel.findOne({ userId, status: 'active' } as any).exec(),
      this.progressModel.countDocuments({ userId } as any),
      this.examResultModel.countDocuments({ userId } as any),
      this.chatHistoryModel.countDocuments({ userId } as any),
    ]);

    return {
      user,
      subscription,
      stats: {
        totalLessons: progressCount,
        totalExams: examCount,
        totalChatSessions: chatCount,
      },
    };
  }

  async updateUser(userId: string, updateData: any) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateData }, { new: true })
      .select('-password')
      .exec();
    if (!user) throw new NotFoundException('User not found');
    this.logger.log(`Admin updated user: ${user.email}`);
    return user;
  }

  async toggleUserStatus(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('User not found');

    user.isActive = !user.isActive;
    await user.save();
    this.logger.log(`Admin ${user.isActive ? 'activated' : 'deactivated'} user: ${user.email}`);
    return { isActive: user.isActive, message: `User ${user.isActive ? 'activated' : 'deactivated'}` };
  }

  async resetUserPassword(userId: string, newPassword: string) {
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await this.userModel.findByIdAndUpdate(userId, { password: hashedPassword });
    this.logger.log(`Admin reset password for user: ${userId}`);
    return { message: 'Password reset successfully' };
  }

  // ─── Subscription Management ──────────────────────────────
  async manageSubscription(userId: string, plan: string, durationDays: number = 30) {
    return this.subscriptionsService.create({
      userId,
      plan: plan as any,
      durationDays,
    });
  }

  async getAllSubscriptions(filters: {
    status?: string;
    plan?: string;
    page?: number;
    limit?: number;
  }) {
    return this.subscriptionsService.findAll(filters);
  }
}
