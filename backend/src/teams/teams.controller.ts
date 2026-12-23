import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../entities';
import { CreateTeamDto, UpdateTeamDto } from './teams.dto';
import { TeamsService } from './teams.service';

@ApiBearerAuth()
@Controller('teams')
export class TeamsController {
  constructor(private teams: TeamsService) {}

  @Get() findAll() { return this.teams.findAll(); }
  @Roles(Role.ADMIN) @Post() create(@Body() dto: CreateTeamDto) { return this.teams.create(dto); }
  @Roles(Role.ADMIN) @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTeamDto) { return this.teams.update(id, dto); }
  @Roles(Role.ADMIN) @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.teams.remove(id); }
}
