import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportsPage from './ReportsPage';

const mockReportsApi = {
  fetchInventoryReport: jest.fn(),
  fetchLowStockReport: jest.fn(),
  fetchSalesReport: jest.fn(),
  fetchPurchasesReport: jest.fn(),
  fetchExpensesReport: jest.fn(),
  fetchProfitSummary: jest.fn(),
  fetchFastMovingReport: jest.fn(),
  fetchSlowMovingReport: jest.fn(),
};

const mockAnalyticsApi = {
  fetchSalesTrend: jest.fn(),
  fetchExpenseTrend: jest.fn(),
  fetchProfitTrend: jest.fn(),
  fetchInventoryCategoryMix: jest.fn(),
  fetchProductMovers: jest.fn(),
  fetchPurchaseStatusBreakdown: jest.fn(),
};

jest.mock('../api/reports', () => ({
  fetchInventoryReport: (...args: unknown[]) => mockReportsApi.fetchInventoryReport(...args),
  fetchLowStockReport: (...args: unknown[]) => mockReportsApi.fetchLowStockReport(...args),
  fetchSalesReport: (...args: unknown[]) => mockReportsApi.fetchSalesReport(...args),
  fetchPurchasesReport: (...args: unknown[]) => mockReportsApi.fetchPurchasesReport(...args),
  fetchExpensesReport: (...args: unknown[]) => mockReportsApi.fetchExpensesReport(...args),
  fetchProfitSummary: (...args: unknown[]) => mockReportsApi.fetchProfitSummary(...args),
  fetchFastMovingReport: (...args: unknown[]) => mockReportsApi.fetchFastMovingReport(...args),
  fetchSlowMovingReport: (...args: unknown[]) => mockReportsApi.fetchSlowMovingReport(...args),
}));

jest.mock('../api/analytics', () => ({
  fetchSalesTrend: (...args: unknown[]) => mockAnalyticsApi.fetchSalesTrend(...args),
  fetchExpenseTrend: (...args: unknown[]) => mockAnalyticsApi.fetchExpenseTrend(...args),
  fetchProfitTrend: (...args: unknown[]) => mockAnalyticsApi.fetchProfitTrend(...args),
  fetchInventoryCategoryMix: (...args: unknown[]) => mockAnalyticsApi.fetchInventoryCategoryMix(...args),
  fetchProductMovers: (...args: unknown[]) => mockAnalyticsApi.fetchProductMovers(...args),
  fetchPurchaseStatusBreakdown: (...args: unknown[]) => mockAnalyticsApi.fetchPurchaseStatusBreakdown(...args),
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
    onPointClick?: (name: string) => void,
  ) => ({
    kind: 'pie',
    title,
    data,
    onPointClick,
  }),
  buildColumnChartOptions: (
    title: string,
    categories: string[],
    series: Array<{ name: string; data: number[] }>,
    _valueMode?: string,
    onPointClick?: (name: string) => void,
  ) => ({
    kind: 'column',
    title,
    categories,
    series,
    onPointClick,
  }),
  ChartCard: ({
    title,
    isLoading,
    options,
    insights,
  }: {
    title: string;
    isLoading?: boolean;
    options?: {
      kind: string;
      data?: Array<{ name: string }>;
      categories?: string[];
      onPointClick?: (name: string) => void;
    };
    insights?: string[];
  }) => (
    <section data-testid={`chart-${title}`}>
      <h3>{title}</h3>
      {isLoading ? <div>Loading {title}</div> : null}
      {!isLoading && options ? <div>{options.kind} chart ready</div> : null}
      {!isLoading && options?.onPointClick ? (
        <button
          type="button"
          onClick={() =>
            options.onPointClick?.(options.data?.[0]?.name || options.categories?.[0] || '')
          }
        >
          Drilldown {title}
        </button>
      ) : null}
      {insights?.map((insight) => (
        <span key={insight}>{insight}</span>
      ))}
    </section>
  ),
}));

const trendFixture = {
  labels: ['Week 1', 'Week 2'],
  series: [{ name: 'Total', data: [3000, 4000] }],
  comparison: {
    currentTotal: 7000,
    previousTotal: 5000,
    delta: 2000,
    deltaPercent: 40,
  },
};

describe('ReportsPage', () => {
  beforeEach(() => {
    Object.values(mockReportsApi).forEach((mockFn) => mockFn.mockReset());
    Object.values(mockAnalyticsApi).forEach((mockFn) => mockFn.mockReset());

    mockReportsApi.fetchInventoryReport.mockResolvedValue({
      totalProducts: 2,
      totalUnits: 40,
      inventoryValue: 18000,
      products: [],
    });
    mockReportsApi.fetchLowStockReport.mockResolvedValue({
      count: 2,
      products: [
        {
          id: 1,
          name: 'Pipe Wrench',
          sku: 'PIPE-001',
          quantity: 3,
          reorderLevel: 5,
          category: 'Plumbing',
        },
        {
          id: 2,
          name: 'Electrical Tape',
          sku: 'ELEC-010',
          quantity: 2,
          reorderLevel: 6,
          category: 'Electrical',
        },
      ],
    });
    mockReportsApi.fetchSalesReport.mockResolvedValue({
      totalSales: 22000,
      totalTransactions: 12,
      sales: [],
    });
    mockReportsApi.fetchPurchasesReport.mockResolvedValue({
      totalPurchases: 9000,
      totalOrders: 5,
      purchases: [],
    });
    mockReportsApi.fetchExpensesReport.mockResolvedValue({
      totalExpenses: 4000,
      totalEntries: 3,
      expenses: [],
    });
    mockReportsApi.fetchProfitSummary.mockResolvedValue({
      totalSales: 22000,
      totalExpenses: 4000,
      profit: 18000,
    });
    mockReportsApi.fetchFastMovingReport.mockResolvedValue([
      { productId: 1, name: 'Hammer Drill', quantitySold: 9 },
      { productId: 2, name: 'Tape Measure', quantitySold: 6 },
    ]);
    mockReportsApi.fetchSlowMovingReport.mockResolvedValue([
      { productId: 3, name: 'Hammer Drill', quantitySold: 1 },
      { productId: 4, name: 'Caulk Gun', quantitySold: 1 },
    ]);

    mockAnalyticsApi.fetchSalesTrend.mockResolvedValue(trendFixture);
    mockAnalyticsApi.fetchExpenseTrend.mockResolvedValue(trendFixture);
    mockAnalyticsApi.fetchProfitTrend.mockResolvedValue(trendFixture);
    mockAnalyticsApi.fetchInventoryCategoryMix.mockResolvedValue([
      { name: 'Plumbing', y: 1 },
      { name: 'Electrical', y: 1 },
    ]);
    mockAnalyticsApi.fetchProductMovers.mockResolvedValue({
      fastMoving: [
        { name: 'Hammer Drill', quantitySold: 9 },
        { name: 'Tape Measure', quantitySold: 6 },
      ],
      slowMoving: [
        { name: 'Hammer Drill', quantitySold: 1 },
        { name: 'Caulk Gun', quantitySold: 1 },
      ],
    });
    mockAnalyticsApi.fetchPurchaseStatusBreakdown.mockResolvedValue([
      { name: 'Pending', y: 5 },
    ]);
  });

  it('applies chart drilldown to mover and category tables', async () => {
    render(<ReportsPage />);

    expect(await screen.findAllByText('Hammer Drill')).toHaveLength(2);
    expect(screen.getByText('Caulk Gun')).toBeInTheDocument();
    expect(screen.getByText('Pipe Wrench')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Drilldown Fast vs Slow Movers' }));

    expect(screen.getByText(/Mover drilldown: Hammer Drill/)).toBeInTheDocument();
    expect(screen.queryByText('Tape Measure')).not.toBeInTheDocument();
    expect(screen.queryByText('Caulk Gun')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Drilldown Inventory Category Mix' }));

    expect(screen.getByText(/Category drilldown: Plumbing/)).toBeInTheDocument();
    expect(screen.getByText('Pipe Wrench')).toBeInTheDocument();
    expect(screen.queryByText('Electrical Tape')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /clear drilldown/i }));

    expect(screen.queryByText(/Mover drilldown:/)).not.toBeInTheDocument();
    expect(screen.getByText('Tape Measure')).toBeInTheDocument();
    expect(screen.getByText('Electrical Tape')).toBeInTheDocument();
  });
});
