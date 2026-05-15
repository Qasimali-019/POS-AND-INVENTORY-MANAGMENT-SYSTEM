# POS & Inventory Management System

A full-stack Point of Sale and Inventory Management platform engineered for high-performance retail environments. Built on a React + Node.js architecture with real-time WebSocket communication, containerized for zero-friction deployment.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Key Features](#key-features)
- [Security](#security)
- [Getting Started](#getting-started)
- [Roadmap](#roadmap)

---

## Overview

This system handles real-time sales transactions, live inventory tracking, and comprehensive business reporting from a single unified platform. It is designed to scale across multiple terminals while maintaining data consistency through persistent WebSocket connections and an enterprise-grade SQL Server backend.

---

## Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| React (TypeScript) | Type-safe, component-based UI |
| Vite | Ultra-fast build tooling and dev server |
| Tailwind CSS | Responsive utility-first styling |
| Socket.io-Client | Real-time inventory and sales updates |
| Recharts | Interactive charts for the admin dashboard |
| Headless UI + Heroicons | Accessible, polished UI primitives |

### Backend

| Technology | Purpose |
|---|---|
| Node.js + Express | High-performance REST API |
| Socket.io | Bi-directional real-time server communication |
| MSSQL (Microsoft SQL Server) | Enterprise-grade relational data persistence |
| JWT | Secure token-based authentication |

### Infrastructure

| Technology | Purpose |
|---|---|
| Docker + Docker Compose | Full-stack containerization and orchestration |

---

## Project Structure

```
/
├── backend/                # Express API Server
│   ├── controllers/        # Business logic — Sales, Products, Users
│   ├── routes/             # API endpoint definitions
│   ├── middlewares/        # Auth and validation middleware
│   └── db.js               # MSSQL connection pooling
│
├── src/                    # React Frontend Application
│   ├── components/         # UI components for Admin and Staff roles
│   ├── contexts/           # Global state — Auth, Data
│   ├── hooks/              # Custom hooks for real-time logic
│   └── types/              # TypeScript interface definitions
│
├── database/               # SQL initialization scripts
└── docker-compose.yml      # Full-stack orchestration
```

---

## Key Features

### Real-Time Inventory

WebSocket connections via Socket.io ensure inventory levels propagate instantly to every connected terminal. A sale recorded at one counter is reflected everywhere — no page refresh required.

### Point of Sale Interface

- Barcode support for both camera-based and handheld scanners
- Cart logic with discounts, tax calculations, and payment returns
- Thermal printer integration for physical receipt generation

### Admin Dashboard

- Sales analytics with interactive charts for trends, revenue, and top products
- Full product lifecycle management with low-stock alerts and category control
- Role-based access control separating Admin and Staff permissions

### Database Integrity

Optimized MSSQL queries handle complex transaction logs reliably. The database initializes automatically via Docker entrypoint scripts on first run.

---

## Security

- **Credential isolation** — All secrets (database passwords, JWT keys) are loaded from `.env` files and never hardcoded
- **CORS enforcement** — API access is restricted to authorized origins
- **JWT-protected routes** — Every sensitive endpoint requires a valid token
- **Sanitized repository** — `.gitignore` is configured to exclude all production data and internal logs

---

## Getting Started

### Prerequisites

- Docker and Docker Compose installed on your machine

### 1. Clone the Repository

```bash
git clone https://github.com/Qasimali-019/POS-AND-INVENTORY-MANAGMENT-SYSTEM.git
cd POS-AND-INVENTORY-MANAGMENT-SYSTEM
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```env
DB_PASSWORD=your_database_password
JWT_SECRET=your_jwt_secret
```

### 3. Launch with Docker

```bash
docker-compose up --build
```

The application will be available at `http://localhost:8080`.

---

## Screenshots

## Screenshots

## Screenshots
<img src="images/admin (dashboard).jpg" width="100%">
<img src="images/admin reports.jpg" width="100%">
<img src="images/inventory(detail).jpg" width="100%">
<img src="images/categories.jpg" width="100%">
<img src="images/users(admin).jpg" width="100%">
<img src="images/user (pos).jpg" width="100%">
<img src="images/cart.jpg" width="100%">
<img src="images/sales history.jpg" width="100%">
<img src="images/refund.jpg" width="100%">
<img src="images/user profile.jpg" width="100%">

---

## Roadmap

- [ ] External payment gateway integration (Stripe / PayPal)
- [ ] Multi-branch synchronization support
- [ ] Mobile application for remote stock monitoring

---

## License

This project is privately maintained. Contact the repository owner for licensing inquiries.
