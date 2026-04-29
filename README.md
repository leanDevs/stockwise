# StockWise

StockWise is a role-aware hardware store admin system with a React frontend and a NestJS + TypeORM backend. The current branch includes the redesigned shell, role-aware authentication, dashboard scaffolding, and the core operational modules for products, inventory, sales, suppliers, purchases, expenses, reports, notifications, and user management.

## Apps

- `frontend/`: React web client for login, dashboard, operations screens, and role-aware navigation.
- `backend/`: NestJS API for auth, inventory, sales, purchasing, reporting, notifications, and seeded demo users.

## Feature Status

| Area                                     | Status                          | Notes                                                                           |
| ---------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------- |
| Auth and roles                           | Implemented                     | `admin`, `cashier`, and `inventory_staff` are returned by login and `/auth/me`. |
| Dashboard shell and navigation           | Implemented                     | Sidebar, top bar, responsive nav, role-aware menu, notifications badge.         |
| Products, inventory, sales               | Implemented                     | CRUD, stock adjustments, low-stock and out-of-stock views, sales summaries.     |
| Suppliers, purchases, expenses           | Implemented                     | Basic CRUD and purchase receiving flow are present.                             |
| Reports and notifications                | Implemented                     | Summary endpoints and in-app notification feed exist.                           |
| User management                          | Implemented                     | Admin can list, create, activate/deactivate, and reset passwords.               |
| Documentation handoff                    | Implemented in this repo update | Root guide now owns setup and architecture notes.                               |
| Automated test coverage from the V2 plan | Partial                         | Existing tests do not yet cover the full V2 acceptance matrix.                  |

## Architecture

### Frontend

- `src/pages/`: route-level screens
- `src/layouts/`: shared layout shells
- `src/components/`: reusable UI building blocks
- `src/contexts/`: auth state and session handling
- `src/routes/`: route guards and redirects
- `src/css/`: base, layout, auth, UI, and responsive styling
- `src/api/`: token-aware API clients grouped by backend module

### Backend

- `src/auth/`: login, JWT auth, role guards
- `src/users/`: seeded users, admin user management, password changes
- `src/products/`: product catalog, stock movements, inventory actions
- `src/sales/`: sales transactions and daily/monthly/yearly summaries
- `src/suppliers/`: supplier CRUD and transaction history
- `src/purchases/`: purchase orders, receiving, stock increases
- `src/expenses/`: expense tracking and summaries
- `src/reports/`: inventory, sales, purchases, expenses, profit, movement reports
- `src/notifications/`: persisted in-app alerts
- `src/dashboard/`: dashboard KPI and recent activity aggregation

## Roles

- `admin`: full access to all modules
- `cashier`: sales, dashboard, notifications, settings
- `inventory_staff`: products, inventory, suppliers, purchases, notifications, settings

## Seeded Demo Accounts

- `admin / admin123`
- `cashier / cashier123`
- `inventory / inventory123`

## Environment

### Backend

- `PORT=3001`
- `DB_TYPE=mysql`
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_USERNAME=root`
- `DB_PASSWORD=secret`
- `DB_DATABASE=stockwise`
- `JWT_SECRET=replace-this-in-real-envs`
- `JWT_EXPIRES_IN=8h`
- Optional SQLite fallback: `DB_TYPE=sqlite`, `DB_DATABASE=backend/database.sqlite`

### Frontend

- CRA dev server defaults to `3000`
- API base URL defaults to `http://localhost:3001`

## Local Run

### 1. Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Seed the backend

```bash
cd backend
npm run seed
```

### 3. Start both apps

```bash
cd backend
npm run start:dev
```

```bash
cd frontend
npm start
```

## API Groups

- `/auth/*`
- `/dashboard/*`
- `/products/*`
- `/sales/*`
- `/suppliers/*`
- `/purchases/*`
- `/expenses/*`
- `/reports/*`
- `/notifications/*`
- `/users/*`

## Main Screens

- Login
- Dashboard
- Products
- Inventory
- Sales
- Suppliers
- Purchases
- Expenses
- Reports
- Notifications
- Users
- Settings

## Database and Seed Behavior

- MySQL is the default local database.
- Copy `backend/.env.example` to `.env` and point it at a running MySQL instance before starting the API.
- TypeORM is configured with `synchronize: true` for local development.
- Seeding ensures the three demo users exist and adds sample products.
- Seed behavior updates known demo accounts instead of deleting non-admin users.

## V2 Implementation Order

1. Role-aware auth, seeded users, and dashboard shell
2. Shared frontend UI system and route cleanup
3. Operational backend modules: suppliers, purchases, expenses, notifications
4. Reports and dashboard aggregation
5. Test expansion for auth, role guards, transactions, and reporting

## Notes

- This repo now uses the root `README.md` as the primary guide.
- `frontend/README.md` and `backend/README.md` only keep short app-specific startup notes.
- Some V2 detail work remains, especially around broader automated tests and deeper report filtering, but the main module set and role-aware app flow are in place.
