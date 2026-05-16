import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { JlptLevel, SkillType } from '../common/enums';

export type LessonDocument = Lesson & Document;

@Schema({ timestamps: true })
export class Lesson {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  titleJa: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: String, enum: JlptLevel, required: true })
  level: JlptLevel;

  @Prop({ type: String, enum: SkillType, required: true })
  skillType: SkillType;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], default: [] })
  examples: string[];

  @Prop({
    type: [{
      question: String,
      options: [String],
      correctAnswer: Number,
      explanation: String,
      explanationBn: String,
    }],
    default: [],
  })
  exercises: Array<{
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
    explanationBn: string;
  }>;

  @Prop({ default: 10 })
  xpReward: number;

  @Prop({ default: 1 })
  order: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 0 })
  estimatedMinutes: number;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);

LessonSchema.index({ level: 1, skillType: 1 });
LessonSchema.index({ order: 1 });
