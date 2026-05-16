import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ProgressService } from './progress.service';
import { RecordProgressDto } from './dto/progress.dto';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Progress')
@Controller('progress')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Post()
  @ApiOperation({ summary: 'Record a learning session progress' })
  async recordProgress(
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordProgressDto,
  ) {
    return this.progressService.recordProgress({
      userId,
      ...dto,
      xpEarned: dto.xpEarned || Math.round(dto.score / 10),
    });
  }

  @Get('history')
  @ApiOperation({ summary: 'Get progress history with optional skill filter' })
  @ApiQuery({ name: 'skillType', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getHistory(
    @CurrentUser('userId') userId: string,
    @Query('skillType') skillType?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.progressService.getProgressHistory(userId, { skillType, page, limit });
  }

  @Get('skills')
  @ApiOperation({ summary: 'Get skill-by-skill breakdown' })
  async getSkillBreakdown(@CurrentUser('userId') userId: string) {
    return this.progressService.getSkillBreakdown(userId);
  }

  @Get('weekly')
  @ApiOperation({ summary: 'Get weekly stats and daily activity' })
  async getWeeklyStats(@CurrentUser('userId') userId: string) {
    return this.progressService.getWeeklyStats(userId);
  }
}
