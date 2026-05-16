import { IsEmail, IsNotEmpty, IsString, MinLength, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JlptLevel, Language } from '../../../common/enums';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'SecurePass123' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: 'Zahid Fahim' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiPropertyOptional({ example: '+8801712345678' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ enum: JlptLevel, example: JlptLevel.N5 })
  @IsEnum(JlptLevel)
  @IsOptional()
  currentLevel?: JlptLevel;

  @ApiPropertyOptional({ enum: JlptLevel, example: JlptLevel.N3 })
  @IsEnum(JlptLevel)
  @IsOptional()
  targetLevel?: JlptLevel;

  @ApiPropertyOptional({ enum: Language, example: Language.BANGLA })
  @IsEnum(Language)
  @IsOptional()
  nativeLanguage?: Language;
}
