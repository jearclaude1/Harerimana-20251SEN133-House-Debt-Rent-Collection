
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import "./rentflow.css";
import {
  LayoutDashboard, Building2, DoorOpen, Users, FileText, Wallet,
  CalendarDays, Bell, Wrench, Search, RefreshCw, Menu, Database,
  CheckCircle2, CircleAlert, Loader2, ChevronRight,
  Link2, LogOut, ShieldCheck, UserPlus, Check, XCircle, Pencil, Trash2
} from "lucide-react";

type RowData = Record<string, unknown>;

type User = {
  userId: number;
  username: string;
  role: "ADMIN" | "LANDLORD" | "TENANT";
  landlordId: number | null;
  tenantId: number | null;
};

type Registration = {
  REGISTRATION_ID: number;
  FULL_NAME: string;
  EMAIL?: string;
  PHONE?: string;
  USERNAME: string;
  STATUS: string;
  SUBMITTED_AT?: string;
};

type PropertyForm = {
  address: string;
  type: string;
  squareFootage: string;
  yearBuilt: string;
  landlordId: string;
};

type UnitForm = {
  propertyId: string;
  unitNumber: string;
  bedrooms: string;
  bathrooms: string;
  rentPrice: string;
};

type TenantForm = {
  fullName: string;
  contact: string;
  email: string;
  propertyId: string;
  unitId: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  dueDay: string;
};

type RentalUnitOption = {
  PROPERTY_ID: number;
  ADDRESS?: string;
  TYPE?: string;
  UNIT_ID: number;
  UNIT_NUMBER?: string;
  BEDROOMS?: number;
  BATHROOMS?: number;
  RENT_PRICE: number;
};

type PropertyOption = {
  PROPERTY_ID: number;
  ADDRESS?: string;
  TYPE?: string;
};

type PaymentScheduleOption = {
  SCHEDULE_ID: number;
  TENANCY_ID: number;
  DUE_DATE: string;
  AMOUNT_DUE: number;
  STATUS: string;
  UNIT_NUMBER?: string;
  PROPERTY_ADDRESS?: string;
  TENANT_NAME?: string;
  IS_OVERDUE?: number;
};

type ExtensionRequest = {
  EXTENSION_ID: number;
  TENANCY_ID: number;
  REQUEST_DATE: string;
  REQUESTED_UNTIL: string;
  CURRENT_END_DATE?: string;
  STATUS: string;
  TENANT_NAME?: string;
  PROPERTY_ADDRESS?: string;
  UNIT_NUMBER?: string;
};

type ExtensionTenancyOption = {
  TENANCY_ID: number;
  CURRENT_END_DATE: string;
  MONTHLY_RENT: number;
  PROPERTY_ADDRESS?: string;
  UNIT_NUMBER?: string;
};

type ApiResponse = {
  success: boolean;
  count?: number;
  rows?: RowData[];
  message?: string;
  token?: string;
  paymentId?: number;
  user?: User;
  registrations?: Registration[];
  database?: { DATABASE_USER?: string; PDB_NAME?: string };
};

const API_BASE = `${(import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "")}/api`;
const TOKEN_KEY = "rentflow_token";
const USER_KEY = "rentflow_user";

const sections = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, tenantVisible: true },
  { key: "landlords", label: "Landlords", icon: Users, adminOnly: true },
  { key: "properties", label: "Properties", icon: Building2 },
  { key: "units", label: "Units", icon: DoorOpen },
  { key: "tenants", label: "Tenants", icon: Users },
  { key: "tenancies", label: "Tenancies", icon: FileText },
  { key: "tenancy_tenants", label: "Tenancy Tenants", icon: Link2 },
  { key: "rent_payments", label: "Rent Payments", icon: Wallet },
  { key: "payment_schedules", label: "Payment Schedules", icon: CalendarDays },
  { key: "extension_requests", label: "Extension Requests", icon: CalendarDays, tenantVisible: true },
  { key: "overdue_notices", label: "Overdue Notices", icon: Bell },
  { key: "maintenance_requests", label: "Maintenance", icon: Wrench, tenantVisible: true },
  { key: "registrations", label: "Landlord Approvals", icon: UserPlus, adminOnly: true },
];

const navigationGroups = [
  {
    label: "Workspace",
    keys: ["dashboard", "landlords", "properties", "units", "tenants", "tenancies", "tenancy_tenants"],
  },
  {
    label: "Finance & Collections",
    keys: ["rent_payments", "payment_schedules", "overdue_notices"],
  },
  {
    label: "Management",
    keys: ["extension_requests", "maintenance_requests", "registrations"],
  },
];

const titles: Record<string, string> = Object.fromEntries(
  sections.map((section) => [section.key, section.label])
);

const styles: Record<string, CSSProperties> = {
  app: {
    display: "flex", minHeight: "100vh", background: "#f2f5f7",
    color: "#202a32", fontFamily: "'DM Sans', Arial, sans-serif",
  },
  sidebar: {
    width: 248, background: "#fff", borderRight: "1px solid #e5eaed",
    padding: "20px 14px", display: "flex", flexDirection: "column",
    flexShrink: 0,
  },
  brand: {
    display: "flex", alignItems: "center", gap: 10,
    padding: "4px 10px 24px", fontSize: 20, fontWeight: 800,
    color: "#173c30", letterSpacing: "-.5px",
  },
  brandMark: {
    width: 35, height: 35, borderRadius: 11, display: "grid",
    placeItems: "center", background: "#159b4c", color: "#fff",
  },
  navButton: {
    width: "100%", border: 0, background: "transparent",
    color: "#68766f", display: "flex", alignItems: "center",
    gap: 12, padding: "11px 12px", borderRadius: 9,
    cursor: "pointer", textAlign: "left", fontSize: 12,
    fontWeight: 600, marginBottom: 3,
  },
  navActive: { background: "#e7f7ed", color: "#138c43", fontWeight: 750 },
  main: { minWidth: 0, flex: 1, padding: "22px 28px" },
  topbar: {
    display: "flex", justifyContent: "space-between",
    alignItems: "center", gap: 16, marginBottom: 22,
    padding: "15px 18px", background: "#fff",
    border: "1px solid #e6ebee", borderRadius: 13,
  },
  card: {
    background: "#fff", border: "1px solid #e4e9ec",
    borderRadius: 13, padding: 18,
    boxShadow: "0 3px 12px rgba(30,55,70,.035)",
  },
  statGrid: {
    display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
    gap: 14, marginBottom: 18,
  },
  statLabel: { color: "#829087", fontSize: 11, fontWeight: 600 },
  statValue: {
    fontSize: 26, fontWeight: 800, marginTop: 12,
    color: "#1b3026", letterSpacing: "-.6px",
  },
  tableWrap: {
    overflowX: "auto", background: "#fff",
    border: "1px solid #e4e9ec", borderRadius: 12,
    boxShadow: "0 3px 12px rgba(30,55,70,.035)",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 12, whiteSpace: "nowrap" },
  th: {
    textAlign: "left", padding: "13px 16px", background: "#f8faf9",
    color: "#738078", fontSize: 10, letterSpacing: .6,
    borderBottom: "1px solid #e8eeea",
  },
  td: {
    padding: "13px 16px", borderBottom: "1px solid #eff2f0",
    color: "#39483f", maxWidth: 330, overflow: "hidden",
    textOverflow: "ellipsis",
  },
  muted: { color: "#8a9690", fontSize: 12 },
};

const tenantFieldStyle: CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 650,
  color: "#526158",
};

const tenantInputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 11,
  border: "1px solid #dfe7e2",
  borderRadius: 8,
  marginTop: 6,
  background: "#fff",
};

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function dateOnlyTimestamp(value: unknown): number | null {
  const dateText = value instanceof Date
    ? value.toISOString().slice(0, 10)
    : typeof value === "string"
      ? value.slice(0, 10)
      : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null;
  const timestamp = Date.parse(`${dateText}T00:00:00Z`);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function formatColumn(column: string): string {
  return column.replaceAll("_", " ").toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function apiRequest(
  endpoint: string,
  token: string,
  options: RequestInit = {}
): Promise<ApiResponse> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data: ApiResponse = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
}

function AuthScreen({
  onLogin,
}: {
  onLogin: (token: string, user: User) => void;
}) {
  const activationToken = new URLSearchParams(window.location.search).get("token") || "";
  const [mode, setMode] = useState<"login" | "register" | "activate">(activationToken ? "activate" : "login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (mode === "register" || mode === "activate") {
      if (password.length < (mode === "activate" ? 8 : 4)) {
        setError(mode === "activate" ? "Password must contain at least 8 characters." : "Password must contain at least 4 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "activate") {
        const data = await apiRequest("/auth/activate", "", {
          method: "POST",
          body: JSON.stringify({ token: activationToken, password }),
        });
        setMessage(data.message || "Account activated. You can now sign in.");
        window.history.replaceState({}, document.title, window.location.pathname);
        setMode("login");
        setPassword("");
        setConfirmPassword("");
      } else if (mode === "login") {
        const data = await apiRequest("/auth/login", "", {
          method: "POST",
          body: JSON.stringify({ username, password }),
        });

        if (!data.token || !data.user) {
          throw new Error("The server did not return a valid login session.");
        }

        onLogin(data.token, data.user);
      } else {
        const data = await apiRequest("/auth/register", "", {
          method: "POST",
          body: JSON.stringify({
            fullName,
            email,
            phone,
            username,
            password,
          }),
        });

        setMessage(data.message || "Registration submitted. Wait for administrator approval.");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle: CSSProperties = {
    width: "100%", boxSizing: "border-box", padding: "12px 13px",
    border: "1px solid #dfe7e2", borderRadius: 8, fontSize: 13,
    outlineColor: "#159b4c", marginTop: 6,
  };

  const labelStyle: CSSProperties = {
    display: "block", fontSize: 12, fontWeight: 650,
    color: "#526158", marginBottom: 13,
  };

  return (
    <div className="auth-screen" style={{
      minHeight: "100vh", display: "grid", placeItems: "center",
      background: "#f2f5f7", padding: 20,
      fontFamily: "'DM Sans', Arial, sans-serif",
    }}>
      <div className="auth-card" style={{
        width: "100%", maxWidth: 430, background: "#fff",
        border: "1px solid #e4e9ec", borderRadius: 16,
        padding: 30, boxShadow: "0 12px 40px rgba(30,55,70,.07)",
      }}>
        <div style={{ ...styles.brand, padding: "0 0 24px", justifyContent: "center" }}>
          <span style={styles.brandMark}><Building2 size={19} /></span>
          <span>RentFlow</span>
        </div>

        <h1 style={{ fontSize: 23, color: "#1b3026", textAlign: "center", margin: "8px 0" }}>
          {mode === "login" ? "Welcome back" : mode === "activate" ? "Activate tenant account" : "Create landlord account"}
        </h1>
        <p style={{ ...styles.muted, textAlign: "center", marginBottom: 24 }}>
          {mode === "login"
            ? "Sign in to your property management workspace."
            : mode === "activate"
              ? "Create a password to activate your RentFlow tenant account."
              : "Register your account and wait for administrator approval."}
        </p>

        {message && (
          <div style={{
            background: "#eaf7ee", color: "#16733c", padding: 12,
            borderRadius: 8, fontSize: 12, marginBottom: 15,
          }}>{message}</div>
        )}

        {error && (
          <div style={{
            background: "#fff0ef", color: "#a13c31", padding: 12,
            borderRadius: 8, fontSize: 12, marginBottom: 15,
          }}>{error}</div>
        )}

        <form onSubmit={submit}>
          {mode === "register" && (
            <>
              <label style={labelStyle}>
                Full name
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name" style={fieldStyle} />
              </label>
              <label style={labelStyle}>
                Email address
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address" style={fieldStyle} />
              </label>
              <label style={labelStyle}>
                Phone number
                <input value={phone} onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number" style={fieldStyle} />
              </label>
            </>
          )}

          {mode !== "activate" && (
          <label style={labelStyle}>
            {mode === "login" ? "Email address or username" : "Username"}
            <input required value={username} onChange={(e) => setUsername(e.target.value)}
              placeholder={mode === "login" ? "Enter your registered email or username" : "Enter username"}
              autoComplete="username" style={fieldStyle} />
          </label>
          )}

          <label style={labelStyle}>
            Password
            <input required type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "activate" ? "Create password (minimum 8 characters)" : "Enter password"} autoComplete={mode === "login" ? "current-password" : "new-password"}
              style={fieldStyle} />
          </label>

          {mode !== "login" && (
            <label style={labelStyle}>
              Confirm password
              <input required type="password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password" style={fieldStyle} />
            </label>
          )}

          <button type="submit" disabled={loading} style={{
            width: "100%", padding: 13, border: 0, borderRadius: 8,
            background: "#159b4c", color: "#fff", fontWeight: 700,
            cursor: loading ? "wait" : "pointer", marginTop: 5,
          }}>
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : mode === "activate" ? "Activate account" : "Submit registration"}
          </button>
        </form>

        {mode !== "activate" && (
        <div style={{ textAlign: "center", fontSize: 12, marginTop: 22, color: "#718078" }}>
          {mode === "login" ? "Are you a landlord without an account?" : "Already have an account?"}
          {" "}
          <button onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
            setMessage("");
          }} style={{
            border: 0, background: "transparent", color: "#138c43",
            fontWeight: 750, cursor: "pointer",
          }}>
            {mode === "login" ? "Register here" : "Sign in"}
          </button>
        </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const hasActivationToken = new URLSearchParams(window.location.search).has("token");
  const [token, setToken] = useState(() => hasActivationToken ? "" : (localStorage.getItem(TOKEN_KEY) ?? ""));
  const [user, setUser] = useState<User | null>(() => {
    try {
      if (hasActivationToken) return null;
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) as User : null;
    } catch {
      return null;
    }
  });

  const [active, setActive] = useState("dashboard");
  const [rows, setRows] = useState<RowData[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [tenantSchedules, setTenantSchedules] = useState<RowData[]>([]);
  const [dashboardRecords, setDashboardRecords] = useState<Record<string, RowData[]>>({});
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState("Checking database...");
  const [actionMessage, setActionMessage] = useState("");
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [showUnitForm, setShowUnitForm] = useState(false);
  const [showTenantForm, setShowTenantForm] = useState(false);
  const [unpaidSchedules, setUnpaidSchedules] = useState<PaymentScheduleOption[]>([]);
  const [unpaidSchedulesLoading, setUnpaidSchedulesLoading] = useState(false);
  const [selectedScheduleId, setSelectedScheduleId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Mobile Money");
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [noticeType, setNoticeType] = useState("PAYMENT_REMINDER");
  const [noticeSubmittingId, setNoticeSubmittingId] = useState<number | null>(null);
  const [extensionOptions, setExtensionOptions] = useState<ExtensionTenancyOption[]>([]);
  const [selectedExtensionTenancy, setSelectedExtensionTenancy] = useState("");
  const [requestedUntil, setRequestedUntil] = useState("");
  const [extensionSubmitting, setExtensionSubmitting] = useState(false);
  const [extensionDecisionId, setExtensionDecisionId] = useState<number | null>(null);
  const [resendingActivationId, setResendingActivationId] = useState<number | null>(null);
  const [maintenanceUnits, setMaintenanceUnits] = useState<Array<{ UNIT_ID: number; UNIT_NUMBER?: string; ADDRESS?: string }>>([]);
  const [maintenanceUnitId, setMaintenanceUnitId] = useState("");
  const [maintenanceDescription, setMaintenanceDescription] = useState("");
  const [maintenancePriority, setMaintenancePriority] = useState("MEDIUM");
  const [maintenanceSubmitting, setMaintenanceSubmitting] = useState(false);
  const [editRecord, setEditRecord] = useState<{ resource: string; id: number; fields: Record<string, string> } | null>(null);
  const [recordSaving, setRecordSaving] = useState(false);
  const canManageRecords = user?.role === "ADMIN" || user?.role === "LANDLORD";
  const editableRecordPages = ["properties", "units", "tenants", "maintenance_requests"];
 
  const emptyTenantForm: TenantForm = {
  fullName: "",
  contact: "",
  email: "",
  propertyId: "",
  unitId: "",
  startDate: "",
  endDate: "",
  monthlyRent: "",
  dueDay: "",
};

const [tenantForm, setTenantForm] = useState<TenantForm>(emptyTenantForm);

const [tenantUnitOptions, setTenantUnitOptions] = useState<RentalUnitOption[]>([]);
const [tenantOptionsLoading, setTenantOptionsLoading] = useState(false);

  const [unitForm, setUnitForm] = useState<UnitForm>({
    propertyId: "",
    unitNumber: "",
    bedrooms: "",
    bathrooms: "",
    rentPrice: "",
  });
  const [propertyOptions, setPropertyOptions] = useState<PropertyOption[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertyForm, setPropertyForm] = useState<PropertyForm>({
    address: "",
    type: "",
    squareFootage: "",
    yearBuilt: "",
    landlordId: "",
  });

  const isAdmin = user?.role === "ADMIN";

  function handleLogin(newToken: string, newUser: User) {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setTenantSchedules([]);
    setDashboardRecords({});
    setActive("dashboard");
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
    setRows([]);
    setCounts({});
    setTenantSchedules([]);
    setDashboardRecords({});
    setActive("dashboard");
    setError("");
  }

  const loadTable = useCallback(async (table: string) => {
    if (table === "dashboard" || table === "registrations") return;

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(`/${table}`, token);
      setRows(data.rows ?? []);
      setCounts((previous) => ({
        ...previous,
        [table]: data.count ?? data.rows?.length ?? 0,
      }));
    } catch (err) {
      setRows([]);
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  function beginRecordEdit(resource: string, row: RowData) {
    const idColumns: Record<string, string> = { properties: "PROPERTY_ID", units: "UNIT_ID", tenants: "TENANT_ID", maintenance_requests: "MAINTENANCE_ID" };
    const id = Number(row[idColumns[resource]]);
    if (!Number.isSafeInteger(id) || id <= 0) { setError("This record does not have a valid ID."); return; }
    const fieldMap: Record<string, Array<[string, string]>> = {
      properties: [["address", "ADDRESS"], ["type", "TYPE"], ["squareFootage", "SQUARE_FOOTAGE"], ["yearBuilt", "YEAR_BUILT"]],
      units: [["propertyId", "PROPERTY_ID"], ["unitNumber", "UNIT_NUMBER"], ["bedrooms", "BEDROOMS"], ["bathrooms", "BATHROOMS"], ["rentPrice", "RENT_PRICE"]],
      tenants: [["fullName", "FULL_NAME"], ["contact", "CONTACT"], ["email", "EMAIL"]],
      maintenance_requests: [["description", "DESCRIPTION"], ["priority", "PRIORITY"]],
    };
    const fields = Object.fromEntries((fieldMap[resource] ?? []).map(([key, column]) => [key, row[column] == null ? "" : String(row[column])]));
    setEditRecord({ resource, id, fields });
    setError("");
    setActionMessage("");
  }

  async function saveRecordEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editRecord) return;
    setRecordSaving(true); setError(""); setActionMessage("");
    try {
      const data = await apiRequest(`/records/${editRecord.resource}/${editRecord.id}`, token, { method: "PUT", body: JSON.stringify(editRecord.fields) });
      setActionMessage(data.message || "Record updated successfully.");
      const resource = editRecord.resource;
      setEditRecord(null);
      await loadTable(resource);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update this record.");
    } finally { setRecordSaving(false); }
  }

  async function deleteRecord(resource: string, row: RowData) {
    const idColumns: Record<string, string> = { properties: "PROPERTY_ID", units: "UNIT_ID", tenants: "TENANT_ID", maintenance_requests: "MAINTENANCE_ID" };
    const id = Number(row[idColumns[resource]]);
    if (!Number.isSafeInteger(id) || id <= 0) { setError("This record does not have a valid ID."); return; }
    if (!window.confirm("Delete this record? This cannot be undone. Records with linked rental or payment history are protected.")) return;
    setError(""); setActionMessage("");
    try {
      const data = await apiRequest(`/records/${resource}/${id}`, token, { method: "DELETE" });
      setActionMessage(data.message || "Record deleted successfully.");
      await loadTable(resource);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete this record.");
    }
  }

  const loadUnpaidSchedules = useCallback(async () => {
    setUnpaidSchedulesLoading(true);
    try {
      const data = await apiRequest("/payment_schedules/unpaid", token);
      const schedules = (data.rows ?? []) as PaymentScheduleOption[];
      setUnpaidSchedules(schedules);

      setSelectedScheduleId((current) =>
        schedules.some((item) => String(item.SCHEDULE_ID) === current)
          ? current
          : schedules.length > 0
            ? String(schedules[0].SCHEDULE_ID)
            : ""
      );
    } catch (err) {
      setUnpaidSchedules([]);
      setError(err instanceof Error ? err.message : "Unable to load unpaid rent schedules.");
    } finally {
      setUnpaidSchedulesLoading(false);
    }
  }, [token]);

  const loadMaintenanceUnits = useCallback(async () => {
    try {
      const data = await apiRequest("/maintenance_requests/unit-options", token);
      const options = (data.rows ?? []) as Array<{ UNIT_ID: number; UNIT_NUMBER?: string; ADDRESS?: string }>;
      setMaintenanceUnits(options);
      setMaintenanceUnitId((current) => options.some((item) => String(item.UNIT_ID) === current) ? current : options.length ? String(options[0].UNIT_ID) : "");
    } catch (err) {
      setMaintenanceUnits([]);
      setError(err instanceof Error ? err.message : "Unable to load rental units for maintenance.");
    }
  }, [token]);

  async function submitMaintenanceRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setActionMessage("");
    const unitId = Number(maintenanceUnitId);
    if (!Number.isInteger(unitId) || unitId <= 0) { setError("Select the rental unit that needs maintenance."); return; }
    if (!maintenanceDescription.trim()) { setError("Describe the maintenance problem."); return; }
    setMaintenanceSubmitting(true);
    try {
      const data = await apiRequest("/maintenance_requests", token, { method: "POST", body: JSON.stringify({ unitId, description: maintenanceDescription.trim(), priority: maintenancePriority }) });
      setActionMessage(data.message || "Maintenance request submitted successfully.");
      setMaintenanceDescription("");
      setMaintenancePriority("MEDIUM");
      await loadTable("maintenance_requests");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit maintenance request.");
    } finally { setMaintenanceSubmitting(false); }
  }

  async function recordRentPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setActionMessage("");

    const scheduleId = Number(selectedScheduleId);
    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      setError("Select an unpaid rent schedule first.");
      return;
    }

    if (!paymentMethod.trim()) {
      setError("Select a payment method.");
      return;
    }

    setPaymentSubmitting(true);
    try {
      const data = await apiRequest("/rent_payments", token, {
        method: "POST",
        body: JSON.stringify({
          scheduleId,
          paymentMethod: paymentMethod.trim(),
        }),
      });

      setActionMessage(
        data.message || `Payment #${data.paymentId ?? ""} recorded successfully.`
      );

      await Promise.all([
        loadTable("rent_payments"),
        loadUnpaidSchedules(),
      ]);

      setSelectedScheduleId("");
      setPaymentMethod("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to record rent payment.");
    } finally {
      setPaymentSubmitting(false);
    }
  }
  async function generateOverdueNotice(scheduleId: number) {
  setError("");
  setActionMessage("");

  if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
    setError("Select a valid overdue payment schedule.");
    return;
  }

  setNoticeSubmittingId(scheduleId);

  try {
    const data = await apiRequest("/overdue_notices", token, {
      method: "POST",
      body: JSON.stringify({
        scheduleId,
        noticeType,
      }),
    });

    setActionMessage(
      data.message || `Overdue notice generated for schedule #${scheduleId}.`
    );

    await Promise.all([
      loadUnpaidSchedules(),
      loadTable("overdue_notices"),
    ]);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to generate the overdue notice."
    );
  } finally {
    setNoticeSubmittingId(null);
  }
}

  const loadExtensionOptions = useCallback(async () => {
    if (user?.role !== "TENANT") return;

    try {
      const data = await apiRequest(
        "/extension_requests/eligible-tenancies",
        token
      );

      const options = (data.rows ?? []) as ExtensionTenancyOption[];
      setExtensionOptions(options);

      setSelectedExtensionTenancy((current) =>
        options.some((item) => String(item.TENANCY_ID) === current)
          ? current
          : options.length > 0
            ? String(options[0].TENANCY_ID)
            : ""
      );
    } catch (err) {
      setExtensionOptions([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load eligible rental agreements."
      );
    }
  }, [token, user?.role]);

  async function submitExtensionRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setActionMessage("");

    const tenancyId = Number(selectedExtensionTenancy);

    if (!Number.isInteger(tenancyId) || tenancyId <= 0) {
      setError("Select a rental agreement.");
      return;
    }

    if (!requestedUntil) {
      setError("Select your requested new lease end date.");
      return;
    }

    const selected = extensionOptions.find(
      (item) => item.TENANCY_ID === tenancyId
    );

    if (!selected) {
      setError("The selected rental agreement is unavailable.");
      return;
    }

    const currentEndDate = String(selected.CURRENT_END_DATE).slice(0, 10);

    if (requestedUntil <= currentEndDate) {
      setError("The requested date must be after your current lease end date.");
      return;
    }

    setExtensionSubmitting(true);

    try {
      const data = await apiRequest("/extension_requests", token, {
        method: "POST",
        body: JSON.stringify({
          tenancyId,
          requestedUntil,
        }),
      });

      setActionMessage(
        data.message || "Your lease extension request was submitted."
      );

      setRequestedUntil("");

      await Promise.all([
        loadExtensionOptions(),
        loadTable("extension_requests"),
      ]);

      setSelectedExtensionTenancy("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit the lease extension request."
      );
    } finally {
      setExtensionSubmitting(false);
    }
  }

  async function reviewExtensionRequest(
    extensionId: number,
    decision: "APPROVED" | "REJECTED"
  ) {
    setError("");
    setActionMessage("");
    setExtensionDecisionId(extensionId);

    try {
      const data = await apiRequest(
        `/extension_requests/${extensionId}/decision`,
        token,
        {
          method: "POST",
          body: JSON.stringify({ decision }),
        }
      );

      setActionMessage(
        data.message ||
          `Lease extension request ${decision.toLowerCase()} successfully.`
      );

      await Promise.all([
        loadTable("extension_requests"),
        loadTable("tenancies"),
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process the lease extension decision."
      );
    } finally {
      setExtensionDecisionId(null);
    }
  }

  const userRole = user?.role;
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    const keys = userRole === "TENANT"
      ? ["extension_requests", "maintenance_requests", "payment_schedules"]
      : isAdmin
        ? ["landlords", "properties", "units", "tenants", "tenancies", "rent_payments", "payment_schedules", "maintenance_requests"]
        : ["properties", "units", "tenants", "tenancies", "rent_payments", "payment_schedules", "maintenance_requests"];

    try {
      const responses = await Promise.all(keys.map(async (key) => {
        const data = await apiRequest(`/${key}`, token);
        return [key, data] as const;
      }));

      setCounts(Object.fromEntries(responses.map(([key, data]) => [
        key,
        data.count ?? data.rows?.length ?? 0,
      ])));
      setDashboardRecords(Object.fromEntries(responses.map(([key, data]) => [
        key,
        data.rows ?? [],
      ])));
      if (userRole === "TENANT") {
        const schedules = responses.find(([key]) => key === "payment_schedules")?.[1];
        setTenantSchedules(schedules?.rows ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, token, userRole]);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");
    setActionMessage("");

    try {
      const data = await apiRequest("/admin/registrations/pending", token);
      setRegistrations(data.registrations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load registrations.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  async function reviewRegistration(id: number, decision: "approve" | "reject") {
    let reason = "";

    if (decision === "reject") {
      const answer = window.prompt("Enter the reason for rejecting this registration:");
      if (answer === null) return;
      reason = answer.trim();

      if (!reason) {
        setError("A rejection reason is required.");
        return;
      }
    }

    setLoading(true);
    setError("");
    setActionMessage("");

    try {
      const data = await apiRequest(`/admin/registrations/${id}/${decision}`, token, {
        method: "POST",
        body: JSON.stringify(decision === "reject" ? { reason } : {}),
      });

      setActionMessage(data.message || `Registration ${decision}d successfully.`);
      await loadRegistrations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to review registration.");
    } finally {
      setLoading(false);
    }
  }

  const loadPropertyOptions = useCallback(async () => {
    setPropertiesLoading(true);
    try {
      const data = await apiRequest("/properties", token);
      const options = (data.rows ?? []) as PropertyOption[];
      setPropertyOptions(options);
      if (options.length > 0) {
        setUnitForm((current) => ({
          ...current,
          propertyId: options.some((item) => String(item.PROPERTY_ID) === current.propertyId)
            ? current.propertyId
            : String(options[0].PROPERTY_ID),
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your properties.");
    } finally {
      setPropertiesLoading(false);
    }
  }, [token]);async function loadTenantAssignmentOptions() {
  setTenantOptionsLoading(true);
  setError("");

  try {
    const data = await apiRequest("/tenants/assignment-options", token);
    setTenantUnitOptions((data.rows ?? []) as RentalUnitOption[]);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to load your available rental units."
    );
  } finally {
    setTenantOptionsLoading(false);
  }
}


  async function createUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setActionMessage("");

    const bedrooms = unitForm.bedrooms.trim() === "" ? null : Number(unitForm.bedrooms);
    const bathrooms = unitForm.bathrooms.trim() === "" ? null : Number(unitForm.bathrooms);
    const rentPrice = Number(unitForm.rentPrice);

    if (!unitForm.propertyId || !unitForm.unitNumber.trim()) {
      setError("Select a property and enter a unit number.");
      return;
    }
    if (unitForm.unitNumber.trim().length > 30) {
      setError("Unit number or name cannot exceed 30 characters.");
      return;
    }
    if (bedrooms !== null && (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 99)) {
      setError("Bedrooms must be a whole number from 0 to 99.");
      return;
    }
    if (
      bathrooms !== null &&
      (!Number.isFinite(bathrooms) || bathrooms < 0 || bathrooms > 99.9 ||
        Math.round(bathrooms * 10) !== bathrooms * 10)
    ) {
      setError("Bathrooms must be from 0 to 99.9, in steps of 0.1.");
      return;
    }
    if (!Number.isFinite(rentPrice) || rentPrice <= 0) {
      setError("Enter a valid monthly rent amount greater than zero.");
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest("/units", token, {
        method: "POST",
        body: JSON.stringify({
          propertyId: Number(unitForm.propertyId),
          unitNumber: unitForm.unitNumber.trim(),
          bedrooms,
          bathrooms,
          rentPrice,
        }),
      });
      setActionMessage(data.message || "Rental unit registered successfully.");
      setUnitForm({ propertyId: "", unitNumber: "", bedrooms: "", bathrooms: "", rentPrice: "" });
      setShowUnitForm(false);
      await loadTable("units");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register rental unit.");
    } finally {
      setLoading(false);
    }
  }
async function createTenant(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError("");
  setActionMessage("");

  const fullName = tenantForm.fullName.trim();
  const contact = tenantForm.contact.trim();
  const email = tenantForm.email.trim();
  const monthlyRent = Number(tenantForm.monthlyRent);
  const dueDay = Number(tenantForm.dueDay);

  if (!fullName || !contact) {
    setError("Tenant full name and contact are required.");
    return;
  }

  if (!tenantForm.propertyId || !tenantForm.unitId) {
    setError("Select a property and a rental unit for this tenant.");
    return;
  }

  if (!tenantForm.startDate) {
    setError("Select the lease start date.");
    return;
  }

  if (
    tenantForm.endDate &&
    tenantForm.endDate <= tenantForm.startDate
  ) {
    setError("The lease end date must be after the start date.");
    return;
  }

  if (!Number.isFinite(monthlyRent) || monthlyRent <= 0) {
    setError("Enter a valid monthly rent greater than zero.");
    return;
  }

  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    setError("Payment due day must be a whole number from 1 to 31.");
    return;
  }

  setLoading(true);

  try {
    const data = await apiRequest("/tenants", token, {
      method: "POST",
      body: JSON.stringify({
        fullName,
        contact,
        email,
        propertyId: Number(tenantForm.propertyId),
        unitId: Number(tenantForm.unitId),
        startDate: tenantForm.startDate,
        endDate: tenantForm.endDate || null,
        monthlyRent,
        dueDay,
      }),
    });

    setActionMessage(
      data.message || "Tenant and rental agreement registered successfully."
    );

    setTenantForm(emptyTenantForm);
    setShowTenantForm(false);

    await loadTable("tenants");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to register tenant and rental agreement."
    );
  } finally {
    setLoading(false);
  }
}

  async function resendTenantActivation(tenantId: number) {
    setError("");
    setActionMessage("");
    setResendingActivationId(tenantId);

    try {
      const data = await apiRequest(
        `/tenants/${tenantId}/resend-activation`,
        token,
        { method: "POST" }
      );
      setActionMessage(data.message || "A new tenant activation email was sent.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend the tenant activation email."
      );
    } finally {
      setResendingActivationId(null);
      await loadTable("tenants");
    }
  }

  async function createProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setActionMessage("");

    if (!propertyForm.address.trim() || !propertyForm.type.trim()) {
      setError("Property address and type are required.");
      return;
    }

    if (isAdmin && (!propertyForm.landlordId || Number(propertyForm.landlordId) <= 0)) {
      setError("Enter a valid landlord ID for this property.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        address: propertyForm.address.trim(),
        type: propertyForm.type.trim(),
        squareFootage: propertyForm.squareFootage
          ? Number(propertyForm.squareFootage)
          : null,
        yearBuilt: propertyForm.yearBuilt
          ? Number(propertyForm.yearBuilt)
          : null,
        ...(isAdmin ? { landlordId: Number(propertyForm.landlordId) } : {}),
      };

      const data = await apiRequest("/properties", token, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setActionMessage(data.message || "Property registered successfully.");
      setPropertyForm({
        address: "",
        type: "",
        squareFootage: "",
        yearBuilt: "",
        landlordId: "",
      });
      setShowPropertyForm(false);
      await loadTable("properties");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register property.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((response) => response.json())
      .then((data: ApiResponse) => setDbStatus(
        data.success
          ? `${data.database?.DATABASE_USER ?? "Oracle"} · ${data.database?.PDB_NAME ?? "Connected"}`
          : "Database unavailable"
      ))
      .catch(() => setDbStatus("Backend unavailable"));
  }, []);

  useEffect(() => {
    if (active === "units" && token) {
      const timer = window.setTimeout(() => {
        void loadPropertyOptions();
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [active, token, loadPropertyOptions]);

  useEffect(() => {
    if (active === "rent_payments" && token) {
      const timer = window.setTimeout(() => {
        void loadUnpaidSchedules();
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [active, token, loadUnpaidSchedules]);

  useEffect(() => {
    if (active === "maintenance_requests" && token) {
      const timer = window.setTimeout(() => { void loadMaintenanceUnits(); }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [active, token, loadMaintenanceUnits]);

  useEffect(() => {
    if (
      active === "extension_requests" &&
      token &&
      user?.role === "TENANT"
    ) {
      const timer = window.setTimeout(() => {
        void loadExtensionOptions();
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [active, token, user?.role, loadExtensionOptions]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!token || !user) return;

    const timer = window.setTimeout(() => {
      if (active === "dashboard") {
        void loadDashboard();
      } else if (active === "registrations" && isAdmin) {
        void loadRegistrations();
      } else {
        void loadTable(active);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [active, token, user, isAdmin, loadDashboard, loadRegistrations, loadTable]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;

    return rows.filter((row) =>
      Object.values(row).some((value) =>
        displayValue(value).toLowerCase().includes(term)
      )
    );
  }, [rows, search]);

  const tenantRentBreakdown = useMemo(() => {
    const paid = tenantSchedules.filter((schedule) =>
      String(schedule.STATUS ?? "").trim().toUpperCase() === "PAID"
    ).length;
    const overdue = tenantSchedules.filter((schedule) => {
      const status = String(schedule.STATUS ?? "").trim().toUpperCase();
      return status !== "PAID" &&
        (status === "OVERDUE" || schedule.IS_OVERDUE === 1 || schedule.IS_OVERDUE === "1");
    }).length;

    return {
      paid,
      overdue,
      open: tenantSchedules.length - paid - overdue,
      total: tenantSchedules.length,
    };
  }, [tenantSchedules]);

  const portfolioInsights = useMemo(() => {
    const units = dashboardRecords.units ?? [];
    const tenancies = dashboardRecords.tenancies ?? [];
    const schedules = dashboardRecords.payment_schedules ?? [];
    const payments = dashboardRecords.rent_payments ?? [];
    const maintenance = dashboardRecords.maintenance_requests ?? [];
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const nextThirtyDays = today + 30 * 24 * 60 * 60 * 1000;

    const activeTenancies = tenancies.filter((tenancy) => {
      const start = dateOnlyTimestamp(tenancy.START_DATE);
      const end = dateOnlyTimestamp(tenancy.END_DATE);
      return start !== null && start <= today && (end === null || end >= today);
    });
    const occupiedUnitIds = new Set(activeTenancies.map((tenancy) => String(tenancy.UNIT_ID)));
    const occupiedUnits = units.filter((unit) => occupiedUnitIds.has(String(unit.UNIT_ID))).length;
    const paidSchedules = schedules.filter((schedule) =>
      String(schedule.STATUS ?? "").trim().toUpperCase() === "PAID"
    );
    const overdueSchedules = schedules.filter((schedule) => {
      const status = String(schedule.STATUS ?? "").trim().toUpperCase();
      return status !== "PAID" &&
        (status === "OVERDUE" || Number(schedule.IS_OVERDUE) === 1);
    });
    const expiringLeases = activeTenancies.filter((tenancy) => {
      const end = dateOnlyTimestamp(tenancy.END_DATE);
      return end !== null && end >= today && end <= nextThirtyDays;
    }).length;
    const highPriorityMaintenance = maintenance.filter((request) =>
      ["HIGH", "URGENT"].includes(String(request.PRIORITY ?? "").trim().toUpperCase())
    ).length;

    const monthTotals = new Map<string, number>();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
      monthTotals.set(month.toISOString().slice(0, 7), 0);
    }
    payments.forEach((payment) => {
      const timestamp = dateOnlyTimestamp(payment.PAYMENT_DATE);
      if (timestamp === null) return;
      const monthKey = new Date(timestamp).toISOString().slice(0, 7);
      if (!monthTotals.has(monthKey)) return;
      const amount = Number(payment.AMOUNT ?? 0);
      if (Number.isFinite(amount)) {
        monthTotals.set(monthKey, (monthTotals.get(monthKey) ?? 0) + amount);
      }
    });
    const recentCollections = Array.from(monthTotals, ([key, amount]) => ({
      key,
      amount,
      label: new Date(`${key}-01T00:00:00Z`).toLocaleDateString(undefined, { month: "short" }),
    }));

    return {
      occupiedUnits,
      vacantUnits: Math.max(0, units.length - occupiedUnits),
      occupancyRate: units.length ? Math.round((occupiedUnits / units.length) * 100) : null,
      paidSchedules: paidSchedules.length,
      openSchedules: Math.max(0, schedules.length - paidSchedules.length - overdueSchedules.length),
      overdueSchedules: overdueSchedules.length,
      overdueAmount: overdueSchedules.reduce((total, schedule) => {
        const amount = Number(schedule.AMOUNT_DUE ?? 0);
        return total + (Number.isFinite(amount) ? amount : 0);
      }, 0),
      scheduleCount: schedules.length,
      expiringLeases,
      highPriorityMaintenance,
      recentCollections,
      largestMonthlyCollection: Math.max(1, ...recentCollections.map(({ amount }) => amount)),
      currentMonthCollection: recentCollections[recentCollections.length - 1]?.amount ?? 0,
    };
  }, [dashboardRecords]);
  const portfolioAlerts = useMemo(() => [
    {
      title: "Overdue rent",
      detail: `${portfolioInsights.overdueAmount.toLocaleString()} RWF outstanding`,
      count: portfolioInsights.overdueSchedules,
      section: "payment_schedules",
      Icon: Wallet,
    },
    {
      title: "High-priority maintenance",
      detail: "Requests marked high or urgent",
      count: portfolioInsights.highPriorityMaintenance,
      section: "maintenance_requests",
      Icon: Wrench,
    },
    {
      title: "Leases ending in 30 days",
      detail: "Review renewals before they expire",
      count: portfolioInsights.expiringLeases,
      section: "tenancies",
      Icon: CalendarDays,
    },
  ].filter((item) => item.count > 0), [portfolioInsights]);

  const columns = useMemo(
    () => rows.length ? Object.keys(rows[0]) : [],
    [rows]
  );

  const tenantPropertyOptions = useMemo(() => {
  const map = new Map<number, PropertyOption>();

  tenantUnitOptions.forEach((unit) => {
    if (!map.has(unit.PROPERTY_ID)) {
      map.set(unit.PROPERTY_ID, {
        PROPERTY_ID: unit.PROPERTY_ID,
        ADDRESS: unit.ADDRESS,
        TYPE: unit.TYPE,
      });
    }
  });

  return Array.from(map.values());
}, [tenantUnitOptions]);

const overdueSchedules = useMemo(() => {
  return unpaidSchedules.filter((schedule) => {
    const status = String(schedule.STATUS || "").toUpperCase();

    if (status === "PAID") return false;
    if (status === "OVERDUE") return true;

    if (Number(schedule.IS_OVERDUE) === 1) return true;

    const dueDate = new Date(schedule.DUE_DATE);
    if (Number.isNaN(dueDate.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    return dueDate < today;
  });
}, [unpaidSchedules]);

const overdueTotal = useMemo(
  () => overdueSchedules.reduce(
    (total, schedule) => total + Number(schedule.AMOUNT_DUE || 0),
    0
  ),
  [overdueSchedules]
);

function getDaysOverdue(dueDateValue: string): number {
  const dueDate = new Date(dueDateValue);
  if (Number.isNaN(dueDate.getTime())) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);

  return Math.max(
    0,
    Math.floor((today.getTime() - dueDate.getTime()) / 86400000)
  );
}
const tenantAvailableUnits = useMemo(
  () => tenantUnitOptions.filter(
    (unit) => String(unit.PROPERTY_ID) === tenantForm.propertyId
  ),
  [tenantUnitOptions, tenantForm.propertyId]
);

  const changePage = (key: string) => {
    setActive(key);
    setSearch("");
    setError("");
    setActionMessage("");
    setMobileOpen(false);
  };

  const activeGroup = navigationGroups.find(
    (group) => group.keys.includes(active)
  )?.label ?? "Workspace";

  if (!token || !user) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  const visibleSections = sections.filter(
    (section) =>
      (!section.adminOnly || isAdmin) &&
      (user.role !== "TENANT" || section.tenantVisible)
  );

  return (
    <div className="app-shell" style={styles.app}>
      {mobileOpen && (
        <button className="mobile-menu-overlay" aria-label="Close menu" onClick={() => setMobileOpen(false)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,.25)",
            border: 0, zIndex: 5,
          }} />
      )}

      <aside className={mobileOpen ? "app-sidebar is-open" : "app-sidebar"}
        style={{
          ...styles.sidebar,
          position: mobileOpen ? "fixed" : "relative",
          zIndex: 6, top: 0, bottom: 0, left: 0,
          display: mobileOpen ? "flex" : undefined,
          transform: mobileOpen ? "translateX(0)" : undefined,
        }}>
        <div className="brand-lockup" style={styles.brand}>
          <span style={styles.brandMark}><Building2 size={19} /></span>
          <span className="brand-copy">
            <strong>RentFlow</strong>
            <small>PROPERTY MANAGEMENT</small>
          </span>
        </div>

        <div className="workspace-switch">
          <span className="workspace-initial">
            {user.username.charAt(0).toUpperCase()}
          </span>
          <span className="workspace-copy">
            <strong>{user.username}</strong>
            <small>{user.role}</small>
          </span>
          <ShieldCheck size={15} />
        </div>

        <nav style={{ flex: 1, overflowY: "auto" }}>
          {navigationGroups.map((group) => {
            const groupSections = visibleSections.filter(
              (item) => group.keys.includes(item.key)
            );

            if (groupSections.length === 0) return null;

            return (
              <section className="nav-group" key={group.label}>
                <div className="nav-group-label">{group.label}</div>

                {groupSections.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button key={item.key}
                      onClick={() => changePage(item.key)}
                      style={{
                        ...styles.navButton,
                        ...(active === item.key ? styles.navActive : {}),
                      }}>
                      <Icon size={17} />
                      <span>{item.label}</span>
                      {active === item.key && (
                        <ChevronRight size={15} style={{ marginLeft: "auto" }} />
                      )}
                    </button>
                  );
                })}
              </section>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="sidebar-database">
            <div className="database-label"><Database size={14} /> Oracle Database</div>
            <div className="database-status">{dbStatus}</div>
          </div>
        )}

        <button onClick={logout} style={{
          ...styles.navButton, color: "#b5473d", marginTop: 15,
        }}>
          <LogOut size={17} /> <span>Sign out</span>
        </button>
      </aside>

      <main className="app-main" style={styles.main}>
        <header className="app-topbar" style={styles.topbar}>
          <div className="breadcrumb">
            <button className="menu-trigger" onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              style={{
                border: 0, background: "transparent",
                cursor: "pointer", display: "none",
              }}>
              <Menu size={19} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{titles[active] ?? "Dashboard"}</strong>
          </div>

          <div className="topbar-tools">
            {active !== "dashboard" && active !== "registrations" && (
              <label className="global-search">
                <Search size={16} />
                <input value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${titles[active]?.toLowerCase()}...`} />
              </label>
            )}

            {isAdmin && (
              <span className="connection-pill">
                <CheckCircle2 size={15} />
                <span>
                  {dbStatus.includes("Connected") || dbStatus.includes("JEAN_ADMIN")
                    ? "Oracle connected" : dbStatus}
                </span>
              </span>
            )}

            <div className="profile-chip" aria-label="Workspace profile">
              <span className="profile-avatar">
                {user.username.charAt(0).toUpperCase()}
              </span>
              <span className="profile-copy">
                <strong>{user.username}</strong>
                <small>{user.role}</small>
              </span>
              <button onClick={logout} title="Sign out"
                style={{ border: 0, background: "transparent", cursor: "pointer" }}>
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <div className="eyebrow">{activeGroup}</div>
            <h1>{titles[active] ?? "Dashboard"}</h1>
            <p>
              {active === "dashboard"
                ? "Overview of your rental management database"
                : active === "registrations"
                  ? "Review landlord account registration requests."
                  : `View ${titles[active]?.toLowerCase()} records retrieved directly from your Oracle database.`}
            </p>
          </div>

          <button className="refresh-button"
            onClick={() => {
  if (active === "dashboard") {
    void loadDashboard();
  } else if (active === "registrations") {
    void loadRegistrations();
  } else if (active === "overdue_notices") {
    void Promise.all([
      loadUnpaidSchedules(),
      loadTable("overdue_notices"),
    ]);
  } else {
    void loadTable(active);
  }
}}
          >

          </button>

        </section>

        {error && (
          <div style={{
            ...styles.card, borderColor: "#f2d6d2", color: "#a13c31",
            marginBottom: 16, display: "flex", gap: 9, alignItems: "center",
          }}>
            <CircleAlert size={17} /> {error}
          </div>
        )}

        {actionMessage && (
          <div style={{
            ...styles.card, borderColor: "#ccebd6", color: "#16733c",
            marginBottom: 16, display: "flex", gap: 9, alignItems: "center",
          }}>
            <CheckCircle2 size={17} /> {actionMessage}
          </div>
        )}

        {active === "dashboard" ? (
          <>
            <div className="stat-grid" style={styles.statGrid}>
              {[
                ...(user.role === "TENANT"
                  ? [
                      { label: "Extension Requests", key: "extension_requests", Icon: CalendarDays },
                      { label: "Maintenance Requests", key: "maintenance_requests", Icon: Wrench },
                    ]
                  : [
                      ...(isAdmin
                        ? [{ label: "Landlords", key: "landlords", Icon: Users }]
                        : []),
                      { label: "Properties", key: "properties", Icon: Building2 },
                      { label: "Rental Units", key: "units", Icon: DoorOpen },
                      { label: "Tenants", key: "tenants", Icon: Users },
                      { label: "Tenancies", key: "tenancies", Icon: FileText },
                      { label: "Rent Payments", key: "rent_payments", Icon: Wallet },
                      { label: "Maintenance Requests", key: "maintenance_requests", Icon: Wrench },
                    ]),
              ].map(({ label, key, Icon }) => {

                return (
                  <div key={key} className="stat-card" style={styles.card}>
                    <div style={{
                      display: "flex", justifyContent: "space-between",
                      alignItems: "center",
                    }}>
                      <span style={styles.statLabel}>{label}</span>
                      <span style={{
                        background: "#eaf5ef", color: "#16845d",
                        borderRadius: 9, padding: 8,
                      }}>
                        <Icon size={17} />
                      </span>
                    </div>
                    <div style={styles.statValue}>{counts[key] ?? "—"}</div>
                    <div style={{ ...styles.muted, marginTop: 5 }}>Records in Oracle</div>
                  </div>
                );
              })}
            </div>

            {user.role === "TENANT" ? (
              <section className="tenant-dashboard">
                <div className="tenant-rent-panel" style={styles.card}>
                  <div className="tenant-insight-heading">
                    <div>
                      <span className="tenant-insight-kicker">RENT SNAPSHOT</span>
                      <h2>Your rent rhythm</h2>
                      <p>See how your scheduled rent is progressing.</p>
                    </div>
                    <div className="tenant-paid-total">
                      <strong>{tenantRentBreakdown.paid}<span>/{tenantRentBreakdown.total}</span></strong>
                      <small>marked paid</small>
                    </div>
                  </div>

                  {tenantRentBreakdown.total > 0 ? (
                    <div className="tenant-rent-chart" aria-label="Rent schedule status chart">
                      {[
                        { label: "Paid", value: tenantRentBreakdown.paid, color: "paid" },
                        { label: "Open", value: tenantRentBreakdown.open, color: "open" },
                        { label: "Overdue", value: tenantRentBreakdown.overdue, color: "late" },
                      ].map((item) => (
                        <div className="tenant-chart-row" key={item.label}>
                          <div className="tenant-chart-label">
                            <span className={`tenant-chart-dot ${item.color}`} />
                            <span>{item.label}</span>
                            <strong>{item.value}</strong>
                          </div>
                          <div
                            className="tenant-chart-track"
                            role="img"
                            aria-label={`${item.label}: ${item.value} of ${tenantRentBreakdown.total} schedules`}
                          >
                            <span
                              className={`tenant-chart-bar ${item.color}`}
                              style={{ width: `${(item.value / tenantRentBreakdown.total) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="tenant-chart-empty">
                      No rent schedules are linked to your account yet.
                    </div>
                  )}
                  <p className="tenant-insight-foot">
                    Status is based on your rent schedules in the database.
                  </p>
                </div>

                <div className="tenant-activity-panel" style={styles.card}>
                  <span className="tenant-insight-kicker">YOUR ACTIVITY</span>
                  <h2>Requests you have made</h2>
                  <div className="tenant-activity-list">
                    <div>
                      <span className="tenant-activity-icon extension"><CalendarDays size={17} /></span>
                      <span><strong>Lease extensions</strong><small>Requests submitted</small></span>
                      <b>{counts.extension_requests ?? "—"}</b>
                    </div>
                    <div>
                      <span className="tenant-activity-icon maintenance"><Wrench size={17} /></span>
                      <span><strong>Maintenance</strong><small>Requests submitted</small></span>
                      <b>{counts.maintenance_requests ?? "—"}</b>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <section className="portfolio-dashboard">
                <div className="portfolio-dashboard-heading">
                  <div>
                    <span className="tenant-insight-kicker">PROPERTY OPERATIONS</span>
                  </div>
                  <span className={`portfolio-health-pill ${
                    portfolioInsights.overdueSchedules + portfolioInsights.highPriorityMaintenance +
                    portfolioInsights.expiringLeases > 0 ? "attention" : "clear"
                  }`}>
                    {loading
                      ? "Updating insights"
                      : portfolioInsights.overdueSchedules + portfolioInsights.highPriorityMaintenance +
                          portfolioInsights.expiringLeases > 0
                        ? "Attention needed"
                        : "No urgent alerts"}
                  </span>
                </div>

                <div className="portfolio-kpi-grid">
                  <article className="portfolio-kpi-card">
                    <span>OCCUPANCY</span>
                    <strong>{portfolioInsights.occupancyRate === null ? "—" : `${portfolioInsights.occupancyRate}%`}</strong>
                    <small>
                      {portfolioInsights.occupiedUnits} occupied · {portfolioInsights.vacantUnits} available
                    </small>
                    <div className="portfolio-kpi-track">
                      <i style={{ width: `${portfolioInsights.occupancyRate ?? 0}%` }} />
                    </div>
                  </article>
                  <article className="portfolio-kpi-card">
                    <span>RENT SCHEDULES PAID</span>
                    <strong>
                      {portfolioInsights.scheduleCount
                        ? `${Math.round((portfolioInsights.paidSchedules / portfolioInsights.scheduleCount) * 100)}%`
                        : "—"}
                    </strong>
                    <small>
                      {portfolioInsights.paidSchedules} paid · {portfolioInsights.overdueSchedules} overdue
                    </small>
                    <div className="portfolio-kpi-track">
                      <i style={{
                        width: `${portfolioInsights.scheduleCount
                          ? (portfolioInsights.paidSchedules / portfolioInsights.scheduleCount) * 100
                          : 0}%`,
                      }} />
                    </div>
                  </article>
                  <article className="portfolio-kpi-card collected">
                    <span>COLLECTED THIS MONTH</span>
                    <strong>{portfolioInsights.currentMonthCollection.toLocaleString()} <small>RWF</small></strong>
                    <small>From the latest recorded rent payments</small>
                    <Wallet size={19} />
                  </article>
                </div>

                <div className="portfolio-chart-grid">
                  <div className="portfolio-panel">
                    <div className="portfolio-panel-heading">
                      <div>
                        <h3>Collection trend</h3>
                        <p>Rent received across the last six months</p>
                      </div>
                      <span className="portfolio-panel-icon"><Wallet size={16} /></span>
                    </div>
                    {dashboardRecords.rent_payments?.length ? (
                      <div className="collection-trend-chart" aria-label="Monthly rent collection chart">
                        {portfolioInsights.recentCollections.map((month) => (
                          <div className="collection-month" key={month.key}>
                            <strong title={`${month.amount.toLocaleString()} RWF`}>
                              {month.amount > 0 ? month.amount.toLocaleString() : "—"}
                            </strong>
                            <div className="collection-month-track">
                              <i style={{
                                height: `${month.amount
                                  ? Math.max(5, (month.amount / portfolioInsights.largestMonthlyCollection) * 100)
                                  : 2}%`,
                              }} />
                            </div>
                            <small>{month.label}</small>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="portfolio-empty">No rent payments have been recorded yet.</div>
                    )}
                  </div>

                  <div className="portfolio-panel">
                    <div className="portfolio-panel-heading">
                      <div>
                        <h3>Rent schedule health</h3>
                        <p>Schedules grouped by current status</p>
                      </div>
                      <span className="portfolio-panel-icon"><CircleAlert size={16} /></span>
                    </div>
                    {portfolioInsights.scheduleCount ? (
                      <div className="schedule-health-list">
                        {[
                          { label: "Paid", value: portfolioInsights.paidSchedules, tone: "paid" },
                          { label: "Open", value: portfolioInsights.openSchedules, tone: "open" },
                          { label: "Overdue", value: portfolioInsights.overdueSchedules, tone: "overdue" },
                        ].map((item) => (
                          <div className="schedule-health-row" key={item.label}>
                            <div><span className={`schedule-health-dot ${item.tone}`} />{item.label}<strong>{item.value}</strong></div>
                            <div className="schedule-health-track">
                              <i
                                className={item.tone}
                                style={{ width: `${(item.value / portfolioInsights.scheduleCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                        {portfolioInsights.overdueSchedules > 0 && (
                          <p className="overdue-value">
                            {portfolioInsights.overdueAmount.toLocaleString()} RWF currently overdue
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="portfolio-empty">No rent schedules to summarize yet.</div>
                    )}
                  </div>
                </div>

                <div className="portfolio-panel attention-panel">
                  <div className="portfolio-panel-heading">
                    <div>
                      <h3>Needs your attention</h3>
                      <p>Jump directly to the records behind each signal.</p>
                    </div>
                    <span className="portfolio-panel-icon attention-icon"><Bell size={16} /></span>
                  </div>
                  {portfolioAlerts.length ? (
                    <div className="portfolio-alert-list">
                      {portfolioAlerts.map(({ title, detail, count, section, Icon }) => (
                        <button
                          className="portfolio-alert-row"
                          key={title}
                          onClick={() => setActive(section)}
                          type="button"
                        >
                          <span className="portfolio-alert-icon"><Icon size={16} /></span>
                          <span className="portfolio-alert-copy"><strong>{title}</strong><small>{detail}</small></span>
                          <b>{count}</b>
                          <ChevronRight size={15} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="portfolio-all-clear">
                      <CheckCircle2 size={19} />
                      <span>No overdue rent, urgent maintenance, or leases ending soon.</span>
                    </div>
                  )}
                  <div className="portfolio-shortcuts">
                    <button type="button" onClick={() => setActive("units")}>Manage units <ChevronRight size={14} /></button>
                    <button type="button" onClick={() => setActive("rent_payments")}>View payments <ChevronRight size={14} /></button>
                    <button type="button" onClick={() => setActive("maintenance_requests")}>Open maintenance <ChevronRight size={14} /></button>
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          (active === "registrations" && isAdmin) ||
          active === "extension_requests"
        ) ? (
          <section
            className="records-panel"
            style={
              active === "extension_requests"
                ? { ...styles.card, border: 0, padding: 0, boxShadow: "none" }
                : styles.card
            }
          >
            {active === "registrations" && (
              <div className="records-panel-heading">
                <div>
                  <h2>Pending landlord registrations</h2>
                  <p>
                    {loading ? "Loading requests..." : `${registrations.length} pending requests`}
                  </p>
                </div>
                <span className="api-pill"><ShieldCheck size={13} /> Admin review</span>
              </div>
            )}

            {loading && active !== "extension_requests" ? (
              <div style={{ padding: 40, textAlign: "center" }}>
                <Loader2 size={24} className="spin" />
                <p style={styles.muted}>Loading registration requests...</p>
              </div>
            ) : registrations.length === 0 && active !== "extension_requests" ? (
              <div style={{ padding: 40, textAlign: "center" }}>
                <CheckCircle2 size={25} color="#16845d" />
                <p style={{ fontWeight: 700 }}>No pending registrations</p>
                <p style={styles.muted}>New landlord registration requests will appear here.</p>
              </div>
            ) : active === "extension_requests" ? (
              <section className="records-panel" style={styles.card}>
                {user.role === "TENANT" && (
                  <div style={{ marginBottom: 24 }}>
                    <h2 style={{ margin: "0 0 8px", fontSize: 16, color: "#24352b" }}>
                      Request a lease extension
                    </h2>

                    <p style={{ ...styles.muted, lineHeight: 1.6 }}>
                      Request permission to remain in your rental unit beyond your
                      current lease end date. Your landlord must approve the request.
                    </p>

                    <form
                      onSubmit={submitExtensionRequest}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: 12,
                        padding: 16,
                        border: "1px solid #e4e9ec",
                        borderRadius: 11,
                        background: "#fbfdfb",
                      }}
                    >
                      <label style={tenantFieldStyle}>
                        Rental agreement *
                        <select
                          required
                          value={selectedExtensionTenancy}
                          disabled={extensionOptions.length === 0}
                          onChange={(event) => {
                            setSelectedExtensionTenancy(event.target.value);
                            setRequestedUntil("");
                          }}
                          style={tenantInputStyle}
                        >
                          <option value="">Select rental agreement</option>

                          {extensionOptions.map((item) => (
                            <option
                              key={item.TENANCY_ID}
                              value={item.TENANCY_ID}
                            >
                              Agreement #{item.TENANCY_ID}
                              {" · "}
                              {item.PROPERTY_ADDRESS || "Property"}
                              {" · "}
                              {item.UNIT_NUMBER || "Unit"}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label style={tenantFieldStyle}>
                        Requested new lease end date *
                        <input
                          required
                          type="date"
                          min={(() => {
                            const selected = extensionOptions.find(
                              (item) =>
                                String(item.TENANCY_ID) === selectedExtensionTenancy
                            );

                            if (!selected) return undefined;

                            const date = new Date(
                              `${String(selected.CURRENT_END_DATE).slice(0, 10)}T00:00:00`
                            );

                            date.setDate(date.getDate() + 1);

                            const year = date.getFullYear();
                            const month = String(date.getMonth() + 1).padStart(2, "0");
                            const day = String(date.getDate()).padStart(2, "0");

                            return `${year}-${month}-${day}`;
                          })()}
                          value={requestedUntil}
                          onChange={(event) => setRequestedUntil(event.target.value)}
                          style={tenantInputStyle}
                        />
                      </label>

                      {(() => {
                        const selected = extensionOptions.find(
                          (item) =>
                            String(item.TENANCY_ID) === selectedExtensionTenancy
                        );

                        if (!selected) return null;

                        return (
                          <div
                            style={{
                              gridColumn: "1 / -1",
                              padding: 13,
                              background: "#fff",
                              border: "1px solid #e8eeea",
                              borderRadius: 9,
                            }}
                          >
                            <div style={styles.statLabel}>Current lease end date</div>
                            <strong style={{ display: "block", marginTop: 5 }}>
                              {String(selected.CURRENT_END_DATE).slice(0, 10)}
                            </strong>

                            <div style={{ ...styles.statLabel, marginTop: 12 }}>
                              Monthly rent
                            </div>
                            <strong style={{ display: "block", marginTop: 5 }}>
                              {Number(selected.MONTHLY_RENT).toLocaleString()} RWF
                            </strong>
                          </div>
                        );
                      })()}

                      {extensionOptions.length === 0 && (
                        <p style={{ ...styles.muted, gridColumn: "1 / -1" }}>
                          No eligible fixed-term rental agreements are available for
                          an extension request.
                        </p>
                      )}

                      <div style={{ gridColumn: "1 / -1" }}>
                        <button
                          type="submit"
                          disabled={extensionSubmitting || extensionOptions.length === 0}
                          style={{
                            border: 0,
                            borderRadius: 8,
                            padding: "11px 16px",
                            background: "#159b4c",
                            color: "#fff",
                            fontWeight: 700,
                            cursor: extensionSubmitting ? "wait" : "pointer",
                          }}
                        >
                          {extensionSubmitting
                            ? "Submitting request..."
                            : "Submit Extension Request"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="records-panel-heading">
                  <div>
                    <h2>
                      {user.role === "LANDLORD"
                        ? "Tenant extension requests"
                        : "Extension request history"}
                    </h2>
                    <p>
                      {loading
                        ? "Loading requests..."
                        : `${filteredRows.length} requests found`}
                    </p>
                  </div>

                  <span className="api-pill">
                    <CheckCircle2 size={13} /> Oracle API
                  </span>
                </div>

                {loading ? (
                  <div style={{ padding: 40, textAlign: "center" }}>
                    <Loader2 size={24} className="spin" />
                    <p style={styles.muted}>Loading extension requests...</p>
                  </div>
                ) : filteredRows.length === 0 ? (
                  <div style={{ padding: 40, textAlign: "center" }}>
                    <CalendarDays size={27} color="#a2afa7" />
                    <p style={{ fontWeight: 700 }}>No extension requests found</p>
                    <p style={styles.muted}>
                      Submitted lease extension requests will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="record-table-wrap" style={styles.tableWrap}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          {[
                            "Request ID",
                            "Tenant",
                            "Property",
                            "Unit",
                            "Current End Date",
                            "Requested Until",
                            "Status",
                            ...(user.role === "LANDLORD" ? ["Actions"] : []),
                          ].map((heading) => (
                            <th key={heading} style={styles.th}>
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {filteredRows.map((row, index) => {
                          const request = row as ExtensionRequest;
                          const extensionId = Number(request.EXTENSION_ID);
                          const status = String(request.STATUS || "").toUpperCase();
                          const isPending = status === "PENDING";

                          return (
                            <tr key={extensionId || index}>
                              <td style={styles.td}>#{extensionId}</td>
                              <td style={styles.td}>
                                {displayValue(request.TENANT_NAME)}
                              </td>
                              <td style={styles.td}>
                                {displayValue(request.PROPERTY_ADDRESS)}
                              </td>
                              <td style={styles.td}>
                                {displayValue(request.UNIT_NUMBER)}
                              </td>
                              <td style={styles.td}>
                                {displayValue(request.CURRENT_END_DATE)}
                              </td>
                              <td style={styles.td}>
                                {displayValue(request.REQUESTED_UNTIL)}
                              </td>
                              <td style={styles.td}>
                                <span
                                  style={{
                                    display: "inline-block",
                                    padding: "5px 9px",
                                    borderRadius: 20,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    background:
                                      status === "APPROVED"
                                        ? "#e7f7ed"
                                        : status === "REJECTED"
                                          ? "#fff0ef"
                                          : "#fff7e8",
                                    color:
                                      status === "APPROVED"
                                        ? "#138c43"
                                        : status === "REJECTED"
                                          ? "#b5473d"
                                          : "#a66b16",
                                  }}
                                >
                                  {status}
                                </span>
                              </td>

                              {user.role === "LANDLORD" && (
                                <td style={styles.td}>
                                  {isPending ? (
                                    <div style={{ display: "flex", gap: 7 }}>
                                      <button
                                        disabled={extensionDecisionId === extensionId}
                                        onClick={() =>
                                          void reviewExtensionRequest(
                                            extensionId,
                                            "APPROVED"
                                          )
                                        }
                                        style={{
                                          border: 0,
                                          borderRadius: 7,
                                          padding: "8px 10px",
                                          background: "#e7f7ed",
                                          color: "#138c43",
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        <Check size={13} /> Approve
                                      </button>

                                      <button
                                        disabled={extensionDecisionId === extensionId}
                                        onClick={() =>
                                          void reviewExtensionRequest(
                                            extensionId,
                                            "REJECTED"
                                          )
                                        }
                                        style={{
                                          border: 0,
                                          borderRadius: 7,
                                          padding: "8px 10px",
                                          background: "#fff0ef",
                                          color: "#b5473d",
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        <XCircle size={13} /> Reject
                                      </button>
                                    </div>
                                  ) : (
                                    <span style={styles.muted}>Reviewed</span>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : (
              <div className="record-table-wrap" style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {["Full Name", "Username", "Email", "Phone", "Submitted", "Actions"].map((heading) => (
                        <th key={heading} style={styles.th}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((registration) => (
                      <tr key={registration.REGISTRATION_ID}>
                        <td style={styles.td}>{registration.FULL_NAME}</td>
                        <td style={styles.td}>{registration.USERNAME}</td>
                        <td style={styles.td}>{registration.EMAIL || "—"}</td>
                        <td style={styles.td}>{registration.PHONE || "—"}</td>
                        <td style={styles.td}>
                          {registration.SUBMITTED_AT
                            ? new Date(registration.SUBMITTED_AT).toLocaleDateString()
                            : "—"}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button disabled={loading}
                              onClick={() => void reviewRegistration(registration.REGISTRATION_ID, "approve")}
                              title="Approve registration"
                              style={{
                                border: 0, borderRadius: 7, padding: "8px 10px",
                                background: "#e7f7ed", color: "#138c43",
                                cursor: "pointer", display: "flex", gap: 5,
                                alignItems: "center", fontWeight: 700,
                              }}>
                              <Check size={14} /> Approve
                            </button>
                            <button disabled={loading}
                              onClick={() => void reviewRegistration(registration.REGISTRATION_ID, "reject")}
                              title="Reject registration"
                              style={{
                                border: 0, borderRadius: 7, padding: "8px 10px",
                                background: "#fff0ef", color: "#b5473d",
                                cursor: "pointer", display: "flex", gap: 5,
                                alignItems: "center", fontWeight: 700,
                              }}>
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className="records-panel" style={styles.card}>
            {active === "rent_payments" && (
              <div style={{ marginBottom: 22 }}>
                <div style={{ marginBottom: 15 }}>
                  <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>
                    Record rent payment
                  </h2>
                  <p style={{ ...styles.muted, margin: "5px 0 0", lineHeight: 1.6 }}>
                    Select an outstanding rent schedule and record the full payment.
                    The Oracle payment procedure will mark the schedule as PAID.
                  </p>
                </div>

                <form
                  onSubmit={recordRentPayment}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                    gap: 12,
                    padding: 16,
                    border: "1px solid #e4e9ec",
                    borderRadius: 11,
                    background: "#fbfdfb",
                  }}
                >
                  <label style={tenantFieldStyle}>
                    Unpaid rent schedule *
                    <select
                      required
                      value={selectedScheduleId}
                      disabled={unpaidSchedulesLoading || unpaidSchedules.length === 0}
                      onChange={(event) => setSelectedScheduleId(event.target.value)}
                      style={tenantInputStyle}
                    >
                      <option value="">
                        {unpaidSchedulesLoading
                          ? "Loading outstanding schedules..."
                          : "Select an outstanding schedule"}
                      </option>
                      {unpaidSchedules.map((schedule) => (
                        <option key={schedule.SCHEDULE_ID} value={schedule.SCHEDULE_ID}>
                          #{schedule.SCHEDULE_ID} · {schedule.TENANT_NAME || "Tenant"}
                          {" · "}{schedule.PROPERTY_ADDRESS || "Property"}
                          {" · "}{Number(schedule.AMOUNT_DUE).toLocaleString()} RWF
                          {" · Due "}{displayValue(schedule.DUE_DATE)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={tenantFieldStyle}>
                    Payment method *
                    <select
                      required
                      value={paymentMethod}
                      onChange={(event) => setPaymentMethod(event.target.value)}
                      style={tenantInputStyle}
                    >
                      <option value="Mobile Money">Mobile Money</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>

                  {(() => {
                    const selected = unpaidSchedules.find(
                      (schedule) => String(schedule.SCHEDULE_ID) === selectedScheduleId
                    );
                    if (!selected) return null;

                    return (
                      <div style={{
                        gridColumn: "1 / -1",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: 10,
                        padding: 13,
                        borderRadius: 9,
                        background: "#fff",
                        border: "1px solid #e8eeea",
                      }}>
                        <div>
                          <div style={styles.statLabel}>Tenant</div>
                          <strong style={{ display: "block", marginTop: 5, fontSize: 13 }}>
                            {selected.TENANT_NAME || "—"}
                          </strong>
                        </div>
                        <div>
                          <div style={styles.statLabel}>Property / Unit</div>
                          <strong style={{ display: "block", marginTop: 5, fontSize: 13 }}>
                            {selected.PROPERTY_ADDRESS || "—"} · {selected.UNIT_NUMBER || "—"}
                          </strong>
                        </div>
                        <div>
                          <div style={styles.statLabel}>Due date</div>
                          <strong style={{ display: "block", marginTop: 5, fontSize: 13 }}>
                            {displayValue(selected.DUE_DATE)}
                          </strong>
                        </div>
                        <div>
                          <div style={styles.statLabel}>Amount due</div>
                          <strong style={{ display: "block", marginTop: 5, fontSize: 15, color: "#138c43" }}>
                            {Number(selected.AMOUNT_DUE).toLocaleString()} RWF
                          </strong>
                        </div>
                        <div>
                          <div style={styles.statLabel}>Schedule status</div>
                          <strong style={{
                            display: "inline-block",
                            marginTop: 5,
                            padding: "4px 8px",
                            borderRadius: 20,
                            background: String(selected.STATUS).toUpperCase() === "OVERDUE" ? "#fff0ef" : "#fff7e8",
                            color: String(selected.STATUS).toUpperCase() === "OVERDUE" ? "#b5473d" : "#a66b16",
                            fontSize: 11,
                          }}>
                            {selected.STATUS}
                          </strong>
                        </div>
                      </div>
                    );
                  })()}

                  {unpaidSchedules.length === 0 && !unpaidSchedulesLoading && (
                    <p style={{ ...styles.muted, gridColumn: "1 / -1", margin: 0 }}>
                      There are currently no outstanding payment schedules available.
                    </p>
                  )}

                  <div style={{ gridColumn: "1 / -1", display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="submit"
                      disabled={paymentSubmitting || unpaidSchedulesLoading || unpaidSchedules.length === 0}
                      style={{
                        border: 0,
                        borderRadius: 8,
                        padding: "11px 16px",
                        background: "#159b4c",
                        color: "#fff",
                        fontWeight: 700,
                        cursor: paymentSubmitting ? "wait" : "pointer",
                      }}
                    >
                      {paymentSubmitting ? "Recording payment..." : "Record Full Payment"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadUnpaidSchedules()}
                      disabled={unpaidSchedulesLoading}
                      style={{
                        border: "1px solid #dfe7e2",
                        borderRadius: 8,
                        padding: "10px 14px",
                        background: "#fff",
                        color: "#526158",
                        fontWeight: 650,
                        cursor: "pointer",
                      }}
                    >
                      <RefreshCw size={13} style={{ verticalAlign: "middle", marginRight: 6 }} />
                      Refresh schedules
                    </button>
                    <span style={styles.muted}>
                      Full payment only · No partial payments
                    </span>
                  </div>
                </form>
              </div>
            )}
          {active === "overdue_notices" && (
  <div style={{ marginBottom: 22 }}>
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>
        Overdue rent management
      </h2>
      <p style={{ ...styles.muted, margin: "5px 0 0", lineHeight: 1.6 }}>
        Identify unpaid rent after its due date and generate formal system notices.
        Notice generation is subject to Oracle database rules.
      </p>
    </div>

    <div style={styles.statGrid}>
      <div style={styles.card}>
        <div style={styles.statLabel}>Overdue schedules</div>
        <div style={styles.statValue}>{overdueSchedules.length}</div>
        <div style={styles.muted}>Unpaid schedules past their due date</div>
      </div>

      <div style={styles.card}>
        <div style={styles.statLabel}>Total overdue rent</div>
        <div style={styles.statValue}>
          {overdueTotal.toLocaleString()} RWF
        </div>
        <div style={styles.muted}>Outstanding overdue amount</div>
      </div>
    </div>

    <div style={{
      ...styles.card,
      marginBottom: 16,
      borderColor: "#f0d7d2",
    }}>
      <h3 style={{ margin: "0 0 8px", fontSize: 14, color: "#8f3931" }}>
        Generate an overdue notice
      </h3>

      <p style={{ ...styles.muted, lineHeight: 1.6 }}>
        Choose a notice type and generate a notice for an eligible overdue
        payment schedule. The system will update its status through the
        existing Oracle procedure.
      </p>

      <label style={{ ...tenantFieldStyle, maxWidth: 320 }}>
        Notice type
        <select
          value={noticeType}
          onChange={(event) => setNoticeType(event.target.value)}
          style={tenantInputStyle}
        >
          <option value="PAYMENT_REMINDER">Payment Reminder</option>
          <option value="FINAL_NOTICE">Final Notice</option>
        </select>
      </label>
    </div>

    {unpaidSchedulesLoading ? (
      <div style={{ ...styles.card, padding: 30, textAlign: "center" }}>
        <Loader2 size={22} className="spin" />
        <p style={styles.muted}>Loading overdue schedules...</p>
      </div>
    ) : overdueSchedules.length === 0 ? (
      <div style={{ ...styles.card, padding: 35, textAlign: "center" }}>
        <CheckCircle2 size={27} color="#16845d" />
        <h3 style={{ fontSize: 15 }}>No overdue rent found</h3>
        <p style={styles.muted}>
          There are currently no unpaid payment schedules past their due dates.
          Future payment schedules are not treated as overdue.
        </p>
      </div>
    ) : (
      <div style={{ ...styles.tableWrap, marginBottom: 20 }}>
        <table style={styles.table}>
          <thead>
            <tr>
              {[
                "Schedule",
                "Tenant",
                "Property",
                "Unit",
                "Due date",
                "Days overdue",
                "Amount",
                "Status",
                "Action",
              ].map((heading) => (
                <th key={heading} style={styles.th}>{heading}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {overdueSchedules.map((schedule) => (
              <tr key={schedule.SCHEDULE_ID}>
                <td style={styles.td}>#{schedule.SCHEDULE_ID}</td>
                <td style={styles.td}>
                  {schedule.TENANT_NAME || "—"}
                </td>
                <td style={styles.td}>
                  {schedule.PROPERTY_ADDRESS || "—"}
                </td>
                <td style={styles.td}>
                  {schedule.UNIT_NUMBER || "—"}
                </td>
                <td style={styles.td}>
                  {displayValue(schedule.DUE_DATE)}
                </td>
                <td style={styles.td}>
                  {getDaysOverdue(schedule.DUE_DATE)} days
                </td>
                <td style={styles.td}>
                  {Number(schedule.AMOUNT_DUE).toLocaleString()} RWF
                </td>
                <td style={styles.td}>
                  <span style={{
                    background: "#fff0ef",
                    color: "#b5473d",
                    padding: "5px 9px",
                    borderRadius: 20,
                    fontSize: 10,
                    fontWeight: 750,
                  }}>
                    OVERDUE
                  </span>
                </td>
                <td style={styles.td}>
                  <button
                    type="button"
                    disabled={noticeSubmittingId !== null}
                    onClick={() => void generateOverdueNotice(schedule.SCHEDULE_ID)}
                    style={{
                      border: 0,
                      borderRadius: 7,
                      padding: "8px 11px",
                      background: "#fff0ef",
                      color: "#a13c31",
                      fontWeight: 700,
                      cursor: noticeSubmittingId !== null ? "wait" : "pointer",
                    }}
                  >
                    {noticeSubmittingId === schedule.SCHEDULE_ID
                      ? "Generating..."
                      : "Generate Notice"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    <div style={{ ...styles.card, marginBottom: 18 }}>
      <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>
        Notice history
      </h3>
      <p style={{ ...styles.muted, margin: 0, lineHeight: 1.6 }}>
        Previously generated notices are listed in the records table below.
        Refresh the page to retrieve the latest notice history.
      </p>
    </div>
  </div>
)}
            {active === "payment_schedules" && (
              <div style={{ marginBottom: 18 }}>
                <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>
                  Rent payment schedule overview
                </h2>
                <p style={{ ...styles.muted, margin: "5px 0 0", lineHeight: 1.6 }}>
                  Review each tenant's scheduled rent, due date and current payment status.
                  Outstanding schedules can be paid from the Rent Payments page.
                </p>
              </div>
            )}

            {active === "tenants" && user.role === "LANDLORD" && (
  <div style={{ marginBottom: 18 }}>
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      flexWrap: "wrap",
      marginBottom: showTenantForm ? 16 : 0,
    }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>
          Tenant management
        </h2>
        <p style={{ ...styles.muted, margin: "5px 0 0" }}>
          Register a tenant together with their rental unit and lease agreement.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          const opening = !showTenantForm;

          setShowTenantForm(opening);
          setError("");
          setActionMessage("");

          if (opening) {
            void loadTenantAssignmentOptions();
          }
        }}
        style={{
          border: 0,
          borderRadius: 8,
          padding: "10px 14px",
          background: "#159b4c",
          color: "#fff",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        {showTenantForm ? "Close form" : "+ Add Tenant"}
      </button>
    </div>

    {showTenantForm && (
      <form
        onSubmit={createTenant}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
          padding: 16,
          border: "1px solid #e4e9ec",
          borderRadius: 11,
          background: "#fbfdfb",
        }}
      >
        <div style={{
          gridColumn: "1 / -1",
          color: "#526158",
          fontSize: 12,
          lineHeight: 1.6,
        }}>
          <strong>Tenant registration and house assignment</strong>
          <div>
            Every new tenant must be assigned to one of your rental units
            and given a lease agreement.
          </div>
        </div>

        <label style={tenantFieldStyle}>
          Tenant full name *
          <input
            required
            maxLength={200}
            value={tenantForm.fullName}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              fullName: event.target.value,
            }))}
            placeholder="Enter tenant's full name"
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Contact / phone *
          <input
            required
            maxLength={100}
            value={tenantForm.contact}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              contact: event.target.value,
            }))}
            placeholder="e.g. 078..."
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Email *
          <input required
            type="email"
            maxLength={200}
            value={tenantForm.email}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              email: event.target.value,
            }))}
            placeholder="tenant@example.com"
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Property *
          <select
            required
            value={tenantForm.propertyId}
            disabled={tenantOptionsLoading || tenantPropertyOptions.length === 0}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              propertyId: event.target.value,
              unitId: "",
              monthlyRent: "",
            }))}
            style={tenantInputStyle}
          >
            <option value="">
              {tenantOptionsLoading ? "Loading properties..." : "Select property"}
            </option>

            {tenantPropertyOptions.map((property) => (
              <option
                key={property.PROPERTY_ID}
                value={property.PROPERTY_ID}
              >
                #{property.PROPERTY_ID} · {property.ADDRESS || "Property"}
                {" "}({property.TYPE || "—"})
              </option>
            ))}
          </select>
        </label>

        <label style={tenantFieldStyle}>
          Rental unit *
          <select
            required
            value={tenantForm.unitId}
            disabled={
              !tenantForm.propertyId ||
              tenantOptionsLoading ||
              tenantAvailableUnits.length === 0
            }
            onChange={(event) => {
              const selectedUnit = tenantAvailableUnits.find(
                (unit) => String(unit.UNIT_ID) === event.target.value
              );

              setTenantForm((current) => ({
                ...current,
                unitId: event.target.value,
                monthlyRent: selectedUnit
                  ? String(selectedUnit.RENT_PRICE)
                  : "",
              }));
            }}
            style={tenantInputStyle}
          >
            <option value="">Select rental unit</option>

            {tenantAvailableUnits.map((unit) => (
              <option key={unit.UNIT_ID} value={unit.UNIT_ID}>
                {unit.UNIT_NUMBER || `Unit ${unit.UNIT_ID}`}
                {" "}· Rent: {Number(unit.RENT_PRICE).toLocaleString()}
                {" "}· ID {unit.UNIT_ID}
              </option>
            ))}
          </select>
        </label>

        <label style={tenantFieldStyle}>
          Lease start date *
          <input
            required
            type="date"
            value={tenantForm.startDate}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              startDate: event.target.value,
            }))}
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Lease end date (optional)
          <input
            type="date"
            min={tenantForm.startDate || undefined}
            value={tenantForm.endDate}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              endDate: event.target.value,
            }))}
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Monthly rent *
          <input
            required
            type="number"
            min="1"
            step="0.01"
            value={tenantForm.monthlyRent}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              monthlyRent: event.target.value,
            }))}
            placeholder="Enter monthly rent"
            style={tenantInputStyle}
          />
        </label>

        <label style={tenantFieldStyle}>
          Payment due day *
          <input
            required
            type="number"
            min="1"
            max="31"
            step="1"
            value={tenantForm.dueDay}
            onChange={(event) => setTenantForm((current) => ({
              ...current,
              dueDay: event.target.value,
            }))}
            placeholder="e.g. 5"
            style={tenantInputStyle}
          />
        </label>

        {tenantOptionsLoading && (
          <p style={{
            ...styles.muted,
            gridColumn: "1 / -1",
            margin: 0,
          }}>
            Loading your properties and rental units...
          </p>
        )}

        {!tenantOptionsLoading && tenantPropertyOptions.length === 0 && (
          <p style={{
            ...styles.muted,
            gridColumn: "1 / -1",
            margin: 0,
          }}>
            No rental units are available. Register a property and at least
            one rental unit before registering a tenant.
          </p>
        )}

        {!tenantOptionsLoading &&
          tenantForm.propertyId &&
          tenantAvailableUnits.length === 0 && (
            <p style={{
              ...styles.muted,
              gridColumn: "1 / -1",
              margin: 0,
            }}>
              No rental units are registered under this property.
            </p>
          )}

        <div style={{
          gridColumn: "1 / -1",
          display: "flex",
          alignItems: "end",
          gap: 9,
        }}>
          <button
            type="submit"
            disabled={
              loading ||
              tenantOptionsLoading ||
              tenantPropertyOptions.length === 0
            }
            style={{
              border: 0,
              borderRadius: 8,
              padding: "11px 16px",
              background: "#159b4c",
              color: "#fff",
              fontWeight: 700,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Saving..." : "Save Tenant & Lease"}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowTenantForm(false);
              setTenantForm(emptyTenantForm);
            }}
            style={{
              border: "1px solid #dfe7e2",
              borderRadius: 8,
              padding: "10px 14px",
              background: "#fff",
              color: "#526158",
              fontWeight: 650,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    )}
  </div>
)}

            {active === "units" && (
              <div style={{ marginBottom: 18 }}>
                <div style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  gap: 12, flexWrap: "wrap", marginBottom: showUnitForm ? 16 : 0,
                }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>Rental unit management</h2>
                    <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                      Add individual rental units under one of your registered properties.
                    </p>
                  </div>
                  <button type="button" onClick={() => {
                    setShowUnitForm((current) => !current);
                    setError("");
                    setActionMessage("");
                    if (!showUnitForm && propertyOptions.length === 0) void loadPropertyOptions();
                  }} style={{
                    border: 0, borderRadius: 8, padding: "10px 14px",
                    background: "#159b4c", color: "#fff", fontWeight: 700, cursor: "pointer",
                  }}>
                    {showUnitForm ? "Close form" : "+ Add Unit"}
                  </button>
                </div>

                {showUnitForm && (
                  <form onSubmit={createUnit} style={{
                    display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                    gap: 12, padding: 16, border: "1px solid #e4e9ec",
                    borderRadius: 11, background: "#fbfdfb",
                  }}>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Property *
                      <select required value={unitForm.propertyId}
                        disabled={propertiesLoading || propertyOptions.length === 0}
                        onChange={(event) => setUnitForm((current) => ({ ...current, propertyId: event.target.value }))}
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6, background: "#fff" }}>
                        <option value="">{propertiesLoading ? "Loading properties..." : "Select property"}</option>
                        {propertyOptions.map((property) => (
                          <option key={property.PROPERTY_ID} value={property.PROPERTY_ID}>
                            #{property.PROPERTY_ID} · {property.ADDRESS || "Property"} ({property.TYPE || "—"})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Unit number / name *
                      <input required maxLength={100} value={unitForm.unitNumber}
                        onChange={(event) => setUnitForm((current) => ({ ...current, unitNumber: event.target.value }))}
                        placeholder="e.g. A1, Room 2, Flat 01"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }} />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Bedrooms (optional)
                      <input type="number" min="0" max="99" step="1" value={unitForm.bedrooms}
                        onChange={(event) => setUnitForm((current) => ({ ...current, bedrooms: event.target.value }))}
                        placeholder="e.g. 2"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }} />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Bathrooms (optional)
                      <input type="number" min="0" max="99.9" step="0.1" value={unitForm.bathrooms}
                        onChange={(event) => setUnitForm((current) => ({ ...current, bathrooms: event.target.value }))}
                        placeholder="e.g. 1"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }} />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Monthly rent *
                      <input required type="number" min="1" step="0.01" value={unitForm.rentPrice}
                        onChange={(event) => setUnitForm((current) => ({ ...current, rentPrice: event.target.value }))}
                        placeholder="Enter amount"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }} />
                    </label>

                    <div style={{ display: "flex", alignItems: "end", gap: 9 }}>
                      <button type="submit" disabled={loading || propertiesLoading || propertyOptions.length === 0}
                        style={{ border: 0, borderRadius: 8, padding: "11px 16px", background: "#159b4c", color: "#fff", fontWeight: 700, cursor: loading ? "wait" : "pointer" }}>
                        {loading ? "Saving..." : "Save Unit"}
                      </button>
                      <button type="button" onClick={() => setShowUnitForm(false)}
                        style={{ border: "1px solid #dfe7e2", borderRadius: 8, padding: "10px 14px", background: "#fff", color: "#526158", fontWeight: 650, cursor: "pointer" }}>
                        Cancel
                      </button>
                    </div>
                    {propertyOptions.length === 0 && !propertiesLoading && (
                      <p style={{ ...styles.muted, gridColumn: "1 / -1", margin: 0 }}>
                        Register a property first. You need a property before adding a rental unit.
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}

            {active === "properties" && (
              <div style={{ marginBottom: 18 }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: showPropertyForm ? 16 : 0,
                }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16, color: "#24352b" }}>
                      Property management
                    </h2>
                    <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                      Register a property in your rental portfolio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPropertyForm((current) => !current);
                      setError("");
                      setActionMessage("");
                    }}
                    style={{
                      border: 0,
                      borderRadius: 8,
                      padding: "10px 14px",
                      background: "#159b4c",
                      color: "#fff",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {showPropertyForm ? "Close form" : "+ Add Property"}
                  </button>
                </div>

                {showPropertyForm && (
                  <form
                    onSubmit={createProperty}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                      gap: 12,
                      padding: 16,
                      border: "1px solid #e4e9ec",
                      borderRadius: 11,
                      background: "#fbfdfb",
                    }}
                  >
                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Property address *
                      <input
                        required
                        value={propertyForm.address}
                        onChange={(event) => setPropertyForm((current) => ({ ...current, address: event.target.value }))}
                        placeholder="Enter property address"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }}
                      />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Property type *
                      <input
                        required
                        value={propertyForm.type}
                        onChange={(event) => setPropertyForm((current) => ({ ...current, type: event.target.value }))}
                        placeholder="e.g. Apartment, House, Building"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }}
                      />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Square footage
                      <input
                        type="number"
                        min="1"
                        value={propertyForm.squareFootage}
                        onChange={(event) => setPropertyForm((current) => ({ ...current, squareFootage: event.target.value }))}
                        placeholder="Optional"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }}
                      />
                    </label>

                    <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                      Year built
                      <input
                        type="number"
                        min="1800"
                        max={new Date().getFullYear()}
                        value={propertyForm.yearBuilt}
                        onChange={(event) => setPropertyForm((current) => ({ ...current, yearBuilt: event.target.value }))}
                        placeholder="Optional"
                        style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }}
                      />
                    </label>

                    {isAdmin && (
                      <label style={{ display: "block", fontSize: 12, fontWeight: 650, color: "#526158" }}>
                        Landlord ID *
                        <input
                          required
                          type="number"
                          min="1"
                          value={propertyForm.landlordId}
                          onChange={(event) => setPropertyForm((current) => ({ ...current, landlordId: event.target.value }))}
                          placeholder="Enter landlord ID"
                          style={{ width: "100%", boxSizing: "border-box", padding: 11, border: "1px solid #dfe7e2", borderRadius: 8, marginTop: 6 }}
                        />
                      </label>
                    )}

                    <div style={{ display: "flex", alignItems: "end", gap: 9 }}>
                      <button
                        type="submit"
                        disabled={loading}
                        style={{
                          border: 0,
                          borderRadius: 8,
                          padding: "11px 16px",
                          background: "#159b4c",
                          color: "#fff",
                          fontWeight: 700,
                          cursor: loading ? "wait" : "pointer",
                        }}
                      >
                        {loading ? "Saving..." : "Save Property"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPropertyForm(false)}
                        style={{
                          border: "1px solid #dfe7e2",
                          borderRadius: 8,
                          padding: "10px 14px",
                          background: "#fff",
                          color: "#526158",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {active === "maintenance_requests" && (
              <div style={{ marginBottom: 22 }}>
                <h2 style={{ margin: "0 0 7px", fontSize: 16, color: "#24352b" }}>Submit a maintenance request</h2>
                <p style={{ ...styles.muted, lineHeight: 1.6 }}>Describe a repair or maintenance problem in a rental unit. Your request will be saved in the Oracle database and visible to the relevant landlord.</p>
                <form onSubmit={submitMaintenanceRequest} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, padding: 16, border: "1px solid #e4e9ec", borderRadius: 11, background: "#fbfdfb" }}>
                  <label style={tenantFieldStyle}>Rental unit *
                    <select required value={maintenanceUnitId} onChange={(event) => setMaintenanceUnitId(event.target.value)} disabled={maintenanceUnits.length === 0} style={tenantInputStyle}>
                      <option value="">Select rental unit</option>
                      {maintenanceUnits.map((unit) => <option key={unit.UNIT_ID} value={unit.UNIT_ID}>#{unit.UNIT_ID} · {unit.ADDRESS || "Property"} · {unit.UNIT_NUMBER || "Unit"}</option>)}
                    </select>
                  </label>
                  <label style={tenantFieldStyle}>Priority *
                    <select value={maintenancePriority} onChange={(event) => setMaintenancePriority(event.target.value)} style={tenantInputStyle}>
                      <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
                    </select>
                  </label>
                  <label style={{ ...tenantFieldStyle, gridColumn: "1 / -1" }}>Describe the problem *
                    <textarea required maxLength={500} rows={4} value={maintenanceDescription} onChange={(event) => setMaintenanceDescription(event.target.value)} placeholder="For example: water leaking from the kitchen ceiling..." style={{ ...tenantInputStyle, resize: "vertical" }} />
                    <span style={styles.muted}>{maintenanceDescription.length}/500 characters</span>
                  </label>
                  {maintenanceUnits.length === 0 && <p style={{ ...styles.muted, gridColumn: "1 / -1" }}>No eligible rental units are available for this account.</p>}
                  <div style={{ gridColumn: "1 / -1" }}>
                    <button type="submit" disabled={maintenanceSubmitting || maintenanceUnits.length === 0} style={{ border: 0, borderRadius: 8, padding: "11px 16px", background: "#159b4c", color: "#fff", fontWeight: 700, cursor: maintenanceSubmitting ? "wait" : "pointer" }}>{maintenanceSubmitting ? "Submitting..." : "Submit Maintenance Request"}</button>
                  </div>
                </form>
              </div>
            )}

            <div className="records-panel-heading">
              <div>
                <h2>Registered {titles[active]?.toLowerCase()}</h2>
                <p>
                  {loading
                    ? "Loading records..."
                    : `${filteredRows.length} records displayed from the database`}
                </p>
              </div>
              <span className="api-pill"><CheckCircle2 size={13} /> Oracle API</span>
            </div>

            {loading ? (
              <div style={{
                ...styles.card, padding: 50, textAlign: "center", color: "#718078",
              }}>
                <Loader2 size={24} className="spin" />
                <p>Loading records from Oracle...</p>
              </div>
            ) : error ? (
              <div style={{ ...styles.card, padding: 35, textAlign: "center" }}>
                <CircleAlert color="#c17a36" size={25} />
                <p style={styles.muted}>
                  Check your access permissions and backend connection.
                </p>
              </div>
            ) : filteredRows.length === 0 ? (
              <div style={{ ...styles.card, padding: 45, textAlign: "center" }}>
                <Database color="#a2afa7" size={25} />
                <p style={{ color: "#58675e", fontWeight: 700 }}>
                  {rows.length === 0 ? "No records found" : "No matching records"}
                </p>
                <p style={styles.muted}>
                  {rows.length === 0
                    ? "This table may be empty. That is normal for tables not yet populated."
                    : "Try another search term."}
                </p>
              </div>
            ) : (
              <div className="record-table-wrap" style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th key={column} style={styles.th}>{formatColumn(column)}</th>
                      ))}
                      {active === "tenants" && user.role === "LANDLORD" && (
                        <th style={styles.th}>Account activation</th>
                      )}
                      {canManageRecords && editableRecordPages.includes(active) && (
                        <th style={styles.th}>Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row, index) => (
                      <tr key={String(row[columns[0]] ?? index)}>
                        {columns.map((column) => (
                          <td key={column} title={displayValue(row[column])} style={styles.td}>
                            {displayValue(row[column])}
                          </td>
                        ))}
                        {active === "tenants" && user.role === "LANDLORD" && (
                          <td style={styles.td}>
                            {String(row.ACCOUNT_ACTIVE || "N").toUpperCase() === "Y" ? (
                              <span style={{
                                display: "inline-block",
                                padding: "5px 9px",
                                borderRadius: 20,
                                background: "#e7f7ed",
                                color: "#138c43",
                                fontSize: 11,
                                fontWeight: 700,
                              }}>
                                Active
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={resendingActivationId !== null || !Number(row.TENANT_ID)}
                                onClick={() => void resendTenantActivation(Number(row.TENANT_ID))}
                                style={{
                                  border: 0,
                                  borderRadius: 7,
                                  padding: "8px 11px",
                                  background: "#eaf5ef",
                                  color: "#138c43",
                                  fontWeight: 700,
                                  cursor: resendingActivationId !== null ? "wait" : "pointer",
                                }}
                              >
                                {resendingActivationId === Number(row.TENANT_ID)
                                  ? "Sending..."
                                  : "Resend activation"}
                              </button>
                            )}
                          </td>
                        )}
                        {canManageRecords && editableRecordPages.includes(active) && (
                          <td style={{ ...styles.td, display: "flex", gap: 7 }}>
                            <button type="button" onClick={() => beginRecordEdit(active, row)} style={{ display: "inline-flex", alignItems: "center", gap: 5, border: "1px solid #d7e8dd", borderRadius: 7, padding: "7px 9px", background: "#eef8f1", color: "#16733c", fontWeight: 700, cursor: "pointer" }}>
                              <Pencil size={13} /> Update
                            </button>
                            <button type="button" onClick={() => void deleteRecord(active, row)} style={{ display: "inline-flex", alignItems: "center", gap: 5, border: "1px solid #f0d8d5", borderRadius: 7, padding: "7px 9px", background: "#fff3f1", color: "#a13c31", fontWeight: 700, cursor: "pointer" }}>
                              <Trash2 size={13} /> Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {editRecord && (
          <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !recordSaving) setEditRecord(null); }} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(16, 30, 23, .48)", display: "grid", placeItems: "center", padding: 18 }}>
            <form onSubmit={saveRecordEdit} onClick={(event) => event.stopPropagation()} style={{ width: "100%", maxWidth: 520, maxHeight: "85vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 22, boxShadow: "0 20px 60px rgba(0,0,0,.2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div><h2 style={{ margin: 0, fontSize: 18, color: "#1b3026" }}>Update {titles[editRecord.resource]?.slice(0, -1) || "record"}</h2><p style={{ ...styles.muted, margin: "5px 0 0" }}>Changes are saved to the Oracle database.</p></div>
                <button type="button" disabled={recordSaving} onClick={() => setEditRecord(null)} style={{ border: 0, background: "transparent", color: "#68766f", cursor: "pointer", padding: 5 }}><XCircle size={20} /></button>
              </div>
              {Object.entries(editRecord.fields).map(([key, value]) => (
                <label key={key} style={{ ...tenantFieldStyle, marginBottom: 12 }}>
                  {formatColumn(key)}
                  {key === "priority" ? (
                    <select value={value} onChange={(event) => setEditRecord((current) => current ? { ...current, fields: { ...current.fields, [key]: event.target.value } } : current)} style={tenantInputStyle}>
                      {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                    </select>
                  ) : (
                    <input required={["address", "type", "unitNumber", "rentPrice", "fullName", "contact", "description"].includes(key)}
                      type={["squareFootage", "yearBuilt", "propertyId", "bedrooms", "bathrooms", "rentPrice"].includes(key) ? "number" : "text"}
                      step={key === "bathrooms" ? "0.1" : "any"} value={value}
                      onChange={(event) => setEditRecord((current) => current ? { ...current, fields: { ...current.fields, [key]: event.target.value } } : current)}
                      style={tenantInputStyle} />
                  )}
                </label>
              ))}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 9, marginTop: 18 }}>
                <button type="button" disabled={recordSaving} onClick={() => setEditRecord(null)} style={{ border: "1px solid #dfe7e2", borderRadius: 8, padding: "10px 14px", background: "#fff", color: "#526158", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                <button type="submit" disabled={recordSaving} style={{ border: 0, borderRadius: 8, padding: "10px 16px", background: "#159b4c", color: "#fff", fontWeight: 700, cursor: recordSaving ? "wait" : "pointer" }}>{recordSaving ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </div>
        )}

        <footer style={{
          marginTop: 28, color: "#a0aaa4", fontSize: 10, textAlign: "center",
        }}>
          RentFlow · House Debt & Rent Collection Management System
        </footer>
      </main>
    </div>
  );
}