import { ApiBearerAuth } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Injectable, Module, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsEnum, IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { orNotFound } from '../common/find';
import { Environment, EnvType, Role } from '../entities';

// Petit module : DTO, service et contrôleur tiennent dans un seul fichier.
class CreateEnvironmentDto {
  @IsString() @IsNotEmpty() @MaxLength(40) name: string;
  @IsEnum(EnvType) type: EnvType;
  @IsInt() projectId: number;
}
class UpdateEnvironmentDto extends PartialType(CreateEnvironmentDto) {}

@Injectable()
class EnvironmentsService {
  constructor(@InjectRepository(Environment) private repo: Repository<Environment>) {}
  findAll() { return this.repo.find({ relations: { project: true }, order: { projectId: 'ASC', id: 'ASC' } }); }
  create(dto: CreateEnvironmentDto) { return this.repo.save(this.repo.create(dto)); }
  async update(id: number, { name, type }: UpdateEnvironmentDto) {
    const env = await orNotFound(this.repo.findOneBy({ id }), 'Environnement');
    return this.repo.save({ ...env, ...(name && { name }), ...(type && { type }) });
  }
  async remove(id: number) {
    await this.repo.remove(await orNotFound(this.repo.findOneBy({ id }), 'Environnement'));
    return { deleted: true };
  }
}

@ApiBearerAuth()
@Controller('environments')
class EnvironmentsController {
  constructor(private service: EnvironmentsService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Roles(Role.ADMIN) @Post() create(@Body() dto: CreateEnvironmentDto) { return this.service.create(dto); }
  @Roles(Role.ADMIN) @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEnvironmentDto) { return this.service.update(id, dto); }
  @Roles(Role.ADMIN) @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Module({ imports: [TypeOrmModule.forFeature([Environment])], controllers: [EnvironmentsController], providers: [EnvironmentsService] })
export class EnvironmentsModule {}
