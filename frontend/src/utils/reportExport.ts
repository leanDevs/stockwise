export interface ReportExportData {
  inventoryValue: number;
  salesTotal: number;
  expensesTotal: number;
  profit: number;
  lowStockProducts: Array<{
    name: string;
    sku: string;
    quantity: number;
    reorderLevel: number;
  }>;
  fastMoving: Array<{ name: string; quantitySold: number }>;
  slowMoving: Array<{ name: string; quantitySold: number }>;
}

export const buildReportCsv = (data: ReportExportData) => {
  const sections: string[][] = [
    ['Metric', 'Value'],
    ['Inventory Value', String(data.inventoryValue)],
    ['Sales Total', String(data.salesTotal)],
    ['Expenses Total', String(data.expensesTotal)],
    ['Profit', String(data.profit)],
    [],
    ['Low Stock Report'],
    ['Product', 'SKU', 'Quantity', 'Reorder Level'],
    ...data.lowStockProducts.map((product) => [
      product.name,
      product.sku,
      String(product.quantity),
      String(product.reorderLevel),
    ]),
    [],
    ['Fast Moving Items'],
    ['Product', 'Units Sold'],
    ...data.fastMoving.map((item) => [item.name, String(item.quantitySold)]),
    [],
    ['Slow Moving Items'],
    ['Product', 'Units Sold'],
    ...data.slowMoving.map((item) => [item.name, String(item.quantitySold)]),
  ];

  return sections
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
};
