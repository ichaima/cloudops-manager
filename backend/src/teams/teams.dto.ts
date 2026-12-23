import { PartialType } from '@nestjs/mapped-types';
import { ArrayUnique, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTeamDto {
  @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @IsOptional() @IsArray() @ArrayUnique() @IsInt({ each: true }) memberIds?: number[];
}
export class UpdateTeamDto extends PartialType(CreateTeamDto) {}
