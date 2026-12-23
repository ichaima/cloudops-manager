import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../common/decorators';
import { Role, User } from '../entities';
import { CreateUserDto, UpdateUserDto } from './users.dto';
import { UsersService } from './users.service';

@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get() findAll() { return this.users.findAll(); }
  @Post() create(@Body() dto: CreateUserDto) { return this.users.create(dto); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto, @CurrentUser() me: User) {
    return this.users.update(id, dto, me.id);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() me: User) {
    return this.users.remove(id, me.id);
  }
}
