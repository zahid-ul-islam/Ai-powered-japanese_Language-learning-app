import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ExamType, JlptLevel } from '../common/enums';

export type ExamResultDocument = ExamResult & Document;

@Schema({ timestamps: true })
export class ExamResult {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: ExamType, required: true })
  examType: ExamType;

  @Prop({ type: String, enum: JlptLevel, required: true })
  level: JlptLevel;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true, default: 0 })
  totalQuestions: number;

  @Prop({ required: true, default: 0 })
  correctAnswers: number;

  @Prop({ required: true, default: 0 })
  score: number;

  @Prop({ default: 0 })
  timeSpentSeconds: number;

  @Prop({ default: false })
  passed: boolean;

  @Prop({
    type: [{
      questionId: Number,
      question: String,
      options: [String],
      userAnswer: Number,
      correctAnswer: Number,
      isCorrect: Boolean,
      explanation: String,
    }],
    default: [],
  })
  answers: Array<{
    questionId: number;
    question: string;
    options: string[];
    userAnswer: number;
    correctAnswer: number;
    isCorrect: boolean;
    explanation: string;
  }>;

  @Prop({ trim: true })
  aiFeedback?: string;

  @Prop({
    type: {
      grammar: { type: Number, default: 0 },
      vocabulary: { type: Number, default: 0 },
      reading: { type: Number, default: 0 },
      listening: { type: Number, default: 0 },
    },
    default: {},
  })
  sectionScores?: {
    grammar: number;
    vocabulary: number;
    reading: number;
    listening: number;
  };
}

export const ExamResultSchema = SchemaFactory.createForClass(ExamResult);

ExamResultSchema.index({ userId: 1 });
ExamResultSchema.index({ userId: 1, examType: 1 });
ExamResultSchema.index({ userId: 1, level: 1 });
