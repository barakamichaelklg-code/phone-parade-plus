import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private requiredRole: 'client' | 'vendor' | 'admin') {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || user.role !== this.requiredRole) {
      throw new UnauthorizedException('Access denied');
    }
    return true;
  }
}
