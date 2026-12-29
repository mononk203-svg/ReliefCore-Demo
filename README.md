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

