import { Injectable, NotFoundException, Logger, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Subscription, SubscriptionDocument } from '../../schemas/subscription.schema';
import { CreateSubscriptionDto, UpdateSubscriptionDto } from './dto/subscription.dto';
import { SubscriptionStatus } from '../../common/enums';

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    @InjectModel(Subscription.name) private subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async create(createDto: CreateSubscriptionDto) {
    const { userId, plan, price, currency, paymentMethod, transactionId, durationDays = 30 } = createDto;

    // Deactivate any current active subscription
    await this.subscriptionModel.updateMany(
      { userId: new Types.ObjectId(userId), status: SubscriptionStatus.ACTIVE } as any,
      { status: SubscriptionStatus.EXPIRED },
    );

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const subscription = await this.subscriptionModel.create({
      userId: new Types.ObjectId(userId),
      plan,
      status: SubscriptionStatus.ACTIVE,
      startDate,
      endDate,
      price: price || 0,
      currency: currency || 'BDT',
      paymentMethod,
      transactionId,
    });

    this.logger.log(`Subscription created: ${plan} for user ${userId}`);
    return subscription;
  }

  async getActiveSubscription(userId: string) {
    const subscription = await this.subscriptionModel
      .findOne({
        userId: new Types.ObjectId(userId),
        status: SubscriptionStatus.ACTIVE,
      } as any)
      .sort({ createdAt: -1 })
      .exec();

    // Check if expired
    if (subscription && subscription.endDate && new Date() > subscription.endDate) {
      subscription.status = SubscriptionStatus.EXPIRED;
      await subscription.save();
      return null;
    }

    return subscription;
  }

  async getUserSubscriptions(userId: string) {
    return this.subscriptionModel
      .find({ userId: new Types.ObjectId(userId) } as any)
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(id: string, updateDto: UpdateSubscriptionDto) {
    const subscription = await this.subscriptionModel
      .findByIdAndUpdate(id, { $set: updateDto }, { new: true })
      .exec();
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }
    this.logger.log(`Subscription updated: ${id}`);
    return subscription;
  }

  async cancel(userId: string) {
    const subscription = await this.subscriptionModel.findOne({
      userId: new Types.ObjectId(userId),
      status: SubscriptionStatus.ACTIVE,
    } as any).exec();

    if (!subscription) {
      throw new BadRequestException('No active subscription to cancel');
    }

    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.autoRenew = false;
    await subscription.save();

    this.logger.log(`Subscription cancelled for user ${userId}`);
    return subscription;
  }

  // Admin: Get all subscriptions with pagination
  async findAll(filters: { status?: string; plan?: string; page?: number; limit?: number }) {
    const { status, plan, page = 1, limit = 20 } = filters;
    const query: any = {};

    if (status) query.status = status;
    if (plan) query.plan = plan;

    const [subscriptions, total] = await Promise.all([
      this.subscriptionModel
        .find(query)
        .populate('userId', 'fullName email currentLevel')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.subscriptionModel.countDocuments(query),
    ]);

    return {
      subscriptions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get subscription stats for admin dashboard
  async getStats() {
    const [total, active, pro, premium] = await Promise.all([
      this.subscriptionModel.countDocuments(),
      this.subscriptionModel.countDocuments({ status: SubscriptionStatus.ACTIVE } as any),
      this.subscriptionModel.countDocuments({ plan: 'pro', status: SubscriptionStatus.ACTIVE } as any),
      this.subscriptionModel.countDocuments({ plan: 'premium', status: SubscriptionStatus.ACTIVE } as any),
    ]);

    return { total, active, pro, premium, free: active - pro - premium };
  }
}

