import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  login(payload: { userId: string; role: string }) {
    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
