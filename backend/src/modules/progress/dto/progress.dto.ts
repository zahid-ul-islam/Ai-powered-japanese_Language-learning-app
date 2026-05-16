import { IsString, IsNotEmpty, IsEnum, IsNumber, IsOptional, IsArray, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SkillType } from '../../../common/enums';

export class RecordProgressDto {
  @ApiPropertyOptional({ example: '60f7b2c8e1d3a5001c8b4567' })
  @IsString()
  @IsOptional()
  lessonId?: string;

  @ApiProperty({ enum: SkillType })
  @IsEnum(SkillType)
  skillType: SkillType;

  @ApiProperty({ example: 85 })
  @IsNumber()
  @Min(0)
  @Max(100)
  score: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  totalQuestions: number;

  @ApiProperty({ example: 8 })
  @IsNumber()
  correctAnswers: number;

  @ApiProperty({ example: 300 })
  @IsNumber()
  timeSpentSeconds: number;

  @ApiPropertyOptional({ example: 15 })
  @IsNumber()
  @IsOptional()
  xpEarned?: number;

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  answerDetails?: any[];
}
