# Frontend Notes

The frontend is a React app for the StockWise V2 web interface.

See the repo-root [README.md](../README.md) for the full project guide, architecture, roles, demo accounts, and run order.

## Local Commands

- `npm start`: run the frontend dev server
- `npm run build`: create a production build
- `npm test`: run frontend tests

## Structure

- `src/pages/`: route-level screens
- `src/layouts/`: layout shells
- `src/components/`: reusable UI building blocks
- `src/contexts/`: auth and shared state
- `src/routes/`: guards and redirects
- `src/css/`: visual system and responsive styling
- `src/api/`: backend API clients

By default the app expects the backend API at `http://localhost:3001`.
