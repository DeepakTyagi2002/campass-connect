# CampusConnect – College Event Management System (MERN Stack)

A full-stack **MERN** (**MongoDB, Express.js, React, Node.js**) college event management and notice board platform built for **KIET Group of Institutions** (`@kiet.edu`) with an **Airbnb-inspired UI**.

## Project Structure

- `/server` – Node.js + Express.js + Mongoose backend, Multer local `/uploads` static storage, `@kiet.edu` auth & 6-digit OTP verification, Nodemailer email utility with console fallback.
- `/client` – React (Vite), Tailwind CSS, Lucide React, React Router DOM, and Axios frontend.

## Quick Start

### 1. Backend (`/server`)
```powershell
cd server
copy .env.example .env
npm install
npm run dev
```
- **MongoDB:** Defaults to `mongodb://localhost:27017/campusconnect`.
- **SMTP Fallback:** Leave `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` blank in `.env` for local development—OTP codes and email previews are printed directly in the server console.
- **Seeded Demo Accounts (created automatically on first run):**
  - Admin: `admin` (or `admin@kiet.edu`) / `deepak123`
  - Student: `hemank@kiet.edu` / `Student@123`

### 2. Frontend (`/client`)
```powershell
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to `http://localhost:8000`.

### 3. Run Tests & Build
```powershell
# Server tests
cd server
npm test

# Client production build
cd client
npm run build
```
