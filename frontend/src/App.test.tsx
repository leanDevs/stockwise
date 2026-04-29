import { roleLabel } from './components/ui';

test('formats inventory staff role labels', () => {
  expect(roleLabel('inventory_staff')).toBe('Inventory Staff');
});
