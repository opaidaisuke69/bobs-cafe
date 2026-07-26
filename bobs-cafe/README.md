# Cafe BOBS - Full-Stack Café Management System

A modern café management system with POS, Inventory, Production, QR Menu Ordering, Analytics, and Reporting.

## Quick Start

### Frontend (React + Vite)

```bash
cd bobs-cafe
npm install
npm run dev
```

### Backend (PHP)

1. Import the database schema:
```bash
mysql -u root -p < api/database/schema.sql
```

2. Configure database in `api/config/Database.php`

3. Start PHP built-in server:
```bash
cd api
php -S localhost:8000
```

### Default Credentials

- Admin: `admin@cafebobs.com` / `password`
- Staff: `staff@cafebobs.com` / `password`

## Features

- **Admin Panel**: Dashboard, Products, Categories, Inventory, Suppliers, Purchase Orders, Production, Disposal, Orders, Reports, AI Analytics, QR Generator, Settings
- **Staff POS**: Modern cashier interface with cart, discounts, VAT, receipts
- **Customer QR Ordering**: Scan QR → Browse Menu → Cart → Checkout (no registration)
- **Kitchen Display**: Real-time order tracking with status updates

## Tech Stack

- Frontend: React 19, Vite, Tailwind CSS v4, TanStack Query, Framer Motion, Recharts, TensorFlow.js
- Backend: PHP RESTful API with JWT auth
- Database: MySQL

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing page |
| `/login` | Login |
| `/admin` | Admin panel |
| `/staff` | Staff POS |
| `/kitchen` | Kitchen display |
| `/menu` | Customer menu (QR target) |
