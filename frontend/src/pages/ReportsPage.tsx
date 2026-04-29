import React, { useEffect, useMemo, useState } from 'react';
import { FaPesoSign } from 'react-icons/fa6';
import {
  fetchExpenseTrend,
  fetchInventoryCategoryMix,
  fetchProductMovers,
  fetchProfitTrend,
  fetchPurchaseStatusBreakdown,
  fetchSalesTrend,
  PiePoint,
  ProductMoversResponse,
  TrendChartResponse,
} from '../api/analytics';
import {
  ReportFilters,
  fetchExpensesReport,
  fetchFastMovingReport,
  fetchInventoryReport,
  fetchLowStockReport,
  fetchProfitSummary,
  fetchPurchasesReport,
  fetchSalesReport,
  fetchSlowMovingReport,
  ProfitSummary,
} from '../api/reports';
import { ProductCategory } from '../api/products';
import {
  buildColumnChartOptions,
  buildLineChartOptions,
  buildPieChartOptions,
  ChartCard,
} from '../components/charts';
import { DataTable, EmptyState, FilterBar, formatCurrency, LoadingCard, MessageBanner, PageHeader, Pagination, SectionCard, TrendStatCard, renderIcon } from '../components/ui';
import { FiBarChart2, FiPackage, FiPrinter, FiRefreshCw, FiTrendingUp, FiDownload } from 'react-icons/fi';
import { useToast } from '../contexts/ToastContext';
import { buildReportCsv } from '../utils/reportExport';
import { clampPage, PAGE_SIZE, paginateItems } from '../utils/pagination';

interface AnalyticsFilters extends ReportFilters {
  granularity?: 'daily' | 'weekly' | 'monthly';
}

const defaultFilters: AnalyticsFilters = {
  from: '',
  to: '',
  category: '',
  limit: 5,
  granularity: 'weekly',
};

const getApiErrorMessage = (err: unknown, fallback: string) => {
  const message = (err as any)?.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }

  return fallback;
};

const ReportsPage: React.FC = () => {
  const [profit, setProfit] = useState<ProfitSummary | null>(null);
  const [inventory, setInventory] = useState<any>(null);
  const [lowStock, setLowStock] = useState<any>(null);
  const [sales, setSales] = useState<any>(null);
  const [expenses, setExpenses] = useState<any>(null);
  const [fastMoving, setFastMoving] = useState<any[]>([]);
  const [slowMoving, setSlowMoving] = useState<any[]>([]);
  const [salesTrend, setSalesTrend] = useState<TrendChartResponse | null>(null);
  const [expenseTrend, setExpenseTrend] = useState<TrendChartResponse | null>(null);
  const [profitTrend, setProfitTrend] = useState<TrendChartResponse | null>(null);
  const [categoryMix, setCategoryMix] = useState<PiePoint[]>([]);
  const [moversChart, setMoversChart] = useState<ProductMoversResponse | null>(null);
  const [purchaseStatus, setPurchaseStatus] = useState<PiePoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<AnalyticsFilters>(defaultFilters);
  const [selectedMover, setSelectedMover] = useState('');
  const [selectedCategoryDrilldown, setSelectedCategoryDrilldown] = useState('');
  const [fastPage, setFastPage] = useState(1);
  const [slowPage, setSlowPage] = useState(1);
  const [lowStockPage, setLowStockPage] = useState(1);
  const { showToast } = useToast();

  const moverCategories = Array.from(
    new Set([
      ...(moversChart?.fastMoving.map((item) => item.name) || []),
      ...(moversChart?.slowMoving.map((item) => item.name) || []),
    ]),
  );

  const exportReport = () => {
    const csv = buildReportCsv({
      inventoryValue: inventory?.inventoryValue ?? 0,
      salesTotal: sales?.totalSales ?? 0,
      expensesTotal: expenses?.totalExpenses ?? 0,
      profit: profit?.profit ?? 0,
      lowStockProducts: lowStock?.products || [],
      fastMoving,
      slowMoving,
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stockwise-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredFastMoving = selectedMover
    ? fastMoving.filter((item) => item.name === selectedMover)
    : fastMoving;
  const filteredSlowMoving = selectedMover
    ? slowMoving.filter((item) => item.name === selectedMover)
    : slowMoving;
  const filteredLowStockProducts = (lowStock?.products || []).filter((product: any) =>
    selectedCategoryDrilldown ? product.category === selectedCategoryDrilldown : true,
  );
  const pagedFastMoving = useMemo(
    () => paginateItems(filteredFastMoving, clampPage(fastPage, filteredFastMoving.length), PAGE_SIZE),
    [fastPage, filteredFastMoving],
  );
  const pagedSlowMoving = useMemo(
    () => paginateItems(filteredSlowMoving, clampPage(slowPage, filteredSlowMoving.length), PAGE_SIZE),
    [filteredSlowMoving, slowPage],
  );
  const pagedLowStock = useMemo(
    () => paginateItems(filteredLowStockProducts, clampPage(lowStockPage, filteredLowStockProducts.length), PAGE_SIZE),
    [filteredLowStockProducts, lowStockPage],
  );

  const loadReports = async (nextFilters: AnalyticsFilters = filters) => {
    setIsLoading(true);
    try {
      const [
        inventoryData,
        lowStockData,
        salesData,
        ,
        expenseData,
        profitData,
        fast,
        slow,
        salesTrendData,
        expenseTrendData,
        profitTrendData,
        categoryMixData,
        moversData,
        purchaseStatusData,
      ] = await Promise.all([
        fetchInventoryReport(nextFilters),
        fetchLowStockReport(nextFilters),
        fetchSalesReport(nextFilters),
        fetchPurchasesReport(nextFilters),
        fetchExpensesReport(nextFilters),
        fetchProfitSummary(nextFilters),
        fetchFastMovingReport(nextFilters),
        fetchSlowMovingReport(nextFilters),
        fetchSalesTrend(nextFilters),
        fetchExpenseTrend(nextFilters),
        fetchProfitTrend(nextFilters),
        fetchInventoryCategoryMix(nextFilters),
        fetchProductMovers(nextFilters),
        fetchPurchaseStatusBreakdown(nextFilters),
      ]);

      setInventory(inventoryData);
      setLowStock(lowStockData);
      setSales(salesData);
      setExpenses(expenseData);
      setProfit(profitData);
      setFastMoving(fast);
      setSlowMoving(slow);
      setSalesTrend(salesTrendData);
      setExpenseTrend(expenseTrendData);
      setProfitTrend(profitTrendData);
      setCategoryMix(categoryMixData);
      setMoversChart(moversData);
      setPurchaseStatus(purchaseStatusData);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load reports'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports(defaultFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setFastPage(1);
    setSlowPage(1);
    setLowStockPage(1);
  }, [selectedMover, selectedCategoryDrilldown, filters]);

  return (
    <div className="page-stack">
      <PageHeader
        title="Reports"
        subtitle="Review operational health across inventory, sales, procurement, and profitability."
        action={
          <div className="split-actions">
            <button className="button button--ghost" onClick={() => window.print()}>
              {renderIcon(FiPrinter)}
              Print
            </button>
            <button className="button" onClick={exportReport}>
              {renderIcon(FiDownload)}
              Export CSV
            </button>
          </div>
        }
      />
      {selectedMover || selectedCategoryDrilldown ? (
        <MessageBanner tone="info">
          {selectedMover ? `Mover drilldown: ${selectedMover}. ` : ''}
          {selectedCategoryDrilldown ? `Category drilldown: ${selectedCategoryDrilldown}. ` : ''}
          <button
            className="button button--ghost"
            onClick={() => {
              setSelectedMover('');
              setSelectedCategoryDrilldown('');
            }}
            type="button"
          >
            Clear Drilldown
          </button>
        </MessageBanner>
      ) : null}

      <div className="analytics-hero">
        <div className="analytics-panel">
          <p className="analytics-panel__eyebrow">Analytics Workspace</p>
          <h2>Filtered operational intelligence for sales, costs, stock mix, and procurement flow.</h2>
          <p className="analytics-panel__lead">
            Apply one date range, category scope, and ranking depth, then inspect the system from trend, mix, and
            mover perspectives before dropping into the detail tables below.
          </p>
          <div className="analytics-panel__stats">
            <div className="analytics-panel__stat">
              <span>Trend Granularity</span>
              <strong>{filters.granularity || 'weekly'}</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Category Scope</span>
              <strong>{filters.category || 'All'}</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Ranking Depth</span>
              <strong>{filters.limit || 5} items</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Window</span>
              <strong>{filters.from || filters.to ? 'Custom' : 'Rolling'}</strong>
            </div>
          </div>
        </div>

        <div className="analytics-side-grid">
          <TrendStatCard icon={FiPackage} title="Inventory Value" value={formatCurrency(inventory?.inventoryValue ?? 0)} trendLabel="Inventory" hint="Total value across tracked products" />
          <TrendStatCard icon={FiTrendingUp} title="Sales Total" value={formatCurrency(sales?.totalSales ?? 0)} tone="success" trendLabel="Revenue" trendTone="success" hint="Gross sales for the current filter set" />
          <TrendStatCard icon={FaPesoSign} title="Expenses Total" value={formatCurrency(expenses?.totalExpenses ?? 0)} tone="danger" trendLabel="Cost" trendTone="danger" hint="Expenses captured inside the selected period" />
          <TrendStatCard icon={FaPesoSign} title="Profit" value={formatCurrency(profit?.profit ?? 0)} tone="warning" trendLabel="Margin View" trendTone="warning" hint="Sales less expenses from the same filter window" />
        </div>
      </div>

      <SectionCard title="Report Filters" subtitle="Apply a shared date range and category to the reporting summaries below.">
        <FilterBar>
          <input
            type="date"
            value={filters.from || ''}
            onChange={(e) => setFilters((current) => ({ ...current, from: e.target.value }))}
            title="From date"
          />
          <input
            type="date"
            value={filters.to || ''}
            onChange={(e) => setFilters((current) => ({ ...current, to: e.target.value }))}
            title="To date"
          />
          <select
            value={filters.category || ''}
            onChange={(e) => setFilters((current) => ({ ...current, category: e.target.value }))}
            title="Category"
          >
            <option value="">All categories</option>
            {Object.values(ProductCategory).map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            value={filters.limit || 5}
            onChange={(e) => setFilters((current) => ({ ...current, limit: Number(e.target.value) }))}
            title="Ranking limit"
          >
            <option value={5}>Top 5</option>
            <option value={10}>Top 10</option>
          </select>
          <select
            value={filters.granularity || 'weekly'}
            onChange={(e) =>
              setFilters((current) => ({
                ...current,
                granularity: e.target.value as AnalyticsFilters['granularity'],
              }))
            }
            title="Trend granularity"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <div className="filter-bar__actions">
            <button className="button" onClick={() => loadReports()}>
              {renderIcon(FiRefreshCw)}
              Apply Filters
            </button>
            <button
              className="button button--ghost"
              onClick={() => {
                setFilters(defaultFilters);
                loadReports(defaultFilters);
              }}
            >
              Reset
            </button>
          </div>
        </FilterBar>
      </SectionCard>

      <div className="analytics-grid">
        <ChartCard
          title="Sales Trend"
          subtitle="Chart-ready revenue history for the selected date window."
          isLoading={isLoading}
          insights={[
            `${sales?.totalTransactions ?? 0} transactions in filter set`,
            `${salesTrend?.comparison.deltaPercent ?? 0}% vs previous window`,
          ]}
          options={
            salesTrend?.labels.length
              ? buildLineChartOptions('Sales Trend', salesTrend.labels, salesTrend.series, 'currency')
              : undefined
          }
        />
        <ChartCard
          title="Expense Trend"
          subtitle="Expense totals plotted against the shared report filters."
          isLoading={isLoading}
          insights={[
            `${expenses?.totalEntries ?? 0} expense entries`,
            `${expenseTrend?.comparison.deltaPercent ?? 0}% vs previous window`,
          ]}
          options={
            expenseTrend?.labels.length
              ? buildLineChartOptions('Expense Trend', expenseTrend.labels, expenseTrend.series, 'currency')
              : undefined
          }
        />
        <ChartCard
          title="Profit Trend"
          subtitle="Profit derived from sales minus expenses across the selected interval."
          isLoading={isLoading}
          insights={[
            `${formatCurrency(profit?.profit ?? 0)} total profit`,
            `${profitTrend?.comparison.deltaPercent ?? 0}% vs previous window`,
          ]}
          options={
            profitTrend?.labels.length
              ? buildLineChartOptions('Profit Trend', profitTrend.labels, profitTrend.series, 'currency')
              : undefined
          }
        />
        <ChartCard
          title="Inventory Category Mix"
          subtitle="Category distribution across the current catalog."
          isLoading={isLoading}
          insights={[
            `${inventory?.totalProducts ?? 0} products counted`,
            'Legend toggles categories without changing the table data',
          ]}
          options={
            categoryMix.length
              ? buildPieChartOptions(
                  'Inventory Category Mix',
                  'Products',
                  categoryMix,
                  setSelectedCategoryDrilldown,
                )
              : undefined
          }
        />
        <ChartCard
          title="Fast vs Slow Movers"
          subtitle="Top and bottom product movement rankings for the selected filter set."
          isLoading={isLoading}
          insights={[
            `${filters.limit || 5} products per ranking band`,
            'Legend lets you isolate fast or slow movers',
          ]}
          options={
            moversChart
              ? buildColumnChartOptions('Fast vs Slow Movers', moverCategories, [
                  {
                    name: 'Fast Moving',
                    data: moverCategories.map((category) => {
                      const match = moversChart.fastMoving.find((item) => item.name === category);
                      return match ? match.quantitySold : 0;
                    }),
                  },
                  {
                    name: 'Slow Moving',
                    data: moverCategories.map((category) => {
                      const match = moversChart.slowMoving.find((slowItem) => slowItem.name === category);
                      return match ? match.quantitySold : 0;
                    }),
                  },
                ], 'count', setSelectedMover)
              : undefined
          }
        />
        <ChartCard
          title="Purchase Status Breakdown"
          subtitle="Procurement workflow by status."
          isLoading={isLoading}
          insights={[
            `${purchaseStatus.reduce((sum, item) => sum + item.y, 0)} orders in scope`,
            'Compare with low-stock and supplier activity below',
          ]}
          options={
            purchaseStatus.length
              ? buildPieChartOptions('Purchase Status Breakdown', 'Orders', purchaseStatus)
              : undefined
          }
        />
      </div>

      <div className="two-column-grid">
        <SectionCard title="Fast Moving Items" subtitle="Top-selling items by quantity sold.">
          {isLoading ? (
            <LoadingCard lines={4} />
          ) : filteredFastMoving.length ? (
            <>
              <DataTable headers={['Product', 'Units Sold']}>
                {pagedFastMoving.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.name}</td>
                    <td>{item.quantitySold}</td>
                  </tr>
                ))}
              </DataTable>
              <Pagination
                page={clampPage(fastPage, filteredFastMoving.length)}
                pageSize={PAGE_SIZE}
                totalItems={filteredFastMoving.length}
                onPageChange={setFastPage}
                label="fast-moving items"
              />
            </>
          ) : (
            <EmptyState
              title="No fast movers for this filter"
              description="Try expanding the date range or removing the category filter."
              icon={FiTrendingUp}
            />
          )}
        </SectionCard>
        <SectionCard title="Slow Moving Items" subtitle="Lowest-selling items by quantity sold.">
          {isLoading ? (
            <LoadingCard lines={4} />
          ) : filteredSlowMoving.length ? (
            <>
              <DataTable headers={['Product', 'Units Sold']}>
                {pagedSlowMoving.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.name}</td>
                    <td>{item.quantitySold}</td>
                  </tr>
                ))}
              </DataTable>
              <Pagination
                page={clampPage(slowPage, filteredSlowMoving.length)}
                pageSize={PAGE_SIZE}
                totalItems={filteredSlowMoving.length}
                onPageChange={setSlowPage}
                label="slow-moving items"
              />
            </>
          ) : (
            <EmptyState
              title="No slow movers for this filter"
              description="Try widening the ranking or date window to compare more products."
              icon={FiBarChart2}
            />
          )}
        </SectionCard>
      </div>

      <SectionCard title="Low Stock Report" subtitle="Products at or below their reorder level.">
        {isLoading ? (
          <LoadingCard lines={5} />
        ) : filteredLowStockProducts.length ? (
          <>
            <DataTable headers={['Product', 'SKU', 'Quantity', 'Reorder Level']}>
              {pagedLowStock.map((product: any) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.sku}</td>
                  <td>{product.quantity}</td>
                  <td>{product.reorderLevel}</td>
                </tr>
              ))}
            </DataTable>
            <Pagination
              page={clampPage(lowStockPage, filteredLowStockProducts.length)}
              pageSize={PAGE_SIZE}
              totalItems={filteredLowStockProducts.length}
              onPageChange={setLowStockPage}
              label="low-stock products"
            />
          </>
        ) : (
          <EmptyState
            title="No low-stock items"
            description="The current filter set does not return any products at or below reorder level."
            icon={FiPackage}
          />
        )}
      </SectionCard>
    </div>
  );
};

export default ReportsPage;
