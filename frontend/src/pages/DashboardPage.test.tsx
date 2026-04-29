import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import DashboardPage from './DashboardPage';

const mockFetchDashboardSummary = jest.fn();
const mockFetchDashboardActivity = jest.fn();
const mockFetchSalesTrend = jest.fn();
const mockFetchExpenseTrend = jest.fn();
const mockFetchProfitTrend = jest.fn();
const mockFetchPurchaseStatusBreakdown = jest.fn();

jest.mock('../api/dashboard', () => ({
  fetchDashboardSummary: () => mockFetchDashboardSummary(),
  fetchDashboardActivity: () => mockFetchDashboardActivity(),
}));

jest.mock('../api/analytics', () => ({
  fetchSalesTrend: (...args: unknown[]) => mockFetchSalesTrend(...args),
  fetchExpenseTrend: (...args: unknown[]) => mockFetchExpenseTrend(...args),
  fetchProfitTrend: (...args: unknown[]) => mockFetchProfitTrend(...args),
  fetchPurchaseStatusBreakdown: (...args: unknown[]) => mockFetchPurchaseStatusBreakdown(...args),
}));

jest.mock('../components/charts', () => ({
  buildLineChartOptions: (
    title: string,
    categories: string[],
    series: Array<{ name: string; data: number[] }>,
  ) => ({
    kind: 'line',
    title,
    categories,
    series,
  }),
  buildPieChartOptions: (
    title: string,
    _seriesName: string,
    data: Array<{ name: string; y: number }>,
  ) => ({
    kind: 'pie',
    title,
    data,
  }),
  ChartCard: ({
    title,
    isLoading,
    options,
    insights,
  }: {
    title: string;
    isLoading?: boolean;
    options?: { kind: string };
    insights?: string[];
  }) => (
    <section data-testid={`chart-${title}`}>
      <h3>{title}</h3>
      {isLoading ? <div>Loading {title}</div> : options ? <div>{options.kind} chart ready</div> : <div>No analytics yet</div>}
      {insights?.map((insight) => (
        <span key={insight}>{insight}</span>
      ))}
    </section>
  ),
}));

const summaryFixture = {
  totals: {
    products: 100,
    lowStock: 3,
    outOfStock: 1,
    suppliers: 20,
    todaySales: 12500,
    monthlySales: 54000,
    pendingPurchases: 6,
    monthlyExpenses: 8000,
    unreadNotifications: 4,
  },
  pendingTasks: {
    lowStock: 3,
    outOfStock: 1,
    pendingPurchases: 6,
    unreadNotifications: 4,
  },
};

const activityFixture = {
  recentMovements: [
    {
      id: 1,
      productId: 11,
      quantityChange: -2,
      type: 'sale',
      reason: 'Sold over counter',
      createdAt: '2026-04-20T09:15:00.000Z',
      product: { name: 'Hammer Drill' },
    },
  ],
  recentSales: [],
  recentPurchases: [{ id: 21 }],
  recentNotifications: [{ id: 31 }],
};

const trendFixture = {
  labels: ['Week 1', 'Week 2'],
  series: [{ name: 'Total', data: [1000, 1500] }],
  comparison: {
    currentTotal: 2500,
    previousTotal: 2000,
    delta: 500,
    deltaPercent: 25,
  },
};

describe('DashboardPage', () => {
  beforeEach(() => {
    mockFetchDashboardSummary.mockResolvedValue(summaryFixture);
    mockFetchDashboardActivity.mockResolvedValue(activityFixture);
    mockFetchSalesTrend.mockResolvedValue(trendFixture);
    mockFetchExpenseTrend.mockResolvedValue(trendFixture);
    mockFetchProfitTrend.mockResolvedValue(trendFixture);
    mockFetchPurchaseStatusBreakdown.mockResolvedValue([{ name: 'Pending', y: 6 }]);
  });

  it('renders populated dashboard analytics and activity', async () => {
    render(<DashboardPage />);

    expect(screen.getByText('Operations Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Loading Sales Trend')).toBeInTheDocument();

    expect(await screen.findAllByText('line chart ready')).toHaveLength(3);
    expect(await screen.findByText('pie chart ready')).toBeInTheDocument();
    expect(await screen.findByText('Hammer Drill')).toBeInTheDocument();
    expect(screen.getAllByText(/25% vs previous window/)).toHaveLength(3);
    expect(screen.getByText(/1 recent purchase orders/i)).toBeInTheDocument();
  });

  it('renders an error banner when dashboard loading fails', async () => {
    mockFetchDashboardSummary.mockRejectedValueOnce({
      response: { data: { message: 'Dashboard unavailable' } },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Dashboard unavailable')).toBeInTheDocument();
    });
  });
});
