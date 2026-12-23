import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { User } from '../entities';
import { CreateUserDto, UpdateProfileDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private repo: Repository<User>) {}

  findAll() { return this.repo.find({ order: { id: 'ASC' } }); }
  findOne(id: number) { return orNotFound(this.repo.findOne({ where: { id }, relations: { teams: true } }), 'Utilisateur'); }
  findForLogin(email: string) {
    return this.repo.findOne({ where: { email: email.toLowerCase() }, select: ['id', 'email', 'password', 'role'] });
  }

  async create(dto: CreateUserDto) {
    const saved = await this.repo.save(this.repo.create({
      ...dto, email: dto.email.toLowerCase(), password: await bcrypt.hash(dto.password, 10),
    }));
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateUserDto, actorId: number) {
    const user = await this.findOne(id);
    if (id === actorId && dto.role && dto.role !== user.role)
      throw new BadRequestException('Vous ne pouvez pas changer votre propre rôle');
    const { password, email, ...rest } = dto;
    await this.repo.update(id, {
      ...rest,
      ...(email && { email: email.toLowerCase() }),
      ...(password && { password: await bcrypt.hash(password, 10) }),
    });
    return this.findOne(id);
  }

  async updateProfile(id: number, dto: UpdateProfileDto) {
    const data: Partial<User> = {};
    if (dto.fullName) data.fullName = dto.fullName;
    if (dto.newPassword) {
      const current = await this.repo.findOne({ where: { id }, select: ['id', 'password'] });
      if (!current || !(await bcrypt.compare(dto.currentPassword ?? '', current.password)))
        throw new BadRequestException('Mot de passe actuel incorrect');
      data.password = await bcrypt.hash(dto.newPassword, 10);
    }
    if (Object.keys(data).length) await this.repo.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number, actorId: number) {
    if (id === actorId) throw new BadRequestException('Vous ne pouvez pas supprimer votre propre compte');
    await this.repo.remove(await this.findOne(id));
    return { deleted: true };
  }
}
