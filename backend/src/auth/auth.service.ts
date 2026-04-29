import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

export type ValidatedUser = Omit<User, 'password'>;

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(
    username: string,
    password: string,
  ): Promise<ValidatedUser | null> {
    const user = await this.usersService.findByUsername(username);

    const hashedPassword = user ? user.password : '';
    const isCorrectPassword =
      user &&
      (await this.usersService.validatePassword(password, hashedPassword));

    if (!user) {
      return null;
    }
    if (!isCorrectPassword) {
      return null;
    }
    if (!user.isActive) {
      return null;
    }

    const { password: storedPassword, ...rest } = user;
    return rest as ValidatedUser;
  }

  login(user: { id: number; username: string; role: string; fullName?: string }) {
    const payload = { username: user.username, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        fullName: user.fullName || user.username,
      },
    };
  }
}
