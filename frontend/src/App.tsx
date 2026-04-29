import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import LoginPage from './pages/LoginPage';
import SettingsPage from './pages/SettingsPage';
import ProductListPage from './pages/ProductListPage';
import ProductFormPage from './pages/ProductFormPage';
import InventoryPage from './pages/InventoryPage';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleHomeRedirect from './routes/RoleHomeRedirect';
import SalesPage from './pages/SalesPage';
import AppShell from './layouts/AppShell';
import DashboardPage from './pages/DashboardPage';
import SuppliersPage from './pages/SuppliersPage';
import PurchasesPage from './pages/PurchasesPage';
import ExpensesPage from './pages/ExpensesPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import UsersPage from './pages/UsersPage';

const APP_NAME = 'StockWise';

const getPageTitle = (pathname: string) => {
  if (pathname === '/login') return `Login | ${APP_NAME}`;
  if (pathname === '/' || pathname === '/admin') return `Dashboard | ${APP_NAME}`;
  if (pathname === '/products/new') return `New Product | ${APP_NAME}`;
  if (/^\/products\/[^/]+\/edit$/.test(pathname)) return `Edit Product | ${APP_NAME}`;
  if (pathname.startsWith('/products')) return `Products | ${APP_NAME}`;
  if (pathname.startsWith('/inventory')) return `Inventory | ${APP_NAME}`;
  if (pathname.startsWith('/sales')) return `Sales | ${APP_NAME}`;
  if (pathname.startsWith('/suppliers')) return `Suppliers | ${APP_NAME}`;
  if (pathname.startsWith('/purchases')) return `Purchases | ${APP_NAME}`;
  if (pathname.startsWith('/expenses')) return `Expenses | ${APP_NAME}`;
  if (pathname.startsWith('/reports')) return `Reports | ${APP_NAME}`;
  if (pathname.startsWith('/notifications')) return `Notifications | ${APP_NAME}`;
  if (pathname.startsWith('/users')) return `Users | ${APP_NAME}`;
  if (pathname.startsWith('/settings')) return `Settings | ${APP_NAME}`;

  return APP_NAME;
};

const PageTitleManager: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = getPageTitle(pathname);
  }, [pathname]);

  return null;
};

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <PageTitleManager />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<RoleHomeRedirect />} />
              <Route path="admin" element={<DashboardPage />} />
              <Route path="products" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><ProductListPage /></ProtectedRoute>} />
              <Route path="products/new" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><ProductFormPage /></ProtectedRoute>} />
              <Route path="products/:id/edit" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><ProductFormPage /></ProtectedRoute>} />
              <Route path="inventory" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><InventoryPage /></ProtectedRoute>} />
              <Route path="sales" element={<ProtectedRoute allowedRoles={['admin', 'cashier']}><SalesPage /></ProtectedRoute>} />
              <Route path="suppliers" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><SuppliersPage /></ProtectedRoute>} />
              <Route path="purchases" element={<ProtectedRoute allowedRoles={['admin', 'inventory_staff']}><PurchasesPage /></ProtectedRoute>} />
              <Route path="expenses" element={<ProtectedRoute allowedRoles={['admin']}><ExpensesPage /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute allowedRoles={['admin']}><ReportsPage /></ProtectedRoute>} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="users" element={<ProtectedRoute allowedRoles={['admin']}><UsersPage /></ProtectedRoute>} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
