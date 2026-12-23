import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../entities';
import { CreateServerDto, ServerQueryDto, UpdateServerDto } from './servers.dto';
import { ServersService } from './servers.service';

@ApiBearerAuth()
@Controller('servers')
export class ServersController {
  constructor(private servers: ServersService) {}

  @Get() findAll(@Query() q: ServerQueryDto) { return this.servers.findAll(q); }
  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) { return this.servers.findOne(id); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Post() create(@Body() dto: CreateServerDto) { return this.servers.create(dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateServerDto) { return this.servers.update(id, dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.servers.remove(id); }
}
