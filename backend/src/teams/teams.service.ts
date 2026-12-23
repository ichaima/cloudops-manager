import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { Team, User } from '../entities';
import { CreateTeamDto, UpdateTeamDto } from './teams.dto';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team) private teams: Repository<Team>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  findAll() { return this.teams.find({ relations: { members: true, projects: true }, order: { name: 'ASC' } }); }
  private findOne(id: number) { return orNotFound(this.teams.findOne({ where: { id }, relations: { members: true } }), 'Équipe'); }

  async create({ memberIds = [], name }: CreateTeamDto) {
    return this.teams.save({ name, members: await this.users.findBy({ id: In(memberIds) }) });
  }
  async update(id: number, { memberIds, name }: UpdateTeamDto) {
    const team = await this.findOne(id);
    if (name) team.name = name;
    if (memberIds) team.members = await this.users.findBy({ id: In(memberIds) });
    return this.teams.save(team);
  }
  async remove(id: number) {
    await this.teams.remove(await this.findOne(id));
    return { deleted: true };
  }
}
