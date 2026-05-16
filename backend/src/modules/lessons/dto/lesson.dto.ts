import { IsString, IsNotEmpty, IsEnum, IsOptional, IsArray, IsNumber, IsBoolean, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JlptLevel, SkillType } from '../../../common/enums';

class ExerciseDto {
  @ApiProperty()
  @IsString()
  question: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  options: string[];

  @ApiProperty()
  @IsNumber()
  correctAnswer: number;

  @ApiProperty()
  @IsString()
  explanation: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  explanationBn?: string;
}

export class CreateLessonDto {
  @ApiProperty({ example: 'Self Introduction' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: '自己紹介' })
  @IsString()
  @IsNotEmpty()
  titleJa: string;

  @ApiProperty({ example: 'Learn how to introduce yourself in Japanese' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: JlptLevel })
  @IsEnum(JlptLevel)
  level: JlptLevel;

  @ApiProperty({ enum: SkillType })
  @IsEnum(SkillType)
  skillType: SkillType;

  @ApiProperty({ example: 'Full lesson content in markdown...' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  examples?: string[];

  @ApiPropertyOptional({ type: [ExerciseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExerciseDto)
  @IsOptional()
  exercises?: ExerciseDto[];

  @ApiPropertyOptional({ example: 15 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  xpReward?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  order?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsNumber()
  @IsOptional()
  estimatedMinutes?: number;
}

export class UpdateLessonDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  titleJa?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: JlptLevel })
  @IsEnum(JlptLevel)
  @IsOptional()
  level?: JlptLevel;

  @ApiPropertyOptional({ enum: SkillType })
  @IsEnum(SkillType)
  @IsOptional()
  skillType?: SkillType;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  examples?: string[];

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  xpReward?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  order?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  estimatedMinutes?: number;
}
