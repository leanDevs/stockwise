import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppShell from './AppShell';

const mockUseAuth = jest.fn();
const mockFetchNotifications = jest.fn();

jest.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../api/notifications', () => ({
  fetchNotifications: () => mockFetchNotifications(),
}));

jest.mock('react-router-dom', () => ({
  NavLink: ({ children, className }: { children: React.ReactNode; className?: string | ((props: { isActive: boolean }) => string) }) => (
    <a className={typeof className === 'function' ? className({ isActive: false }) : className}>{children}</a>
  ),
  Outlet: () => <div data-testid="outlet" />,
  useLocation: () => ({ pathname: '/admin' }),
}), { virtual: true });

describe('AppShell', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, username: 'admin', fullName: 'Store Administrator', role: 'admin' },
      logout: jest.fn(),
    });
    mockFetchNotifications.mockResolvedValue([]);
  });

  it('toggles the sidebar from the burger control', async () => {
    const { container } = render(<AppShell />);
    const shell = container.querySelector('.app-shell');

    await waitFor(() => expect(mockFetchNotifications).toHaveBeenCalled());

    expect(shell).not.toHaveClass('app-shell--sidebar-closed');

    await userEvent.click(screen.getByRole('button', { name: /toggle navigation/i }));
    expect(shell).toHaveClass('app-shell--sidebar-closed');

    await userEvent.click(screen.getByRole('button', { name: /toggle navigation/i }));
    expect(shell).not.toHaveClass('app-shell--sidebar-closed');
  });
});
