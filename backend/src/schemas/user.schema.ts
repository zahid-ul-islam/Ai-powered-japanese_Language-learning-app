import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Role } from '../common/enums';
import { JlptLevel } from '../common/enums';
import { Language } from '../common/enums';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true })
  avatarUrl?: string;

  @Prop({ type: String, enum: Role, default: Role.USER })
  role: Role;

  @Prop({ type: String, enum: JlptLevel, default: JlptLevel.N5 })
  currentLevel: JlptLevel;

  @Prop({ type: String, enum: JlptLevel })
  targetLevel?: JlptLevel;

  @Prop({ type: String, enum: Language, default: Language.ENGLISH })
  nativeLanguage: Language;

  @Prop({ default: 0 })
  xp: number;

  @Prop({ default: 0 })
  streakDays: number;

  @Prop({ type: Date })
  lastActiveAt?: Date;

  @Prop({ default: 0 })
  dailyAiUsageCount: number;

  @Prop({ type: Date })
  dailyAiUsageResetAt?: Date;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({
    type: {
      grammar: { type: Number, default: 0 },
      vocabulary: { type: Number, default: 0 },
      kanji: { type: Number, default: 0 },
      reading: { type: Number, default: 0 },
      listening: { type: Number, default: 0 },
      speaking: { type: Number, default: 0 },
    },
    default: {
      grammar: 0,
      vocabulary: 0,
      kanji: 0,
      reading: 0,
      listening: 0,
      speaking: 0,
    },
  })
  skillScores: {
    grammar: number;
    vocabulary: number;
    kanji: number;
    reading: number;
    listening: number;
    speaking: number;
  };
}

export const UserSchema = SchemaFactory.createForClass(User);

// Index for performance
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ currentLevel: 1 });
