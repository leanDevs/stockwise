import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from '../users/user.entity';

export enum NotificationSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
  SUCCESS = 'success',
}

@Entity()
export class Notification {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ default: '' })
  title!: string;

  @Column({ type: 'text', default: '' })
  message!: string;

  @Column({ default: '' })
  code!: string;

  @Column({ type: 'simple-enum', enum: NotificationSeverity, default: NotificationSeverity.INFO })
  severity!: NotificationSeverity;

  @Column({ type: 'simple-enum', enum: UserRole, nullable: true })
  targetRole!: UserRole | null;

  @Column({ default: false })
  isRead!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
