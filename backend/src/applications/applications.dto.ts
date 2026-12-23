import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AppStatus, EnvType } from '../entities';

export class CreateApplicationDto {
  @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @IsString() @IsNotEmpty() @MaxLength(30) version: string;
  @IsOptional() @IsEnum(AppStatus) status?: AppStatus;
  @IsInt() serverId: number;
  @IsInt() environmentId: number;
}
export class UpdateApplicationDto extends PartialType(CreateApplicationDto) {}
export class ApplicationQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() serverId?: number;
  @IsOptional() @IsEnum(AppStatus) status?: AppStatus;
  @IsOptional() @IsEnum(EnvType) envType?: EnvType;
}
