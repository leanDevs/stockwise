import React, { useEffect, useState } from 'react';
import { FaPesoSign } from 'react-icons/fa6';
import {
  FiAlertTriangle,
  FiArrowUpRight,
  FiBell,
  FiClipboard,
  FiPackage,
  FiShoppingCart,
  FiTruck,
} from 'react-icons/fi';
import {
  fetchExpenseTrend,
  fetchProfitTrend,
  fetchPurchaseStatusBreakdown,
  fetchSalesTrend,
  PiePoint,
  TrendChartResponse,
} from '../api/analytics';
import { DashboardActivity, DashboardSummary, fetchDashboardActivity, fetchDashboardSummary } from '../api/dashboard';
import { buildLineChartOptions, buildPieChartOptions, ChartCard } from '../components/charts';
import { EmptyState, formatCurrency, LoadingCard, PageHeader, renderIcon, SectionCard, StatCard, StatusBadge, TrendStatCard } from '../components/ui';
import { useToast } from '../contexts/ToastContext';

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

const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [activity, setActivity] = useState<DashboardActivity | null>(null);
  const [salesTrend, setSalesTrend] = useState<TrendChartResponse | null>(null);
  const [expenseTrend, setExpenseTrend] = useState<TrendChartResponse | null>(null);
  const [profitTrend, setProfitTrend] = useState<TrendChartResponse | null>(null);
  const [purchaseStatus, setPurchaseStatus] = useState<PiePoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([
      fetchDashboardSummary(),
      fetchDashboardActivity(),
      fetchSalesTrend({ granularity: 'weekly' }),
      fetchExpenseTrend({ granularity: 'weekly' }),
      fetchProfitTrend({ granularity: 'weekly' }),
      fetchPurchaseStatusBreakdown(),
    ])
      .then(([summaryData, activityData, salesTrendData, expenseTrendData, profitTrendData, purchaseStatusData]) => {
        setSummary(summaryData);
        setActivity(activityData);
        setSalesTrend(salesTrendData);
        setExpenseTrend(expenseTrendData);
        setProfitTrend(profitTrendData);
        setPurchaseStatus(purchaseStatusData);
      })
      .catch((err: unknown) => showToast('error', getApiErrorMessage(err, 'Failed to load dashboard data')))
      .finally(() => setIsLoading(false));
  }, [showToast]);

  return (
    <div className="page-stack">
      <PageHeader
        title="Operations Dashboard"
        subtitle="Track stock health, revenue, replenishment, and alerts from one command center."
      />

      <div className="analytics-hero">
        <div className="analytics-panel">
          <p className="analytics-panel__eyebrow">Executive Snapshot</p>
          <h2>Industrial operations, revenue pacing, and stock pressure in one screen.</h2>
          <p className="analytics-panel__lead">
            StockWise now behaves like an operating console: commercial movement up front, procurement pressure on the
            side, and chart-driven context before you drill into modules.
          </p>
          <div className="analytics-panel__stats">
            <div className="analytics-panel__stat">
              <span>Monthly Sales</span>
              <strong>{formatCurrency(summary?.totals.monthlySales ?? 0)}</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Pending Purchase Orders</span>
              <strong>{summary?.totals.pendingPurchases ?? 0}</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Low Stock Pressure</span>
              <strong>{summary?.pendingTasks?.lowStock ?? 0}</strong>
            </div>
            <div className="analytics-panel__stat">
              <span>Unread Alerts</span>
              <strong>{summary?.pendingTasks?.unreadNotifications ?? 0}</strong>
            </div>
          </div>
        </div>

        <div className="analytics-side-grid">
          <TrendStatCard
            icon={FiShoppingCart}
            title="Sales Run Rate"
            value={formatCurrency(summary?.totals.todaySales ?? 0)}
            tone="success"
            trendLabel="Today"
            trendTone="success"
            hint="Daily transaction throughput"
          />
          <TrendStatCard
            icon={FiAlertTriangle}
            title="Stock Exposure"
            value={String(summary?.totals.outOfStock ?? 0)}
            tone="warning"
            trendLabel="Critical"
            trendTone="warning"
            hint="Items with zero inventory"
          />
          <TrendStatCard
            icon={FaPesoSign}
            title="Expense Load"
            value={formatCurrency(summary?.totals.monthlyExpenses ?? 0)}
            tone="danger"
            trendLabel="Month To Date"
            trendTone="danger"
            hint="Operating spend currently logged"
          />
          <TrendStatCard
            icon={FiBell}
            title="Action Queue"
            value={String(summary?.totals.unreadNotifications ?? 0)}
            tone="warning"
            trendLabel="Requires Review"
            trendTone="info"
            hint="Unread backend-driven alerts"
          />
        </div>
      </div>

      <div className="dashboard-stats-grid">
        <StatCard icon={FiPackage} title="Products" value={String(summary?.totals.products ?? 0)} hint="Tracked hardware items" />
        <StatCard icon={FiAlertTriangle} title="Low Stock" value={String(summary?.totals.lowStock ?? 0)} tone="warning" hint="Needs replenishment soon" />
        <StatCard icon={FiShoppingCart} title="Today Sales" value={formatCurrency(summary?.totals.todaySales ?? 0)} tone="success" hint="Daily transaction total" />
        <StatCard icon={FaPesoSign} title="Monthly Expenses" value={formatCurrency(summary?.totals.monthlyExpenses ?? 0)} tone="danger" hint="Operating cost to date" />
        <StatCard icon={FiClipboard} title="Pending POs" value={String(summary?.totals.pendingPurchases ?? 0)} hint="Purchase orders awaiting receipt" />
        <StatCard icon={FiBell} title="Unread Alerts" value={String(summary?.totals.unreadNotifications ?? 0)} tone="warning" hint="Operational reminders" />
      </div>

      <div className="analytics-grid">
        <ChartCard
          title="Sales Trend"
          subtitle="Weekly revenue flow for the current operating window."
          isLoading={isLoading}
          insights={[
            `${formatCurrency(summary?.totals.todaySales ?? 0)} sold today`,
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
          subtitle="Weekly spend pattern across recorded expenses."
          isLoading={isLoading}
          insights={[
            `${formatCurrency(summary?.totals.monthlyExpenses ?? 0)} operating spend`,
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
          subtitle="Sales less operating expenses over time."
          isLoading={isLoading}
          insights={[
            `${formatCurrency((summary?.totals.monthlySales ?? 0) - (summary?.totals.monthlyExpenses ?? 0))} simple month margin`,
            `${profitTrend?.comparison.deltaPercent ?? 0}% vs previous window`,
          ]}
          options={
            profitTrend?.labels.length
              ? buildLineChartOptions('Profit Trend', profitTrend.labels, profitTrend.series, 'currency')
              : undefined
          }
        />
        <ChartCard
          title="Purchase Pipeline"
          subtitle="Current purchase order status mix."
          isLoading={isLoading}
          insights={[
            `${summary?.totals.pendingPurchases ?? 0} purchase orders pending`,
            `${summary?.totals.suppliers ?? 0} suppliers feeding replenishment`,
          ]}
          options={
            purchaseStatus.length
              ? buildPieChartOptions('Purchase Pipeline', 'Orders', purchaseStatus)
              : undefined
          }
        />
      </div>

      <div className="analytics-grid">
        <div className="insight-callout">
          <h3>{formatCurrency(summary?.totals.monthlySales ?? 0)} moved this month</h3>
          <p>
            Revenue pacing stays visible alongside costs and replenishment, so the dashboard doubles as a trading
            console rather than a static summary.
          </p>
          <strong>{summary?.totals.pendingPurchases ?? 0} purchase orders still need action.</strong>
        </div>
        <div className="insight-callout">
          <h3>{summary?.totals.outOfStock ?? 0} products currently out of stock</h3>
          <p>
            Combine low-stock alerts, pending purchase orders, and the notifications feed to decide what gets
            reordered first.
          </p>
          <strong>{summary?.totals.lowStock ?? 0} more items are near their reorder line.</strong>
        </div>
      </div>

      <div className="dashboard-layout">
        <SectionCard title="Recent Stock Activity" subtitle="Latest movement across products">
          {isLoading ? (
            <LoadingCard lines={4} />
          ) : activity?.recentMovements.length ? (
            <div className="activity-list">
              {activity?.recentMovements.map((movement) => (
                <div key={movement.id} className="activity-item">
                  <div>
                    <strong>{movement.product?.name || `Product #${movement.productId}`}</strong>
                    <p>{movement.reason || movement.type}</p>
                  </div>
                  <div className="activity-item__meta">
                    <StatusBadge tone={movement.quantityChange > 0 ? 'success' : 'warning'}>
                      {movement.quantityChange > 0 ? '+' : ''}
                      {movement.quantityChange}
                    </StatusBadge>
                    <small>{new Date(movement.createdAt).toLocaleString()}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No stock movement yet"
              description="Adjustments, purchase receipts, and sales deductions will appear here."
              icon={FiPackage}
            />
          )}
        </SectionCard>

        <SectionCard title="Operations Pulse" subtitle="Sales, purchasing, and alerts">
          {isLoading ? (
            <LoadingCard lines={4} />
          ) : (
            <div className="mini-stack">
              <div className="info-row">
                {renderIcon(FiArrowUpRight)}
                <div>
                  <strong>{formatCurrency(summary?.totals.monthlySales ?? 0)} monthly sales</strong>
                  <p>Use the reports workspace for deeper trend and margin breakdowns.</p>
                </div>
              </div>
              <div className="info-row">
                {renderIcon(FiTruck)}
                <div>
                  <strong>{summary?.totals.suppliers ?? 0} active suppliers</strong>
                  <p>Vendor relationships tracked for replenishment.</p>
                </div>
              </div>
              <div className="info-row">
                {renderIcon(FiClipboard)}
                <div>
                  <strong>{activity?.recentPurchases.length ?? 0} recent purchase orders</strong>
                  <p>Most recent purchasing activity appears here.</p>
                </div>
              </div>
              <div className="info-row">
                {renderIcon(FiBell)}
                <div>
                  <strong>{activity?.recentNotifications.length ?? 0} recent notifications</strong>
                  <p>Read the notifications page for full operational context.</p>
                </div>
              </div>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
};

export default DashboardPage;
