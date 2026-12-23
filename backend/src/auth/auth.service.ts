import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { LoginLimiter } from './login-limiter';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  private limiter = new LoginLimiter();

  constructor(private users: UsersService, private jwt: JwtService) {}

  // L'inscription publique crée toujours un VIEWER : le rôle n'est pas choisi par le client.
  register(dto: RegisterDto) {
    if (process.env.ALLOW_REGISTRATION === 'false')
      throw new ForbiddenException("L'inscription publique est désactivée : demandez un compte à l'administrateur");
    return this.users.create({ ...dto });
  }

  async login({ email, password }: LoginDto) {
    const key = email.toLowerCase();
    this.limiter.check(key);
    const user = await this.users.findForLogin(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      this.limiter.fail(key);
      throw new UnauthorizedException('E-mail ou mot de passe incorrect');
    }
    this.limiter.reset(key);
    return { access_token: await this.jwt.signAsync({ sub: user.id, role: user.role }) };
  }
}
