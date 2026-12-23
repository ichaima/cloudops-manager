import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsIP, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ServerStatus } from '../entities';

export class CreateServerDto {
  @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @IsString() @IsNotEmpty() @MaxLength(40) provider: string;
  @IsString() @IsNotEmpty() @MaxLength(40) region: string;
  @IsInt() @Min(1) @Max(512) cpu: number;
  @IsInt() @Min(1) @Max(4096) ram: number;
  @IsInt() @Min(1) @Max(100000) storage: number;
  @IsIP() ip: string;
  @IsOptional() @IsEnum(ServerStatus) status?: ServerStatus;
  @IsInt() projectId: number;
}
export class UpdateServerDto extends PartialType(CreateServerDto) {}
export class ServerQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() provider?: string;
  @IsOptional() @IsEnum(ServerStatus) status?: ServerStatus;
  @IsOptional() @Type(() => Number) @IsInt() projectId?: number;
}
