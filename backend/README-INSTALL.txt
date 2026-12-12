RENTFLOW - SEPARATE BACKEND ROUTES

Copy all 11 .ts files from backend/src/routes/ into your existing
backend/src/routes/ folder.

Replace your existing backend/src/server.ts with the supplied server.ts.

Do NOT replace backend/src/config/db.ts or backend/.env.
Keep .env private and do not commit it to Git.

ROUTES
GET http://localhost:5000/api/landlords
GET http://localhost:5000/api/properties
GET http://localhost:5000/api/units
GET http://localhost:5000/api/tenants
GET http://localhost:5000/api/tenancies
GET http://localhost:5000/api/tenancy_tenants
GET http://localhost:5000/api/rent_payments
GET http://localhost:5000/api/payment_schedules
GET http://localhost:5000/api/extension_requests
GET http://localhost:5000/api/overdue_notices
GET http://localhost:5000/api/maintenance_requests

RUN BACKEND
cd backend
npm run dev

Each route is READ-ONLY and returns up to 200 rows.
The React App.tsx already calls these same endpoint URLs, so no App.tsx
change is needed just to switch from the combined router to separate files.
The route response property is named after the route (e.g. properties,
units, landlords). The existing frontend expects a generic `rows` field,
so this package returns both the named property and `rows` for compatibility.
