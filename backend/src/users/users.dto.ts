import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RegisterDto } from '../auth/auth.dto';
import { Role } from '../entities';

export class CreateUserDto extends RegisterDto {
  @IsOptional() @IsEnum(Role) role?: Role;
}
export class UpdateUserDto extends PartialType(CreateUserDto) {}
export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(60) fullName?: string;
  @IsOptional() @IsString() currentPassword?: string;
  @IsOptional() @IsString() @MinLength(8) @MaxLength(72) newPassword?: string;
}
