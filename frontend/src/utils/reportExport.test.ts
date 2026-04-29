import { buildReportCsv } from './reportExport';

test('buildReportCsv includes key report sections', () => {
  const csv = buildReportCsv({
    inventoryValue: 100,
    salesTotal: 200,
    expensesTotal: 50,
    profit: 150,
    lowStockProducts: [
      { name: 'Hammer', sku: 'HAM-1', quantity: 2, reorderLevel: 5 },
    ],
    fastMoving: [{ name: 'Drill', quantitySold: 8 }],
    slowMoving: [{ name: 'Pipe', quantitySold: 1 }],
  });

  expect(csv).toContain('"Inventory Value","100"');
  expect(csv).toContain('"Hammer","HAM-1","2","5"');
  expect(csv).toContain('"Drill","8"');
  expect(csv).toContain('"Pipe","1"');
});
