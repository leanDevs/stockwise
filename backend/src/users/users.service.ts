import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from './user.entity';

export interface CreateUserInput {
  username: string;
  fullName: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}

export interface UpdateUserInput {
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
  password?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  private normalizeUsername(username: string) {
    return username.trim().toLowerCase();
  }

  async create(
    input: CreateUserInput,
  ): Promise<User> {
    const normalizedUsername = this.normalizeUsername(input.username);
    const existingUser = await this.usersRepository.findOne({
      where: { username: normalizedUsername },
    });
    if (existingUser) {
      throw new ConflictException('Username already exists');
    }
    const hashedPassword = await bcrypt.hash(input.password, 10);
    const user = this.usersRepository.create({
      username: normalizedUsername,
      fullName: input.fullName,
      password: hashedPassword,
      role: input.role,
      isActive: input.isActive ?? true,
    });
    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ order: { username: 'ASC' } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { username: this.normalizeUsername(username) },
    });
  }

  async findById(id: number): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async changePassword(id: number, newPassword: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long');
    }
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await this.usersRepository.save(user);
  }

  async ensureUser(
    username: string,
    password: string,
    options?: {
      fullName?: string;
      role?: UserRole;
      isActive?: boolean;
    },
  ): Promise<User> {
    const normalizedUsername = this.normalizeUsername(username);
    const existing = await this.findByUsername(normalizedUsername);
    if (!existing) {
      return this.create({
        username: normalizedUsername,
        password,
        fullName: options?.fullName || username,
        role: options?.role || UserRole.CASHIER,
        isActive: options?.isActive ?? true,
      });
    }

    existing.fullName = options?.fullName || existing.fullName;
    existing.role = options?.role || existing.role;
    existing.isActive = options?.isActive ?? existing.isActive;
    await this.usersRepository.save(existing);
    await this.changePassword(existing.id, password);
    return existing;
  }

  async updateUser(id: number, input: UpdateUserInput): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (input.fullName !== undefined) {
      user.fullName = input.fullName;
    }
    if (input.role !== undefined) {
      user.role = input.role;
    }
    if (input.isActive !== undefined) {
      user.isActive = input.isActive;
    }

    await this.usersRepository.save(user);

    if (input.password) {
      await this.changePassword(user.id, input.password);
    }

    return (await this.findById(user.id)) as User;
  }

  async validatePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    if (!hashedPassword) {
      return false;
    }

    const isBcryptMatch = await bcrypt.compare(password, hashedPassword);
    if (isBcryptMatch) {
      return true;
    }

    // Support legacy plaintext auth state during migration: if the stored value is plain text,
    // allow login and later migration to bcrypt through ensureUser/changePassword.
    const isPlainMatch = password === hashedPassword;
    if (isPlainMatch) {
      return true;
    }

    return false;
  }
}

