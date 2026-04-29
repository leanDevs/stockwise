import React from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import 'highcharts/modules/exporting';
import 'highcharts/modules/export-data';
import 'highcharts/modules/accessibility';
import { FiBarChart2 } from 'react-icons/fi';
import { EmptyState, LoadingCard, SectionCard } from './ui';

const palette = ['#b8652b', '#1f7a4f', '#2563eb', '#d97706', '#b42318', '#6b7280'];
type ValueMode = 'currency' | 'count';
type TooltipContext = Highcharts.Point & {
  points?: Highcharts.Point[];
  x?: string | number;
};
type AxisLabelContext = {
  value: string | number;
};

const formatValue = (value: number, mode: ValueMode) =>
  mode === 'currency'
    ? new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: 'PHP',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value || 0)
    : new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 0,
      }).format(value || 0);

const buildSharedTooltip = (mode: ValueMode): Highcharts.TooltipOptions => ({
  shared: true,
  useHTML: true,
  formatter: function (this: TooltipContext): string {
    const points = this.points || [];
    const header = `<div class="chart-tooltip__header">${this.x || ''}</div>`;
    const rows = points
      .map(
        (point: Highcharts.Point) => `
          <div class="chart-tooltip__row">
            <span class="chart-tooltip__series">
              <span class="chart-tooltip__dot" style="background:${String(point.color || '#b8652b')}"></span>
              ${point.series.name}
            </span>
            <strong>${formatValue(Number(point.y || 0), mode)}</strong>
          </div>`,
      )
      .join('');
    return `<div class="chart-tooltip">${header}${rows}</div>`;
  },
});

Highcharts.setOptions({
  chart: {
    backgroundColor: 'transparent',
    style: {
      fontFamily: 'Georgia, Times New Roman, serif',
    },
  },
  colors: palette,
  title: { style: { color: '#1c1b19', fontWeight: '700' } },
  subtitle: { style: { color: '#665f55' } },
  xAxis: {
    lineColor: '#d9cfbf',
    tickColor: '#d9cfbf',
    labels: { style: { color: '#665f55' } },
  },
  yAxis: {
    gridLineColor: 'rgba(47, 58, 68, 0.12)',
    title: { style: { color: '#665f55' } },
    labels: { style: { color: '#665f55' } },
  },
  legend: {
    itemStyle: { color: '#2f3a44' },
    itemHoverStyle: { color: '#8d4f1f' },
    itemHiddenStyle: { color: '#9f9689' },
    symbolRadius: 999,
  },
  tooltip: {
    backgroundColor: 'rgba(28, 27, 25, 0.92)',
    borderColor: '#8d4f1f',
    style: { color: '#fbf8f2' },
  },
  exporting: {
    enabled: true,
    buttons: {
      contextButton: {
        theme: {
          fill: '#fbf8f2',
          stroke: '#d9cfbf',
        },
      },
    },
  },
});

export const buildLineChartOptions = (
  title: string,
  categories: string[],
  series: Array<{ name: string; data: number[] }>,
  valueMode: ValueMode = 'currency',
): Highcharts.Options => ({
  title: { text: title },
  credits: { enabled: false },
  legend: {
    enabled: series.length > 1,
    align: 'left',
    verticalAlign: 'top',
  },
  xAxis: { categories },
  yAxis: {
    title: { text: undefined },
    labels: {
      formatter: function (this: AxisLabelContext): string {
        return formatValue(Number(this.value), valueMode);
      },
    },
  },
  tooltip: buildSharedTooltip(valueMode),
  plotOptions: {
    series: {
      marker: { enabled: false },
      lineWidth: 3,
      states: {
        inactive: {
          opacity: 0.24,
        },
      },
    },
  },
  series: series as Highcharts.SeriesOptionsType[],
});

export const buildColumnChartOptions = (
  title: string,
  categories: string[],
  series: Array<{ name: string; data: number[] }>,
  valueMode: ValueMode = 'count',
  onPointClick?: (name: string) => void,
): Highcharts.Options => ({
  chart: { type: 'column', backgroundColor: 'transparent' },
  title: { text: title },
  credits: { enabled: false },
  legend: {
    enabled: series.length > 1,
    align: 'left',
    verticalAlign: 'top',
  },
  xAxis: { categories },
  yAxis: {
    title: { text: undefined },
    labels: {
      formatter: function (this: AxisLabelContext): string {
        return formatValue(Number(this.value), valueMode);
      },
    },
  },
  tooltip: buildSharedTooltip(valueMode),
  plotOptions: {
    column: {
      borderRadius: 8,
      pointPadding: 0.12,
      groupPadding: 0.18,
    },
    series: onPointClick
      ? {
          cursor: 'pointer',
          point: {
            events: {
              click: function (this: Highcharts.Point): void {
                onPointClick(String(this.category ?? this.name ?? ''));
              },
            },
          },
        }
      : undefined,
  },
  series: series as Highcharts.SeriesOptionsType[],
});

export const buildPieChartOptions = (
  title: string,
  seriesName: string,
  data: Array<{ name: string; y: number }>,
  onPointClick?: (name: string) => void,
): Highcharts.Options => ({
  chart: { type: 'pie', backgroundColor: 'transparent' },
  title: { text: title },
  credits: { enabled: false },
  tooltip: {
    useHTML: true,
    pointFormatter: function (this: Highcharts.Point): string {
      return `<div class="chart-tooltip__row"><span class="chart-tooltip__series">${this.name}</span><strong>${formatValue(Number(this.y || 0), 'count')}</strong></div>`;
    },
  },
  plotOptions: {
    pie: {
      innerSize: '58%',
      allowPointSelect: true,
      cursor: onPointClick ? 'pointer' : 'default',
      dataLabels: {
        enabled: true,
        format: '{point.name}',
      },
      point: onPointClick
        ? {
            events: {
              click: function (this: Highcharts.Point): void {
                onPointClick(this.name);
              },
            },
          }
        : undefined,
      showInLegend: true,
    },
  },
  legend: {
    enabled: true,
    align: 'left',
    verticalAlign: 'bottom',
    layout: 'horizontal',
  },
  series: [
    {
      type: 'pie',
      name: seriesName,
      data,
    },
  ] as Highcharts.SeriesOptionsType[],
});

export const ChartCard: React.FC<{
  title: string;
  subtitle?: string;
  options?: Highcharts.Options;
  isLoading?: boolean;
  insights?: string[];
  emptyTitle?: string;
  emptyDescription?: string;
}> = ({
  title,
  subtitle,
  options,
  isLoading = false,
  insights,
  emptyTitle = 'No analytics yet',
  emptyDescription = 'Data will appear here once records match the current filters.',
}) => (
  <SectionCard title={title} subtitle={subtitle}>
    {isLoading ? (
      <LoadingCard chart lines={2} />
    ) : options ? (
      <div className="chart-shell">
        <HighchartsReact highcharts={Highcharts} options={options} />
      </div>
    ) : (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={FiBarChart2}
      />
    )}
    {!isLoading && insights?.length ? (
      <div className="chart-insights">
        {insights.map((insight) => (
          <span key={insight} className="chart-insights__tag">
            {insight}
          </span>
        ))}
      </div>
    ) : null}
  </SectionCard>
);
