import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SkillType } from '../common/enums';

export type ProgressDocument = Progress & Document;

@Schema({ timestamps: true })
export class Progress {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lesson' })
  lessonId?: Types.ObjectId;

  @Prop({ type: String, enum: SkillType, required: true })
  skillType: SkillType;

  @Prop({ required: true, default: 0 })
  score: number;

  @Prop({ required: true, default: 0 })
  totalQuestions: number;

  @Prop({ required: true, default: 0 })
  correctAnswers: number;

  @Prop({ default: 0 })
  timeSpentSeconds: number;

  @Prop({ default: 0 })
  xpEarned: number;

  @Prop({ type: Date, default: Date.now })
  completedAt: Date;

  @Prop({
    type: [{
      question: String,
      userAnswer: String,
      correctAnswer: String,
      isCorrect: Boolean,
      aiFeedback: String,
    }],
    default: [],
  })
  answerDetails: Array<{
    question: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    aiFeedback: string;
  }>;
}

export const ProgressSchema = SchemaFactory.createForClass(Progress);

ProgressSchema.index({ userId: 1 });
ProgressSchema.index({ userId: 1, skillType: 1 });
ProgressSchema.index({ userId: 1, completedAt: -1 });
