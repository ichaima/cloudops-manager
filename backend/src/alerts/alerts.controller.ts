import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { AlertStatus, Role } from '../entities';
import { AlertQueryDto, CreateRuleDto, UpdateRuleDto } from './alerts.dto';
import { AlertsService } from './alerts.service';

@ApiBearerAuth()
@Controller()
export class AlertsController {
  constructor(private alerts: AlertsService) {}

  @Get('alerts') findAll(@Query() q: AlertQueryDto) { return this.alerts.findAll(q); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Patch('alerts/:id/acknowledge')
  acknowledge(@Param('id', ParseIntPipe) id: number) { return this.alerts.changeStatus(id, AlertStatus.ACKNOWLEDGED); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Patch('alerts/:id/resolve')
  resolve(@Param('id', ParseIntPipe) id: number) { return this.alerts.changeStatus(id, AlertStatus.RESOLVED); }

  @Get('alert-rules') rules(@Query() q: AlertQueryDto) { return this.alerts.findRules(q.serverId); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Post('alert-rules') create(@Body() dto: CreateRuleDto) { return this.alerts.createRule(dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Patch('alert-rules/:id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRuleDto) { return this.alerts.updateRule(id, dto); }
  @Roles(Role.ADMIN, Role.DEVOPS) @Delete('alert-rules/:id') remove(@Param('id', ParseIntPipe) id: number) { return this.alerts.removeRule(id); }
}
