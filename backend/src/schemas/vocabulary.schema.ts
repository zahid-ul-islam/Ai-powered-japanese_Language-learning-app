import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { JlptLevel } from '../common/enums';

export type VocabularyDocument = Vocabulary & Document;

@Schema({ timestamps: true })
export class Vocabulary {
  @Prop({ required: true, index: true })
  word: string;

  @Prop({ required: true })
  reading: string;

  @Prop({ required: true })
  meaningEn: string;

  @Prop({ required: true })
  meaningBn: string;

  @Prop({ type: String, enum: JlptLevel, required: true })
  level: JlptLevel;

  @Prop({ trim: true })
  partOfSpeech?: string;

  @Prop({ type: [String], default: [] })
  exampleSentences: string[];

  @Prop({ type: [String], default: [] })
  exampleSentencesEn: string[];

  @Prop({ type: [String], default: [] })
  exampleSentencesBn: string[];

  @Prop({ trim: true })
  audioUrl?: string;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ default: true })
  isActive: boolean;
}

export const VocabularySchema = SchemaFactory.createForClass(Vocabulary);

VocabularySchema.index({ word: 1, level: 1 });
VocabularySchema.index({ level: 1 });
