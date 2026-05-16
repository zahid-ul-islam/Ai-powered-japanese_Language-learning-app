import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Progress, ProgressDocument } from '../../schemas/progress.schema';
import { UsersService } from '../users/users.service';
import { SkillType } from '../../common/enums';

@Injectable()
export class ProgressService {
  private readonly logger = new Logger(ProgressService.name);

  constructor(
    @InjectModel(Progress.name) private progressModel: Model<ProgressDocument>,
    private usersService: UsersService,
  ) {}

  async recordProgress(data: {
    userId: string;
    lessonId?: string;
    skillType: SkillType;
    score: number;
    totalQuestions: number;
    correctAnswers: number;
    timeSpentSeconds: number;
    xpEarned: number;
    answerDetails?: any[];
  }) {
    const progress = await this.progressModel.create({
      userId: new Types.ObjectId(data.userId),
      lessonId: data.lessonId ? new Types.ObjectId(data.lessonId) : undefined,
      skillType: data.skillType,
      score: data.score,
      totalQuestions: data.totalQuestions,
      correctAnswers: data.correctAnswers,
      timeSpentSeconds: data.timeSpentSeconds,
      xpEarned: data.xpEarned,
      answerDetails: data.answerDetails || [],
    });

    // Award XP
    await this.usersService.addXp(data.userId, data.xpEarned);

    // Update skill score (weighted average)
    await this.updateSkillAverage(data.userId, data.skillType);

    // Update streak
    await this.usersService.updateStreak(data.userId);

    this.logger.log(`Progress recorded for user ${data.userId}: ${data.skillType} - ${data.score}%`);
    return progress;
  }

  async getProgressHistory(userId: string, filters: {
    skillType?: string;
    page?: number;
    limit?: number;
  }) {
    const { skillType, page = 1, limit = 20 } = filters;
    const query: any = { userId: new Types.ObjectId(userId) };

    if (skillType) query.skillType = skillType;

    const [records, total] = await Promise.all([
      this.progressModel
        .find(query)
        .populate('lessonId', 'title titleJa')
        .sort({ completedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.progressModel.countDocuments(query),
    ]);

    return {
      records,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSkillBreakdown(userId: string) {
    const skills = Object.values(SkillType);
    const breakdown: Record<string, any> = {};

    for (const skill of skills) {
      const records = await this.progressModel
        .find({ userId: new Types.ObjectId(userId), skillType: skill })
        .sort({ completedAt: -1 })
        .limit(10)
        .exec();

      const totalSessions = records.length;
      const averageScore = totalSessions > 0
        ? Math.round(records.reduce((sum, r) => sum + r.score, 0) / totalSessions)
        : 0;
      const totalTimeMinutes = Math.round(
        records.reduce((sum, r) => sum + r.timeSpentSeconds, 0) / 60,
      );

      breakdown[skill] = {
        totalSessions,
        averageScore,
        totalTimeMinutes,
        lastPracticed: records[0]?.completedAt || null,
      };
    }

    return breakdown;
  }

  async getWeeklyStats(userId: string) {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const records = await this.progressModel
      .find({
        userId: new Types.ObjectId(userId),
        completedAt: { $gte: oneWeekAgo },
      })
      .exec();

    const dailyStats: Record<string, { sessions: number; xp: number; score: number }> = {};

    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split('T')[0];
      dailyStats[key] = { sessions: 0, xp: 0, score: 0 };
    }

    for (const record of records) {
      const key = record.completedAt.toISOString().split('T')[0];
      if (dailyStats[key]) {
        dailyStats[key].sessions += 1;
        dailyStats[key].xp += record.xpEarned;
        dailyStats[key].score += record.score;
      }
    }

    // Calculate averages
    for (const key of Object.keys(dailyStats)) {
      if (dailyStats[key].sessions > 0) {
        dailyStats[key].score = Math.round(dailyStats[key].score / dailyStats[key].sessions);
      }
    }

    return {
      totalSessions: records.length,
      totalXp: records.reduce((sum, r) => sum + r.xpEarned, 0),
      averageScore: records.length > 0
        ? Math.round(records.reduce((sum, r) => sum + r.score, 0) / records.length)
        : 0,
      dailyStats,
    };
  }

  private async updateSkillAverage(userId: string, skillType: SkillType) {
    const recentRecords = await this.progressModel
      .find({ userId: new Types.ObjectId(userId), skillType })
      .sort({ completedAt: -1 })
      .limit(10)
      .exec();

    if (recentRecords.length === 0) return;

    const average = Math.round(
      recentRecords.reduce((sum, r) => sum + r.score, 0) / recentRecords.length,
    );

    await this.usersService.updateSkillScore(userId, skillType, average);
  }
}
