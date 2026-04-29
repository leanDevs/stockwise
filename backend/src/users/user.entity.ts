import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

export enum UserRole {
  ADMIN = 'admin',
  CASHIER = 'cashier',
  INVENTORY_STAFF = 'inventory_staff',
}

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  username!: string;

  @Column({ default: '' })
  fullName!: string;

  @Column()
  password!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({
    type: 'simple-enum',
    enum: UserRole,
    default: UserRole.CASHIER,
  })
  role!: UserRole;
}
