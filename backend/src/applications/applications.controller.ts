import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../entities';
import { ApplicationQueryDto, CreateApplicationDto, UpdateApplicationDto } from './applications.dto';
import { ApplicationsService } from './applications.service';

@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private apps: ApplicationsService) {}

  @Get() findAll(@Query() q: ApplicationQueryDto) { return this.apps.findAll(q); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Post() create(@Body() dto: CreateApplicationDto) { return this.apps.create(dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateApplicationDto) { return this.apps.update(id, dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.apps.remove(id); }
}
