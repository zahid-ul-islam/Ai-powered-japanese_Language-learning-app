import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { LessonsService } from './lessons.service';
import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { Roles } from '../../common/decorators';
import { RolesGuard } from '../../common/guards';
import { Role } from '../../common/enums';

@ApiTags('Lessons')
@Controller('lessons')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all lessons with optional filters' })
  @ApiQuery({ name: 'level', required: false, enum: ['N5', 'N4', 'N3', 'N2', 'N1'] })
  @ApiQuery({ name: 'skillType', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('level') level?: string,
    @Query('skillType') skillType?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.lessonsService.findAll({ level, skillType, page, limit });
  }

  @Get('level/:level')
  @ApiOperation({ summary: 'Get lessons grouped by JLPT level' })
  async getByLevel(@Param('level') level: string) {
    return this.lessonsService.getLessonsByLevel(level);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific lesson with exercises' })
  async findOne(@Param('id') id: string) {
    return this.lessonsService.findById(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new lesson (Admin only)' })
  async create(@Body() createDto: CreateLessonDto) {
    return this.lessonsService.create(createDto);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a lesson (Admin only)' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateLessonDto) {
    return this.lessonsService.update(id, updateDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Soft delete a lesson (Admin only)' })
  async delete(@Param('id') id: string) {
    return this.lessonsService.delete(id);
  }
}
