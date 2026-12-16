# CampusGrid | Campus & Hostel Operations

Full-stack role-based campus and hostel operations platform built with **React (TypeScript + Tailwind CSS)** and **Laravel 12 (PHP + Sanctum)** backed by **MySQL** (with SQLite support for local development).

## Project Structure

- `backend/` - Laravel REST API, migrations, Eloquent models, Sanctum RBAC, seeders, and feature tests
- `frontend/` - React + Vite + TypeScript SPA with 4 role-isolated portals

## Role Portals

1. **Admin (`/admin`)**: Private operations overview, AC and non-AC occupancy summary, room-change oversight, attendance & gate logs, service request tracking, sports oversight, and user/role management.
2. **Hostel Student (`/student`)**: Profile and room details, separate scannable **Daily Attendance QR** and **Gate Entry/Exit QR** passes, room-change requests, room cleaning / room service / food delivery requests, conflict-free court bookings, and equipment rentals.
3. **Hostel Manager (`/manager`)**: AC vs. non-AC room inventory and vacancies, service request workflow updates, room-change approvals with auditable status history, and QR verification desk.
4. **Sports Department (`/sports`)**: Court schedule and operating hours management, booking filtering by court/date/student ID with overlap prevention, equipment stock management, and rental processing.

## Seeded Demo Accounts (Non-Production)

All demo accounts seeded by `DatabaseSeeder` use the password configured via `DEMO_SEED_PASSWORD` in `backend/.env` (default local seed value: `CampusDemo#2026`).

| Role | Email | ID | Portal Path |
| :--- | :--- | :--- | :--- |
| Administrator | `admin@campusgrid.demo` | `ADM-001` | `/admin` |
| Hostel Student | `student@campusgrid.demo` | `STU-2026-101` | `/student` |
| Hostel Manager | `manager@campusgrid.demo` | `HM-104` | `/manager` |
| Sports Staff | `sports@campusgrid.demo` | `SP-208` | `/sports` |

Additional seeded students: `nisha.patel@campusgrid.demo` (`STU-2026-102`), `dev.verma@campusgrid.demo` (`STU-2026-103`), and `sara.nair@campusgrid.demo` (`STU-2026-104`).

## Database Setup

### Option A: MySQL 8+ (Primary)

1. Create a database named `campus_ops` and a dedicated user in MySQL.
2. Copy `backend/.env.example` to `backend/.env` and update:
   - `DB_CONNECTION=mysql`
   - `DB_HOST=127.0.0.1`
   - `DB_PORT=3306`
   - `DB_DATABASE=campus_ops`
   - `DB_USERNAME=campus_user`
   - `DB_PASSWORD=<configured-password>`
3. Generate an application key, migrate, and seed:
   ```powershell
   cd backend
   php artisan key:generate
   php artisan migrate --seed
   ```

### Option B: SQLite (Local Development)

The workspace `backend/.env` is pre-configured with `DB_CONNECTION=sqlite` pointing to `backend/database/database.sqlite` and has already been migrated and seeded.

To reset and re-seed locally:
```powershell
cd backend
php artisan migrate:fresh --seed
```

## Running Locally

### 1. Start the Laravel API Server (`http://127.0.0.1:8000`)

```powershell
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```
*(If using XAMPP PHP on Windows, invoke `C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000`.)*

### 2. Start the React Frontend (`http://localhost:5173`)

Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

```powershell
cd frontend
npm install
npm run dev
```
*(On Windows PowerShell with script execution restricted, invoke `npm.cmd run dev`.)*

## Running Backend Tests

```powershell
cd backend
php artisan test
```
