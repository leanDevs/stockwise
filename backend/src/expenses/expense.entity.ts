import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum ExpenseCategory {
  RESTOCKING = 'restocking',
  UTILITIES = 'utilities',
  RENT = 'rent',
  SALARIES = 'salaries',
  OTHER = 'other',
}

@Entity()
export class Expense {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'simple-enum', enum: ExpenseCategory, default: ExpenseCategory.OTHER })
  category!: ExpenseCategory;

  @Column({ default: '' })
  title!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column('float')
  amount!: number;

  @Column({ type: 'date' })
  expenseDate!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
