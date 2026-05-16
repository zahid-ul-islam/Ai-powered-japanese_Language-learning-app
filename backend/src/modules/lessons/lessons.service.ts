import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from '../../schemas/lesson.schema';
import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';

@Injectable()
export class LessonsService {
  private readonly logger = new Logger(LessonsService.name);

  constructor(
    @InjectModel(Lesson.name) private lessonModel: Model<LessonDocument>,
  ) {}

  async create(createDto: CreateLessonDto) {
    const lesson = await this.lessonModel.create(createDto);
    this.logger.log(`Lesson created: ${lesson.title}`);
    return lesson;
  }

  async findAll(filters: {
    level?: string;
    skillType?: string;
    page?: number;
    limit?: number;
  }) {
    const { level, skillType, page = 1, limit = 20 } = filters;
    const query: any = { isActive: true };

    if (level) query.level = level;
    if (skillType) query.skillType = skillType;

    const [lessons, total] = await Promise.all([
      this.lessonModel
        .find(query)
        .sort({ order: 1, createdAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-exercises.correctAnswer')
        .exec(),
      this.lessonModel.countDocuments(query),
    ]);

    return {
      lessons,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const lesson = await this.lessonModel.findById(id).exec();
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    return lesson;
  }

  async update(id: string, updateDto: UpdateLessonDto) {
    const lesson = await this.lessonModel
      .findByIdAndUpdate(id, { $set: updateDto }, { new: true })
      .exec();
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    this.logger.log(`Lesson updated: ${lesson.title}`);
    return lesson;
  }

  async delete(id: string) {
    const lesson = await this.lessonModel
      .findByIdAndUpdate(id, { isActive: false }, { new: true })
      .exec();
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    return { message: 'Lesson deleted' };
  }

  async getLessonsByLevel(level: string) {
    return this.lessonModel
      .find({ level, isActive: true } as any)
      .sort({ order: 1 })
      .select('title titleJa description skillType xpReward order estimatedMinutes')
      .exec();
  }
}
