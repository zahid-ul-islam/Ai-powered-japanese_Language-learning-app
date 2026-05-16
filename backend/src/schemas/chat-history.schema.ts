import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ChatHistoryDocument = ChatHistory & Document;

@Schema({ timestamps: true })
export class ChatHistory {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sessionTitle: string;

  @Prop({
    type: String,
    enum: ['tutor', 'translation', 'grammar', 'conversation', 'exam_help'],
    default: 'tutor',
  })
  sessionType: string;

  @Prop({
    type: [{
      role: { type: String, enum: ['user', 'assistant', 'system'] },
      content: String,
      timestamp: { type: Date, default: Date.now },
    }],
    default: [],
  })
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
  }>;

  @Prop({ default: true })
  isActive: boolean;
}

export const ChatHistorySchema = SchemaFactory.createForClass(ChatHistory);

ChatHistorySchema.index({ userId: 1 });
ChatHistorySchema.index({ userId: 1, sessionType: 1 });
ChatHistorySchema.index({ createdAt: -1 });
