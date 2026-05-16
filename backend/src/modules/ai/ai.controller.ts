import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AiService } from './ai.service';
import { UsersService } from '../users/users.service';
import {
  ChatDto,
  TranslateDto,
  GenerateExamDto,
  EvaluateAnswerDto,
  GrammarExplainDto,
  SpeakingPracticeDto,
  ReadingPracticeDto,
} from './dto';
import { CurrentUser } from '../../common/decorators';

@ApiTags('AI')
@Controller('ai')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly usersService: UsersService,
  ) {}

  private async checkAiUsage(userId: string) {
    const usage = await this.usersService.incrementDailyAiUsage(userId);
    if (!usage.allowed) {
      throw new ForbiddenException(
        'Daily AI usage limit reached. Upgrade your plan for more access.',
      );
    }
  }

  @Post('chat')
  @ApiOperation({ summary: 'Chat with AI tutor' })
  async chat(
    @CurrentUser('userId') userId: string,
    @Body() chatDto: ChatDto,
  ) {
    await this.checkAiUsage(userId);
    await this.usersService.updateStreak(userId);
    return this.aiService.chat(
      userId,
      chatDto.message,
      chatDto.sessionId,
      chatDto.sessionType,
    );
  }

  @Post('translate')
  @ApiOperation({ summary: 'Translate between English, Bangla, and Japanese' })
  async translate(
    @CurrentUser('userId') userId: string,
    @Body() translateDto: TranslateDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.translate(translateDto);
  }

  @Post('generate-exam')
  @ApiOperation({ summary: 'Generate AI-powered exam/quiz' })
  async generateExam(
    @CurrentUser('userId') userId: string,
    @Body() generateExamDto: GenerateExamDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.generateExam(generateExamDto);
  }

  @Post('evaluate')
  @ApiOperation({ summary: 'AI marking — evaluate student answer' })
  async evaluateAnswer(
    @CurrentUser('userId') userId: string,
    @Body() evaluateDto: EvaluateAnswerDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.evaluateAnswer(evaluateDto);
  }

  @Post('grammar')
  @ApiOperation({ summary: 'Get AI grammar explanation' })
  async explainGrammar(
    @CurrentUser('userId') userId: string,
    @Body() grammarDto: GrammarExplainDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.explainGrammar(grammarDto);
  }

  @Post('speaking-practice')
  @ApiOperation({ summary: 'Generate speaking practice scenario' })
  async speakingPractice(
    @CurrentUser('userId') userId: string,
    @Body() speakingDto: SpeakingPracticeDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.generateSpeakingPractice(speakingDto);
  }

  @Post('reading-practice')
  @ApiOperation({ summary: 'Generate reading comprehension practice' })
  async readingPractice(
    @CurrentUser('userId') userId: string,
    @Body() readingDto: ReadingPracticeDto,
  ) {
    await this.checkAiUsage(userId);
    return this.aiService.generateReadingPractice(readingDto);
  }

  // ─── Chat History ──────────────────────────────────────────
  @Get('chat/sessions')
  @ApiOperation({ summary: 'Get all chat sessions' })
  async getChatSessions(@CurrentUser('userId') userId: string) {
    return this.aiService.getChatSessions(userId);
  }

  @Get('chat/sessions/:sessionId')
  @ApiOperation({ summary: 'Get a specific chat session with messages' })
  async getChatSession(
    @CurrentUser('userId') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.aiService.getChatSession(userId, sessionId);
  }

  @Delete('chat/sessions/:sessionId')
  @ApiOperation({ summary: 'Delete a chat session' })
  async deleteChatSession(
    @CurrentUser('userId') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    await this.aiService.deleteChatSession(userId, sessionId);
    return { message: 'Chat session deleted' };
  }
}
