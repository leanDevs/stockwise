import React from 'react';
import { render, screen } from '@testing-library/react';
import ProtectedRoute from './ProtectedRoute';

const mockUseAuth = jest.fn();

jest.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('react-router-dom', () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
}), { virtual: true });

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('renders children for allowed roles', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, username: 'inventory', role: 'inventory_staff' },
      isLoading: false,
      roleHomePath: '/inventory',
    });

    render(
      <ProtectedRoute allowedRoles={['inventory_staff']}>
        <div>Inventory Screen</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText('Inventory Screen')).toBeInTheDocument();
  });

  it('redirects unauthorized roles to their home path', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 2, username: 'cashier', role: 'cashier' },
      isLoading: false,
      roleHomePath: '/sales',
    });

    render(
      <ProtectedRoute allowedRoles={['admin']}>
        <div>Admin Screen</div>
      </ProtectedRoute>,
    );

    expect(screen.getByTestId('navigate')).toHaveTextContent('/sales');
  });
});
