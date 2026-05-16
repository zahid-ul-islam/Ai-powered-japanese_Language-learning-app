import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { SubscriptionsService } from './subscriptions.service';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Subscriptions')
@Controller('subscriptions')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('my')
  @ApiOperation({ summary: 'Get current user active subscription' })
  async getMySubscription(@CurrentUser('userId') userId: string) {
    return this.subscriptionsService.getActiveSubscription(userId);
  }

  @Get('my/history')
  @ApiOperation({ summary: 'Get current user subscription history' })
  async getMyHistory(@CurrentUser('userId') userId: string) {
    return this.subscriptionsService.getUserSubscriptions(userId);
  }

  @Post('cancel')
  @ApiOperation({ summary: 'Cancel current active subscription' })
  async cancel(@CurrentUser('userId') userId: string) {
    return this.subscriptionsService.cancel(userId);
  }
}
