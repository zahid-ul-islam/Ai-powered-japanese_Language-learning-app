import { IsString, IsNotEmpty, IsOptional, IsEnum, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Language } from '../../../common/enums';

export class ChatDto {
  @ApiProperty({ example: 'How do I say "I want to go to Japan" in Japanese?' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ example: 'session-uuid-here' })
  @IsString()
  @IsOptional()
  sessionId?: string;

  @ApiPropertyOptional({
    enum: ['tutor', 'translation', 'grammar', 'conversation', 'exam_help'],
    example: 'tutor',
  })
  @IsString()
  @IsOptional()
  sessionType?: string;
}

export class TranslateDto {
  @ApiProperty({ example: '日本に行きたいです' })
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiProperty({ enum: Language, example: 'ja' })
  @IsEnum(Language)
  fromLanguage: Language;

  @ApiProperty({ enum: Language, example: 'en' })
  @IsEnum(Language)
  toLanguage: Language;
}

export class GenerateExamDto {
  @ApiProperty({ example: 'N5' })
  @IsString()
  @IsNotEmpty()
  level: string;

  @ApiPropertyOptional({
    example: 'vocabulary_quiz',
    enum: ['jlpt_mock', 'vocabulary_quiz', 'grammar_quiz', 'kanji_quiz', 'listening_test', 'reading_comprehension', 'mixed'],
  })
  @IsString()
  @IsOptional()
  examType?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  questionCount?: number;

  @ApiPropertyOptional({ example: 'Focus on particles and verb conjugation' })
  @IsString()
  @IsOptional()
  focusArea?: string;
}

export class EvaluateAnswerDto {
  @ApiProperty({ example: 'Translate: I eat sushi every day' })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({ example: '毎日寿司を食べます' })
  @IsString()
  @IsNotEmpty()
  userAnswer: string;

  @ApiPropertyOptional({ example: '私は毎日寿司を食べます' })
  @IsString()
  @IsOptional()
  correctAnswer?: string;

  @ApiPropertyOptional({ enum: Language, example: 'bn' })
  @IsEnum(Language)
  @IsOptional()
  feedbackLanguage?: Language;
}

export class GrammarExplainDto {
  @ApiProperty({ example: 'てform' })
  @IsString()
  @IsNotEmpty()
  topic: string;

  @ApiPropertyOptional({ example: 'N5' })
  @IsString()
  @IsOptional()
  level?: string;

  @ApiPropertyOptional({ enum: Language, example: 'bn' })
  @IsEnum(Language)
  @IsOptional()
  explainInLanguage?: Language;
}

export class SpeakingPracticeDto {
  @ApiProperty({ example: 'At a restaurant ordering food' })
  @IsString()
  @IsNotEmpty()
  scenario: string;

  @ApiPropertyOptional({ example: 'N5' })
  @IsString()
  @IsOptional()
  level?: string;
}

export class ReadingPracticeDto {
  @ApiPropertyOptional({ example: 'N4' })
  @IsString()
  @IsOptional()
  level?: string;

  @ApiPropertyOptional({ example: 'Daily life' })
  @IsString()
  @IsOptional()
  topic?: string;
}
