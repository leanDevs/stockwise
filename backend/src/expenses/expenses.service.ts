import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Expense } from './expense.entity';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
  ) {}

  findAll() {
    return this.expensesRepository.find({ order: { expenseDate: 'DESC', createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const expense = await this.expensesRepository.findOne({ where: { id } });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    return expense;
  }

  create(body: Partial<Expense>) {
    const expense = this.expensesRepository.create({
      category: body.category,
      title: body.title || '',
      description: body.description || '',
      amount: body.amount ?? 0,
      expenseDate: body.expenseDate || new Date().toISOString().slice(0, 10),
    });
    return this.expensesRepository.save(expense);
  }

  async update(id: number, body: Partial<Expense>) {
    const expense = await this.findOne(id);
    Object.assign(expense, body);
    return this.expensesRepository.save(expense);
  }

  async remove(id: number) {
    const expense = await this.findOne(id);
    await this.expensesRepository.remove(expense);
    return { deleted: true };
  }

  async getSummary(period: 'monthly' | 'yearly') {
    const now = new Date();
    const start =
      period === 'monthly'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(now.getFullYear(), 0, 1);
    const end =
      period === 'monthly'
        ? new Date(now.getFullYear(), now.getMonth() + 1, 1)
        : new Date(now.getFullYear() + 1, 0, 1);

    const expenses = await this.expensesRepository.find({
      where: {
        createdAt: Between(start, end),
      },
      order: { createdAt: 'DESC' },
    });

    const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      totalCount: expenses.length,
      expenses,
    };
  }
}
