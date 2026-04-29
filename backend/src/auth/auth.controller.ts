import {
  Controller,
  Request,
  Post,
  UseGuards,
  Body,
  Patch,
  Get,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './local-auth.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { UsersService } from '../users/users.service';

interface AuthRequest extends ExpressRequest {
  user: { id: number; username: string; role: string; fullName?: string };
}

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  login(@Request() req: AuthRequest) {
    return this.authService.login(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@Request() req: AuthRequest) {
    const { id, username, role, fullName } = req.user;
    return { id, username, role, fullName };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  async changePassword(
    @Request() req: AuthRequest,
    @Body() body: { newPassword: string },
  ) {
    await this.usersService.changePassword(req.user.id, body.newPassword);
    return { message: 'Password changed successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout() {
    // In JWT, logout is handled client-side by removing token
    return { message: 'Logged out successfully' };
  }
}
