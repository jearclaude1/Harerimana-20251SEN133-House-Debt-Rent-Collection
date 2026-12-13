
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDatabase } from "./config/db.js";

import authRouter from "./routes/auth.js";
import landlordsRouter from "./routes/landlords.js";
import propertiesRouter from "./routes/properties.js";
import unitsRouter from "./routes/units.js";
import tenantsRouter from "./routes/tenants.js";
import tenanciesRouter from "./routes/tenancies.js";
import tenancy_tenantsRouter from "./routes/tenancy_tenants.js";
import rent_paymentsRouter from "./routes/rent_payments.js";
import payment_schedulesRouter from "./routes/payment_schedules.js";
import extension_requestsRouter from "./routes/extension_requests.js";
import overdue_noticesRouter from "./routes/overdue_notices.js";
import maintenance_requestsRouter from "./routes/maintenance_requests.js";
import adminRouter from "./routes/admin.js";
import recordsRouter from "./routes/records.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// MIDDLEWARE MUST COME BEFORE ROUTES
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HOME ROUTE
app.get("/", (_req, res) => {
  res.send("House Debt & Rent Collection API is running!");
});

app.get("/api/health", (_req, res) => {
  const connectString = process.env.ORACLE_CONNECT_STRING ?? "";
  const pdbName = connectString.includes("/")
    ? connectString.split("/").pop()
    : "Connected";

  res.json({
    success: true,
    database: {
      DATABASE_USER: process.env.ORACLE_USER ?? "Oracle",
      PDB_NAME: pdbName,
    },
  });
});

// AUTHENTICATION ROUTE
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/records", recordsRouter);

// RENTAL MANAGEMENT ROUTES
app.use("/api/landlords", landlordsRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/units", unitsRouter);
app.use("/api/tenants", tenantsRouter);
app.use("/api/tenancies", tenanciesRouter);
app.use("/api/tenancy_tenants", tenancy_tenantsRouter);
app.use("/api/rent_payments", rent_paymentsRouter);
app.use("/api/payment_schedules", payment_schedulesRouter);
app.use("/api/extension_requests", extension_requestsRouter);
app.use("/api/overdue_notices", overdue_noticesRouter);
app.use("/api/maintenance_requests", maintenance_requestsRouter);


// START SERVER
async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
      console.log("Authentication and rental routes are registered.");
    });
  } catch (error) {
    console.error("Server startup failed. Check your .env configuration.", error);
    process.exit(1);
  }
}

startServer();