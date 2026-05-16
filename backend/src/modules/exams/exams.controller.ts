import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ExamsService } from './exams.service';
import { SubmitExamDto } from './dto/exam.dto';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Exams')
@Controller('exams')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Post('submit')
  @ApiOperation({ summary: 'Submit completed exam for grading' })
  async submitExam(
    @CurrentUser('userId') userId: string,
    @Body() submitDto: SubmitExamDto,
  ) {
    return this.examsService.submitExam(userId, submitDto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get exam history' })
  @ApiQuery({ name: 'examType', required: false })
  @ApiQuery({ name: 'level', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getHistory(
    @CurrentUser('userId') userId: string,
    @Query('examType') examType?: string,
    @Query('level') level?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.examsService.getExamHistory(userId, { examType, level, page, limit });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get exam statistics (pass rate, scores by level)' })
  async getStats(@CurrentUser('userId') userId: string) {
    return this.examsService.getExamStats(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed exam result' })
  async getResult(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.examsService.getExamResult(userId, id);
  }
}
