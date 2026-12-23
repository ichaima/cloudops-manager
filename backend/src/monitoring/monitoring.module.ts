import { ApiBearerAuth } from '@nestjs/swagger';
import { Controller, DefaultValuePipe, Get, Module, Param, ParseIntPipe, Query } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsModule } from '../alerts/alerts.module';
import { Metric, Server } from '../entities';
import { MonitoringService } from './monitoring.service';

@ApiBearerAuth()
@Controller('monitoring')
class MonitoringController {
  constructor(private monitoring: MonitoringService) {}

  @Get('servers/:id')
  history(@Param('id', ParseIntPipe) id: number, @Query('minutes', new DefaultValuePipe(15), ParseIntPipe) minutes: number) {
    return this.monitoring.history(id, Math.min(Math.max(minutes, 1), 1440));
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Metric, Server]), AlertsModule],
  controllers: [MonitoringController],
  providers: [MonitoringService],
})
export class MonitoringModule {}
