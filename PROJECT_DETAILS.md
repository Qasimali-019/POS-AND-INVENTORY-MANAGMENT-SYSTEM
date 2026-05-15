# POS & Inventory Management System - Technical Documentation

This document provides a comprehensive overview of the **POS & Inventory Management System**, a full-stack solution designed for high-performance retail environments.

---

## 🚀 Project Overview
This system is a robust Point of Sale (POS) and Inventory Management platform built to handle real-time sales, inventory tracking, and detailed business reporting. It features a modern, responsive React frontend and a scalable Node.js backend, all containerized with Docker for easy deployment.

---

## 🛠️ Tech Stack
### Frontend
- **React (TypeScript)**: For building a type-safe, component-based user interface.
- **Vite**: Ultra-fast build tool and development server.
- **Tailwind CSS**: Utility-first CSS framework for modern, responsive design.
- **Socket.io-Client**: Enables real-time updates for inventory and sales.
- **Recharts**: For data visualization in the admin dashboard.
- **Headless UI & Heroicons**: For accessible, premium-feel UI components.

### Backend
- **Node.js & Express**: High-performance runtime and framework for the API.
- **Socket.io**: Powers real-time communication between the server and all connected clients.
- **MSSQL (Microsoft SQL Server)**: Relational database used for enterprise-grade data management.
- **JWT (JSON Web Tokens)**: Secure authentication and authorization.

### Infrastructure
- **Docker & Docker Compose**: Simplifies deployment by containerizing the frontend, backend, and database services.

---

## 📂 Project Structure
```text
/
├── backend/                # Express API Server
│   ├── controllers/        # Business logic for Sales, Products, Users
│   ├── routes/             # API endpoint definitions
│   ├── middlewares/        # Auth & validation logic
│   └── db.js               # MSSQL connection pooling
├── src/                    # Frontend React Application
│   ├── components/         # UI Components (Admin & User roles)
│   ├── contexts/           # Global state management (Auth, Data)
│   ├── hooks/              # Custom hooks for real-time logic
│   └── types/              # TypeScript interface definitions
├── database/               # SQL scripts and DB initialization
└── docker-compose.yml      # Orchestration for the full stack
```

---

## ✨ Key Features

### 1. Real-time Inventory Management
The system uses **WebSockets (Socket.io)** to ensure that inventory levels are updated instantly across all terminals. When a sale occurs at one counter, the inventory levels are reflected on all others without a page refresh.

### 2. Robust POS Interface
- **Barcode Integration**: Supports camera and handheld barcode scanners for rapid product entry.
- **Advanced Cart Logic**: Handles discounts, tax calculations, and payment returns.
- **Thermal Printing**: Integrated "Print-to-Bill" functionality for physical receipts.

### 3. Comprehensive Admin Dashboard
- **Analytics & Reporting**: Deep insights into sales trends, top products, and revenue via interactive charts.
- **Inventory Control**: Full CRUD operations for products, including low-stock alerts and category management.
- **User Management**: Role-based access control (Admin vs. Staff) to secure sensitive financial data.

### 4. Database Integrity
- Optimized MSSQL queries for handling complex transaction logs.
- Automatic database initialization via Docker entrypoint scripts.

---

## 🔒 Security & Optimization
- **Environment Isolation**: Sensitive credentials (DB passwords, JWT secrets) are managed via `.env` files and never hardcoded in the codebase.
- **CORS Configuration**: Restricts API access to authorized origins only.
- **Token-Based Auth**: Secure login system with JWTs protecting all sensitive API routes.
- **Sanitized Repository**: The codebase is configured with a strict `.gitignore` to prevent any production data or internal logs from being exposed.

---

## ⚙️ Local Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Qasimali-019/POS-AND-INVENTORY-MANAGMENT-SYSTEM.git
   ```

2. **Configure Environment Variables**:
   Create a `.env` file in the root directory and define:
   - `DB_PASSWORD`
   - `JWT_SECRET`

3. **Launch with Docker**:
   ```bash
   docker-compose up --build
   ```
   The application will be available at `http://localhost:8080`.

---

## 📈 Future Roadmap
- Integration with external payment gateways (Stripe/PayPal).
- Multi-branch synchronization support.
- Mobile application for remote stock monitoring.
