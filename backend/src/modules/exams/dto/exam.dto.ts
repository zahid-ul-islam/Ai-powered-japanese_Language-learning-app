import { IsString, IsNotEmpty, IsEnum, IsNumber, IsArray, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExamType, JlptLevel } from '../../../common/enums';

class SubmitAnswerDto {
  @ApiProperty()
  @IsNumber()
  questionId: number;

  @ApiProperty()
  @IsNumber()
  userAnswer: number;
}

export class SubmitExamDto {
  @ApiProperty({ enum: ExamType })
  @IsEnum(ExamType)
  examType: ExamType;

  @ApiProperty({ enum: JlptLevel })
  @IsEnum(JlptLevel)
  level: JlptLevel;

  @ApiProperty({ example: 'JLPT N5 Mock Exam #1' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    type: [SubmitAnswerDto],
    example: [{ questionId: 1, userAnswer: 2 }],
  })
  @IsArray()
  answers: SubmitAnswerDto[];

  @ApiProperty({
    description: 'The original exam questions (from AI generation)',
    example: [],
  })
  @IsArray()
  questions: any[];

  @ApiPropertyOptional({ example: 600 })
  @IsNumber()
  @IsOptional()
  timeSpentSeconds?: number;
}
