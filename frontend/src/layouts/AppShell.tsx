import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { FaPesoSign } from 'react-icons/fa6';
import {
  FiActivity,
  FiArchive,
  FiBell,
  FiBox,
  FiClipboard,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiShoppingCart,
  FiTruck,
  FiUsers,
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';
import { fetchNotifications } from '../api/notifications';
import { ConfirmDialog, renderIcon, roleLabel } from '../components/ui';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: FiGrid, roles: ['admin', 'cashier', 'inventory_staff'] },
  { to: '/products', label: 'Products', icon: FiBox, roles: ['admin', 'inventory_staff'] },
  { to: '/inventory', label: 'Inventory', icon: FiArchive, roles: ['admin', 'inventory_staff'] },
  { to: '/sales', label: 'Sales', icon: FiShoppingCart, roles: ['admin', 'cashier'] },
  { to: '/suppliers', label: 'Suppliers', icon: FiTruck, roles: ['admin', 'inventory_staff'] },
  { to: '/purchases', label: 'Purchases', icon: FiClipboard, roles: ['admin', 'inventory_staff'] },
  { to: '/expenses', label: 'Expenses', icon: FaPesoSign, roles: ['admin'] },
  { to: '/reports', label: 'Reports', icon: FiActivity, roles: ['admin'] },
  { to: '/notifications', label: 'Notifications', icon: FiBell, roles: ['admin', 'cashier', 'inventory_staff'] },
  { to: '/users', label: 'Users', icon: FiUsers, roles: ['admin'] },
  { to: '/settings', label: 'Settings', icon: FiSettings, roles: ['admin', 'cashier', 'inventory_staff'] },
] as const;

const pageTitleMap: Record<string, { title: string; subtitle: string }> = {
  '/admin': { title: 'Operations Dashboard', subtitle: 'Daily overview of stock, sales, purchasing, and alerts.' },
  '/products': { title: 'Product Catalog', subtitle: 'Maintain hardware inventory items and pricing.' },
  '/products/new': { title: 'New Product', subtitle: 'Add a new item to the product catalog.' },
  '/inventory': { title: 'Inventory Monitoring', subtitle: 'Track stock health, alerts, and movement history.' },
  '/sales': { title: 'Sales Console', subtitle: 'Process transactions and review sales performance.' },
  '/suppliers': { title: 'Suppliers', subtitle: 'Manage vendor contacts and outstanding balances.' },
  '/purchases': { title: 'Purchases', subtitle: 'Create and receive purchase orders for restocking.' },
  '/expenses': { title: 'Expenses', subtitle: 'Track operating expenses and monthly totals.' },
  '/reports': { title: 'Reports', subtitle: 'Review inventory, sales, purchasing, and profit summaries.' },
  '/notifications': { title: 'Notifications', subtitle: 'See stock alerts, reminders, and operational notices.' },
  '/users': { title: 'User Management', subtitle: 'Manage access, roles, and user credentials.' },
  '/settings': { title: 'Settings', subtitle: 'Update your profile security and account settings.' },
};

const AppShell: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  useEffect(() => {
    if (window.innerWidth <= 900) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    fetchNotifications()
      .then((items) => setUnreadNotifications(items.filter((item) => !item.isRead).length))
      .catch(() => setUnreadNotifications(0));
  }, [location.pathname]);

  const nav = useMemo(
    () => navItems.filter((item) => item.roles.includes((user?.role || 'admin') as never)),
    [user?.role],
  );

  const current = pageTitleMap[location.pathname] || pageTitleMap['/admin'];
  const breadcrumbParts = location.pathname
    .split('/')
    .filter(Boolean)
    .map((part) =>
      part
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase()),
    );

  return (
    <div className={`app-shell ${isSidebarOpen ? '' : 'app-shell--sidebar-closed'}`}>
      <aside className={`sidebar ${isSidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="sidebar__brand-badge">SW</div>
          <div>
            <strong>StockWise</strong>
            <p>Hardware Store OS</p>
          </div>
        </div>
        <nav className="sidebar__nav">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              >
                {renderIcon(Icon)}
                <span>{item.label}</span>
                {item.to === '/notifications' && unreadNotifications > 0 ? (
                  <span className="sidebar__pill">{unreadNotifications}</span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="app-shell__main">
        <header className="topbar">
          <div className="topbar__title">
            <button
              className="icon-button topbar__menu topbar__menu--visible"
              onClick={() => setIsSidebarOpen((current) => !current)}
              aria-label="Toggle navigation"
            >
              {renderIcon(FiMenu)}
            </button>
            <div>
              <p className="topbar__breadcrumb">
                <span>Workspace</span>
                {breadcrumbParts.length > 0 ? <strong>/ {breadcrumbParts.join(' / ')}</strong> : <strong>/ Home</strong>}
              </p>
              <h1>{current.title}</h1>
            </div>
          </div>
          <div className="topbar__actions">
            <NavLink to="/notifications" className="notification-chip">
              {renderIcon(FiBell)}
              <span>{unreadNotifications}</span>
            </NavLink>
            <div className="topbar__profile">
              <div>
                <strong>{user?.fullName || user?.username}</strong>
                <p>{roleLabel(user?.role)}</p>
              </div>
            </div>
            <button className="button button--ghost" onClick={() => setIsLogoutOpen(true)}>
              {renderIcon(FiLogOut)}
              Logout
            </button>
          </div>
        </header>
        <main className="page-shell">
          <Outlet context={current} />
        </main>
      </div>
      <ConfirmDialog
        isOpen={isLogoutOpen}
        title="Log out"
        description="Log out of StockWise on this device?"
        confirmLabel="Log Out"
        tone="neutral"
        onCancel={() => setIsLogoutOpen(false)}
        onConfirm={() => {
          setIsLogoutOpen(false);
          logout();
        }}
      />
    </div>
  );
};

export default AppShell;
