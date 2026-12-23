import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../entities';
import { ROLES } from './decorators';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (!roles) return true; // pas de @Roles : tout utilisateur connecté
    if (roles.includes(ctx.switchToHttp().getRequest().user?.role)) return true;
    throw new ForbiddenException("Votre rôle n'autorise pas cette action");
  }
}
