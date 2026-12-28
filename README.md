# ReliefCore — Clean Frontend-Only Package

**Smart Disaster Relief & Emergency Resource Allocation System**  
Eastern University • Database Management System (`06123228`, Fall 2026)  
Team: **Md. Mezbaul Islam Manan** (`251400085`) & **Abdul Hasib** (`242400073`)

---

## What Is Inside (100% Frontend-Only — Zero PHP / Zero SQL)

This package cleanly isolates the browser-runnable ReliefCore frontend with **no backend/XAMPP/PHP/SQL files mixed in**:

```text
reliefcore-frontend/
├── index.html          # Main entry point (login + RBAC app shell + print receipt)
├── css/
│   └── styles.css      # Navy & teal theme, dark/light toggles, print styles
├── js/
│   ├── data.js         # Seed data & PK/FK schema metadata for all 17 tables
│   ├── db.js           # localStorage engine + 4 JS trigger simulations + audit logs
│   ├── charts.js       # Theme-aware Chart.js dashboards
│   ├── views.js        # Modular view templates (all portals + 17-table explorer)
│   └── app.js          # Auth, navigation, modals, CRUD actions, toasts, print
├── assets/
│   └── logo.svg        # ReliefCore vector emblem
└── README.md
```

## Quick Start

### Option A — Instant Local Open (No Server Needed)
1. Unzip `ReliefCore-Frontend-Only.zip`.
2. Double-click `reliefcore-frontend/index.html` in Chrome, Edge, Firefox, or Safari.
3. Classic `<script>` tags are used (no ES module CORS errors over `file://`).

### Option B — Deploy to GitHub Pages
1. Push the contents of `reliefcore-frontend/` (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to a GitHub repository.
2. Open **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / root)**.
3. Your live demo URL will work immediately with zero backend configuration.

---

## Demo Login Credentials (Browser Simulation)

| Role | Email | Password | Portal Scope |
| --- | --- | --- | --- |
| **Admin** | `admin@reliefcore.org` | `admin123` | Full access, donation verification, 17-table explorer, JSON export, data reset |
| **Relief Coordinator** | `coordinator@reliefcore.org` | `coord123` | Disasters, shelters, FEFO stock, dispatches, aid distribution, audit logs |
| **Donor** | `donor@reliefcore.org` | `donor123` | Submit cash/goods pledges, track status, print verified donation certificates |

> **Honest Status:** This frontend-only package simulates relational storage and triggers strictly in browser `localStorage`. Real multi-user authentication, server-side password hashing (`password_hash`), and live MySQL persistence require a separate backend deployment.

---

## Seeded Dataset Highlights

- **3 Active Disasters** (`Sylhet Flash Flood 2026`, `Cox's Bazar Cyclone Alert`, `Kurigram Riverbank Flood`) + 1 Resolved (`Feni Post-Monsoon Surge`)
- **৳750,000** in Verified Cash Donations (+ Pending cash & goods pledges ready for Admin verification)
- **3,260 / 4,450 (73%)** Shelter Occupancy across 6 shelters, including `Sylhet Govt. College Shelter` at **93% Critical**
- **16 FEFO Inventory Batches** sorted by earliest expiry (`1 Expired` [`BCH-2025-99`], `2 Critical`, `2 Warning`, `11 Safe`)
- **17 Simulated Relational Tables:** `roles`, `users`, `locations`, `disasters`, `shelters`, `item_categories`, `items`, `warehouses`, `inventory_batches`, `donations`, `donation_items`, `beneficiaries`, `volunteers`, `dispatches`, `dispatch_items`, `aid_distributions`, `audit_logs`

## Live Trigger Simulations to Demo

1. **`trg_prevent_duplicate_aid`** — Click **Test BEN-1001 Duplicate Block** (or try issuing *Miniket Rice* to **Abdul Karim / BEN-1001** inside 7 days).
2. **`trg_check_batch_expiry_dispatch`** — Click **Test BCH-2025-99 Expiry Block** (or pick expired batch `BCH-2025-99` on New Dispatch).
3. **`trg_update_shelter_urgency`** — Use `+50` / `+100` / `-50` buttons on any Shelter card to see live percentage & urgency recalculation.
4. **`trg_audit_donation_status`** — Sign in as **Admin**, open **Donations & Receipts**, and click **Verify** on pending goods donation `RC-DON-2026-005` (200 packs ORS) to automatically add a new FEFO batch and write an audit log entry.
