import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { JlptLevel, Language } from '../../../common/enums';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Zahid Fahim' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ example: '+8801712345678' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @ApiPropertyOptional({ enum: JlptLevel })
  @IsEnum(JlptLevel)
  @IsOptional()
  currentLevel?: JlptLevel;

  @ApiPropertyOptional({ enum: JlptLevel })
  @IsEnum(JlptLevel)
  @IsOptional()
  targetLevel?: JlptLevel;

  @ApiPropertyOptional({ enum: Language })
  @IsEnum(Language)
  @IsOptional()
  nativeLanguage?: Language;
}
