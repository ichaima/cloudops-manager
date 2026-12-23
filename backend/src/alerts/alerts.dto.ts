import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { AlertStatus, MetricType, Severity } from '../entities';

export class CreateRuleDto {
  @IsEnum(MetricType) metricType: MetricType;
  @IsNumber() @Min(1) @Max(99.9) threshold: number;
  @IsEnum(Severity) severity: Severity;
  @IsInt() serverId: number;
}
export class UpdateRuleDto extends PartialType(CreateRuleDto) {}
export class AlertQueryDto {
  @IsOptional() @IsEnum(AlertStatus) status?: AlertStatus;
  @IsOptional() @IsEnum(Severity) severity?: Severity;
  @IsOptional() @Type(() => Number) @IsInt() serverId?: number;
}
