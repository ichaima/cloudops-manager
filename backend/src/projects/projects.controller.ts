import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../entities';
import { CreateProjectDto, ProjectQueryDto, UpdateProjectDto } from './projects.dto';
import { ProjectsService } from './projects.service';

@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Get() findAll(@Query() q: ProjectQueryDto) { return this.projects.findAll(q); }
  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) { return this.projects.findOne(id); }
  @Roles(Role.ADMIN) @Post() create(@Body() dto: CreateProjectDto) { return this.projects.create(dto); }
  @Roles(Role.ADMIN) @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProjectDto) { return this.projects.update(id, dto); }
  @Roles(Role.ADMIN) @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.projects.remove(id); }
}
