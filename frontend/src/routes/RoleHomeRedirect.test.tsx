import React from 'react';
import { render, screen } from '@testing-library/react';
import RoleHomeRedirect from './RoleHomeRedirect';

const mockUseAuth = jest.fn();

jest.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock(
  'react-router-dom',
  () => ({
    Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
  }),
  { virtual: true },
);

describe('RoleHomeRedirect', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('redirects cashiers to sales', () => {
    mockUseAuth.mockReturnValue({
      roleHomePath: '/sales',
    });

    render(<RoleHomeRedirect />);

    expect(screen.getByTestId('navigate')).toHaveTextContent('/sales');
  });

  it('redirects inventory staff to inventory', () => {
    mockUseAuth.mockReturnValue({
      roleHomePath: '/inventory',
    });

    render(<RoleHomeRedirect />);

    expect(screen.getByTestId('navigate')).toHaveTextContent('/inventory');
  });
});
