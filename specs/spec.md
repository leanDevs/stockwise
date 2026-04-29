# StockWise V2 Specification

## 1. System Overview

StockWise V2 is a role-aware hardware store operations system for tracking products, inventory, sales, suppliers, purchases, expenses, reports, notifications, backups, and user access.

The system is designed for a hardware store environment with products such as:

- Tools
- Plumbing supplies
- Electrical items
- Paint
- Construction materials

The current implementation is a responsive web application with a backend API and a desktop wrapper scaffold.

## 2. Objectives

- Replace manual inventory and operations tracking with a centralized system
- Reduce stock and pricing errors
- Support separate workflows for admin, cashier, and inventory staff
- Track stock movement, purchasing, expenses, and sales from one platform
- Produce actionable operational reports
- Provide backup and restore support for recovery scenarios

## 3. Target Users

### Admin

- Full system access
- User management
- Reporting and financial oversight
- Backup and restore access

### Cashier

- Sales workflow
- Dashboard visibility
- Notifications
- Account settings

### Inventory Staff

- Product and inventory management
- Supplier management
- Purchase order management
- Notifications
- Account settings

## 4. Functional Requirements

### A. Authentication and Access Control

- Username and password login
- JWT-based authenticated API access
- Role-aware routing and menu rendering
- Role-based backend authorization
- Change password
- Logout with confirmation
- Session restore from stored token

### B. User Management

Admin-only functions:

- List users
- Create users
- Assign role
- Activate or deactivate user
- Reset or change user password

Supported roles:

- `admin`
- `cashier`
- `inventory_staff`

Seeded demo accounts:

- `admin / admin123`
- `cashier / cashier123`
- `inventory / inventory123`

### C. Product Management

- Add product
- Edit product
- Delete product
- View product list
- Search products
- Filter by category
- Store:
  - Product name
  - SKU / barcode
  - Description
  - Category
  - Supplier
  - Cost price
  - Selling price
  - Quantity
  - Reorder level

Categories:

- Tools
- Plumbing
- Electrical
- Paint
- Construction Materials

### D. Inventory Monitoring

- View current stock levels
- Low stock detection
- Out-of-stock detection
- Stock adjustment
- Stock movement history
- Purchase-driven stock increase
- Sale-driven stock decrease

Supported movement types include:

- Purchase
- Sale
- Damaged
- Returned
- Expired
- Adjustment

### E. Sales Management

- Create sales transaction
- Build a cart from available products
- Prevent overselling
- Deduct stock after sale
- Generate receipt view
- Print receipt
- View:
  - Daily sales
  - Monthly sales
  - Yearly sales

### F. Supplier Management

- Add supplier
- Edit supplier
- Delete supplier
- Activate or pause supplier
- View supplier list
- Track supplier balances
- View supplier transaction history

Supplier record fields include:

- Name
- Contact person
- Phone
- Email
- Address
- Payment terms in days
- Outstanding balance
- Active status

### G. Purchase Management

- Create purchase order
- Associate purchase order with supplier
- Add line items
- Track ordered and received quantities
- Receive purchase order
- Increase stock on receive
- Record stock movement on receive
- View purchase orders
- View purchase order details and item history

Purchase order tracking includes:

- Status
- Expected date
- Received date
- Notes
- Total amount

Statuses:

- `pending`
- `partially_received`
- `received`
- `cancelled`

### H. Expense and Financial Tracking

- Record expenses
- Categorize expenses
- View monthly expenses
- View yearly expenses
- Track total expenses
- Use sales and expenses to compute profit summary

Expense categories:

- Restocking
- Utilities
- Rent
- Salaries
- Other

### I. Dashboard

The dashboard provides a combined operational summary with:

- Total products
- Low-stock count
- Out-of-stock count
- Today sales
- Monthly sales
- Monthly expenses
- Pending purchase orders
- Unread notifications
- Supplier count
- Recent stock activity
- Recent sales
- Recent purchase orders
- Recent notifications

### J. Reports

Supported report groups:

- Inventory report
- Low stock report
- Sales report
- Purchase report
- Expense report
- Profit summary
- Fast-moving items
- Slow-moving items

Report features:

- Shared filters for date range
- Category filtering where applicable
- Ranking limit for movement reports
- Print support
- CSV export support

### K. Notifications

Supported in-app notifications:

- Low stock reminder
- Out-of-stock alert
- Restock alert for pending purchases
- Overdue supplier payment alert
- Monthly expense summary reminder

Notification behavior:

- Persisted in backend storage
- Role-filtered when appropriate
- Mark as read support
- Notification badge in app shell

### L. Backup and Recovery

Admin-only maintenance features:

- Manual backup creation
- Automatic backup creation
- Backup listing
- Backup download
- Backup restore

Backup behavior:

- Backup files stored as JSON manifests
- Automatic backups run on startup and on scheduled interval unless disabled
- Restore replaces current database table contents with backup content

Related environment settings:

- `AUTO_BACKUP_DISABLED`
- `AUTO_BACKUP_INTERVAL_HOURS`
- `BACKUPS_DIR`

## 5. Non-Functional Requirements

### Performance

- Fast page and API response times for normal store operations
- Efficient dashboard and summary loading
- Near-real-time inventory visibility through frequent refresh/update flows

### Security

- Encrypted passwords using bcrypt
- JWT-based secured API authentication
- Role-based authorization on backend endpoints
- Admin-only protection for sensitive functions such as user management and maintenance

### Backup and Recovery

- Automatic backup support
- Manual backup support
- Restore capability from saved backup files

### Accessibility and Availability

- Responsive web interface for desktop and mobile viewport sizes
- Desktop wrapper available through Electron scaffold

## 6. System Architecture

### Frontend

- React
- TypeScript
- Shared layout and UI component system
- Role-aware routing
- API client modules by backend domain

Key frontend layers:

- `pages`
- `layouts`
- `components`
- `contexts`
- `routes`
- `css`
- `api`

### Backend

- Node.js
- NestJS
- TypeORM
- JWT authentication

Key backend modules:

- `auth`
- `users`
- `products`
- `sales`
- `suppliers`
- `purchases`
- `expenses`
- `reports`
- `notifications`
- `dashboard`
- `maintenance`

### Database

- MySQL is the default database target
- SQLite remains an optional fallback for local use

## 7. Data Model Summary

Primary persisted entities include:

- Users
- Products
- Stock Movements
- Sales
- Sale Items
- Suppliers
- Purchase Orders
- Purchase Order Items
- Expenses
- Notifications

Representative relationships:

- A sale has many sale items
- A purchase order has many purchase order items
- A supplier has many purchase orders
- A product has many stock movements

## 8. Main Screens

- Login
- Dashboard
- Products
- Product Form
- Inventory
- Sales
- Suppliers
- Purchases
- Expenses
- Reports
- Notifications
- Users
- Settings

## 9. API Groups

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
- `/maintenance/*`

## 10. Environment and Runtime Defaults

### Backend Defaults

- `PORT=3001`
- `DB_TYPE=mysql`
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_USERNAME=root`
- `DB_PASSWORD=secret`
- `DB_DATABASE=stockwise`
- `JWT_SECRET=replace-this-in-real-envs`
- `JWT_EXPIRES_IN=8h`

### Frontend Default

- `REACT_APP_API_URL=http://localhost:3001`

## 11. Desktop Support

The project includes a desktop wrapper scaffold:

- Electron-based shell
- Development mode loads `http://localhost:3000`
- Production mode loads the built frontend bundle

Current desktop scope:

- Wrapper scaffold is implemented
- Native desktop-specific integrations are not yet extensive

## 12. Testing Scope

Implemented automated coverage includes:

- Backend unit tests for:
  - Users
  - Sales service
  - Purchases service
  - Reports service
  - Notifications service
  - Maintenance service
- Frontend tests for:
  - Protected route behavior
  - Report CSV export utility

Future expansion can include:

- More full integration tests
- End-to-end flows across frontend and backend
