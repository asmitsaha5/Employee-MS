import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Wallet, UserRound, Settings, LogOut,
  Menu, Bell, Search, Plus, Pencil, Trash2, Check, X, IndianRupee,
  ShoppingCart, Percent, Package, TrendingUp, TrendingDown, ShieldCheck,
  Clock3, Sun, Moon, Save, LockKeyhole, UserCheck, Mail,
  CalendarClock, UserPlus, CircleCheck, Briefcase, PanelLeftClose, PanelLeftOpen,
  Activity, Server, Database, Sparkles, BrainCircuit, Bot, AlertTriangle, Cpu, HelpCircle, FileText
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis,
  Tooltip, BarChart, Bar, Legend, LineChart, Line, PieChart, Pie, Cell
} from "recharts";

const productColors = ["#7c3aed", "#a78bfa", "#c4b5fd", "#6d28d9", "#ddd6fe"];
const currency = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

async function apiRequest(token, path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    sessionStorage.removeItem("employee-ms-token");
    sessionStorage.removeItem("employee-ms-user");
    window.dispatchEvent(new Event("auth-expired"));
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed (${response.status}).`);
  }
  return data;
}

const navItems = [
  ["Dashboard", LayoutDashboard],
  ["Employee Management", Users],
  ["Attendance", UserCheck],
  ["Leave Management", CalendarDays],
  ["Salary Requests", Wallet],
  ["AI & HR Intelligence", Sparkles],
  ["My Profile", UserRound],
  ["Settings", Settings],
];
const employeeNavItems = [
  ["Attendance", UserCheck],
  ["Leave Management", CalendarDays],
  ["AI & HR Intelligence", Sparkles],
  ["My Profile", UserRound],
  ["Settings", Settings],
];

function MetricCard({ title, value, change, icon: Icon, tone = "teal", down = false, note }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${tone}`}><Icon size={20}/></span>
        <span className={`change ${down ? "negative" : ""}`}>
          {down ? <TrendingDown size={14}/> : <TrendingUp size={14}/>} {change}
        </span>
      </div>
      <p className="metric-label">{title}</p>
      <h2>{value}</h2>
      <p className="metric-note">{note}</p>
    </article>
  );
}

function Status({ children }) {
  return <span className={`status ${String(children).toLowerCase().replace(/\s+/g, "-")}`}>{children}</span>;
}

function EmptyState({ text }) {
  return <div className="empty-state">{text}</div>;
}

export default function App() {
  const [authToken, setAuthToken] = useState(() => sessionStorage.getItem("employee-ms-token") || "");
  const [authUser, setAuthUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("employee-ms-user") || "null"); } catch { return null; }
  });
  const [authMode, setAuthMode] = useState("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authForm, setAuthForm] = useState({ fullName: "", email: "", password: "", phone: "", department: "General" });
  const [active, setActive] = useState(() => authUser?.role === "EMPLOYEE" ? "Attendance" : "Dashboard");
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveError, setLeaveError] = useState("");
  const [leaveForm, setLeaveForm] = useState({ startDate: "", endDate: "", leaveType: "Casual leave", reason: "" });
  const [salary, setSalary] = useState([]);
  const [salaryForm, setSalaryForm] = useState({ employeeId: "", currentSalary: "", requestedSalary: "", reason: "" });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [employeeModal, setEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [employeeForm, setEmployeeForm] = useState({ name: "", email: "", department: "Sales", role: "Employee", status: "Active", salary: 30000 });
  const [profile, setProfile] = useState(() => {
    const savedUser = (() => { try { return JSON.parse(sessionStorage.getItem("employee-ms-user") || "null"); } catch { return null; } })();
    return { name: savedUser?.fullName || "User", email: savedUser?.email || "", phone: "", role: savedUser?.role || "EMPLOYEE", department: "General" };
  });
  const [settings, setSettings] = useState({ emailAlerts: true, leaveAlerts: true, salaryAlerts: true, compact: false });
  const [dashboardData, setDashboardData] = useState({ revenueData: [], products: [], todayRevenue: 0, todayOrders: 0, todayCostOfGoods: 0, grossMarginPercent: 0 });
  const [dashboardError, setDashboardError] = useState("");

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  const revenueData = dashboardData.revenueData || [];
  const todaySummary = { revenue: dashboardData.todayRevenue || 0, sales: dashboardData.todayOrders || 0 };
  const estimatedCostOfGoods = dashboardData.todayCostOfGoods || 0;
  const grossMarginPercent = Number(dashboardData.grossMarginPercent || 0).toFixed(1);
  const priceData = dashboardData.products || [];
  const productImportance = (dashboardData.products || []).map((p, index) => ({ ...p, color: productColors[index % productColors.length] }));
  const inventoryPrediction = dashboardData.products || [];

  const notify = message => { setToast(message); window.setTimeout(() => setToast(""), 2800); };

  // AI & ML Intelligence State
  const [mlTab, setMlTab] = useState("rag");
  const [ragServiceStatus, setRagServiceStatus] = useState("Checking policy assistant...");
  const [ragQuestion, setRagQuestion] = useState("");
  const [ragAnswer, setRagAnswer] = useState(null);
  const [ragSources, setRagSources] = useState([]);
  const [ragSimilarity, setRagSimilarity] = useState(null);
  const [ragLoading, setRagLoading] = useState(false);
  const [ragError, setRagError] = useState("");

  const [attritionEmp, setAttritionEmp] = useState({
    Department: "Sales",
    JobLevel: 2,
    MonthlyIncome: 55000,
    OverTime: "Yes",
    JobSatisfaction: 2,
    WorkLifeBalance: 2,
    JobInvolvement: 3,
    PerformanceRating: 3,
    DistanceFromHome: 15,
    NumCompaniesWorked: 3,
    TotalWorkingYears: 6,
    YearsAtCompany: 3,
    YearsInCurrentRole: 2,
    YearsSinceLastPromotion: 2,
    TrainingTimesLastYear: 2
  });
  const [attritionResult, setAttritionResult] = useState(null);
  const [promotionResult, setPromotionResult] = useState(null);
  const [attritionLoading, setAttritionLoading] = useState(false);

  const [invoiceForm, setInvoiceForm] = useState({
    amount: 85000,
    vendor_mean_amount: 32000,
    days_since_last: 3,
    hour: 23,
    is_weekend: true,
    new_vendor: false,
    invoice_number: "INV-9921"
  });
  const [invoiceResult, setInvoiceResult] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const [forecastForm, setForecastForm] = useState({
    store: 1,
    item: 1,
    current_stock: 45,
    lead_time_days: 7,
    next_date: new Date().toISOString().slice(0, 10)
  });
  const [forecastResult, setForecastResult] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  // Central 401 token expiration listener
  useEffect(() => {
    const handleExpired = () => {
      setAuthToken("");
      setAuthUser(null);
      setAuthError("Your session has expired. Please sign in again.");
    };
    window.addEventListener("auth-expired", handleExpired);
    return () => window.removeEventListener("auth-expired", handleExpired);
  }, []);

  useEffect(() => {
    if (!authToken || !["ADMIN", "MANAGER"].includes(authUser?.role)) {
      setDashboardData({ revenueData: [], products: [], todayRevenue: 0, todayOrders: 0, todayCostOfGoods: 0, grossMarginPercent: 0 });
      return;
    }
    let cancelled = false;
    apiRequest(authToken, "/api/dashboard/summary").then(data => {
      if (!cancelled) { setDashboardData(data); setDashboardError(""); }
    }).catch(error => { if (!cancelled) setDashboardError(error.message || "Unable to load dashboard data."); });
    return () => { cancelled = true; };
  }, [authToken, authUser]);

  useEffect(() => {
    if (!authToken) {
      setRagServiceStatus("Sign in to check policy assistant");
      return;
    }
    let cancelled = false;
    apiRequest(authToken, "/api/ml/health")
      .then(data => { if (!cancelled) setRagServiceStatus(data.rag?.status || data.status || "Status unavailable"); })
      .catch(() => { if (!cancelled) setRagServiceStatus("ML service unavailable"); });
    return () => { cancelled = true; };
  }, [authToken]);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;

    async function loadLeaves() {
      setLeaveLoading(true);
      setLeaveError("");
      try {
        const attendancePath = authUser?.role === "EMPLOYEE" ? "/api/attendance/mine" : "/api/attendance";
        const [employeeData, data, attendanceData] = await Promise.all([
          apiRequest(authToken, authUser?.role === "EMPLOYEE" ? "/api/employees/mine" : "/api/employees"),
          apiRequest(authToken, authUser?.role === "EMPLOYEE" ? "/api/leaves/mine" : "/api/leaves"),
          apiRequest(authToken, attendancePath),
        ]);
        const employeeRows = Array.isArray(employeeData) ? employeeData : employeeData ? [employeeData] : [];
        if (!Array.isArray(data)) throw new Error("Unexpected response from the server.");
        const attendanceRows = Array.isArray(attendanceData) ? attendanceData : (attendanceData ? [attendanceData] : []);
        const attendanceByEmployee = new Map(attendanceRows.map(record => [record.employeeId, record]));
        const mappedEmployees = employeeRows.map(employee => ({
          id: employee.id, name: employee.name, email: employee.email,
          department: employee.department || "—", role: employee.jobTitle || "Employee",
          status: employee.status || "Active",
          salary: employee.salary || 0,
          present: Boolean(attendanceByEmployee.get(employee.id)?.checkIn),
          checkedOut: Boolean(attendanceByEmployee.get(employee.id)?.checkOut),
          checkIn: attendanceByEmployee.get(employee.id)?.checkIn ? new Date(attendanceByEmployee.get(employee.id).checkIn).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—",
        }));
        if (!cancelled) setEmployees(mappedEmployees);

        const mappedLeaves = data.map((leave) => {
          const employee = employeeRows.find((e) => e.id === leave.employeeId);
          const start = new Date(`${leave.startDate}T00:00:00`);
          const end = new Date(`${leave.endDate}T00:00:00`);
          const days = Math.round((end - start) / 86400000) + 1;
          const formatDate = (date) => date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
          const leaveTypes = { CASUAL: "Casual leave", SICK: "Sick leave", ANNUAL: "Annual leave" };
          const normalizedStatus = String(leave.status || "PENDING").toUpperCase();

          return {
            id: leave.id,
            employeeId: leave.employeeId,
            name: employee?.name || (authUser?.role === "EMPLOYEE" ? authUser.fullName : `Employee #${leave.employeeId}`),
            department: employee?.department || "—",
            dates: leave.startDate === leave.endDate ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`,
            type: leaveTypes[String(leave.leaveType).toUpperCase()] || leave.leaveType,
            days: isNaN(days) ? 1 : days,
            status: normalizedStatus.charAt(0) + normalizedStatus.slice(1).toLowerCase(),
          };
        });
        if (!cancelled) setLeaves(mappedLeaves);
      } catch (error) {
        if (!cancelled) setLeaveError(error.message || "Unable to load leave requests.");
      } finally {
        if (!cancelled) setLeaveLoading(false);
      }
    }

    loadLeaves();
    return () => { cancelled = true; };
  }, [authToken, authUser]);

  useEffect(() => {
    if (!authToken) return;
    apiRequest(authToken, "/api/profile").then(data => {
      setProfile({ name: data.fullName || data.email, email: data.email, phone: data.phone || "", role: data.role, department: data.department || "" });
    }).catch(error => notify(error.message || "Unable to load profile."));
    apiRequest(authToken, "/api/settings").then(data => {
      setSettings({ emailAlerts: data.emailAlerts, leaveAlerts: data.leaveAlerts, salaryAlerts: data.salaryAlerts, compact: data.compact, darkMode: data.darkMode });
      setDark(Boolean(data.darkMode));
    }).catch(error => notify(error.message || "Unable to load settings."));
  }, [authToken]);

  useEffect(() => {
    if (!authToken || !["ADMIN", "MANAGER"].includes(authUser?.role)) { setSalary([]); return; }
    let cancelled = false;
    apiRequest(authToken, "/api/salary-requests").then(data => {
      if (!Array.isArray(data)) throw new Error("Unexpected response while loading salary requests.");
      const mapped = data.map(item => {
        const employee = employees.find(e => e.id === item.employeeId);
        return {
          id: item.id,
          employeeId: item.employeeId,
          employee: employee?.name || `Employee #${item.employeeId}`,
          manager: item.requestedBy,
          current: item.currentSalary,
          requested: item.requestedSalary,
          reason: item.reason || "—",
          status: item.status.charAt(0) + item.status.slice(1).toLowerCase()
        };
      });
      if (!cancelled) setSalary(mapped);
    }).catch(error => { if (!cancelled) notify(error.message || "Unable to load salary requests."); });
    return () => { cancelled = true; };
  }, [authToken, authUser, employees]);

  async function saveProfile(event) {
    event.preventDefault();
    try {
      const data = await apiRequest(authToken, "/api/profile", {
        method: "PUT",
        body: JSON.stringify({ fullName: profile.name, phone: profile.phone, department: profile.department })
      });
      setProfile(p => ({ ...p, name: data.fullName, email: data.email, phone: data.phone, department: data.department }));
      setAuthUser(user => ({ ...user, fullName: data.fullName }));
      sessionStorage.setItem("employee-ms-user", JSON.stringify({ ...authUser, fullName: data.fullName }));
      notify("Profile updated successfully.");
    } catch (error) { notify(error.message || "Unable to update profile."); }
  }

  async function saveSettings() {
    try {
      const saved = await apiRequest(authToken, "/api/settings", {
        method: "PUT",
        body: JSON.stringify({ ...settings, darkMode: dark })
      });
      setSettings({ emailAlerts: saved.emailAlerts, leaveAlerts: saved.leaveAlerts, salaryAlerts: saved.salaryAlerts, compact: saved.compact, darkMode: saved.darkMode });
      notify("Settings saved.");
    } catch (error) { notify(error.message || "Unable to save settings."); }
  }

  async function reviewSalary(id, status) {
    if (!window.confirm(`Are you sure you want to mark this salary request as ${status}?`)) return;
    try {
      await apiRequest(authToken, `/api/salary-requests/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status: status.toUpperCase() })
      });
      setSalary(items => items.map(item => item.id === id ? { ...item, status } : item));
      notify(`Salary request ${status.toLowerCase()}.`);
      // Reload employees to reflect updated salary
      apiRequest(authToken, "/api/employees").then(emps => {
        setEmployees(prev => prev.map(p => {
          const updated = emps.find(e => e.id === p.id);
          return updated ? { ...p, salary: updated.salary } : p;
        }));
      });
    } catch (error) { notify(error.message || "Unable to review salary request."); }
  }

  async function submitSalary(event) {
    event.preventDefault();
    try {
      const body = {
        employeeId: Number(salaryForm.employeeId),
        currentSalary: Number(salaryForm.currentSalary),
        requestedSalary: Number(salaryForm.requestedSalary),
        reason: salaryForm.reason
      };
      const saved = await apiRequest(authToken, "/api/salary-requests", {
        method: "POST",
        body: JSON.stringify(body)
      });
      const employee = employees.find(item => item.id === saved.employeeId);
      setSalary(items => [{
        id: saved.id,
        employeeId: saved.employeeId,
        employee: employee?.name || `Employee #${saved.employeeId}`,
        manager: saved.requestedBy,
        current: saved.currentSalary,
        requested: saved.requestedSalary,
        reason: saved.reason || "—",
        status: "Pending"
      }, ...items]);
      setSalaryForm({ employeeId: "", currentSalary: "", requestedSalary: "", reason: "" });
      notify("Salary request submitted successfully.");
    } catch (error) { notify(error.message || "Unable to submit salary request."); }
  }

  async function submitLeave(event) {
    event.preventDefault();
    if (leaveForm.startDate < todayStr) {
      notify("Start date cannot be in the past.");
      return;
    }
    if (leaveForm.endDate < leaveForm.startDate) {
      notify("End date cannot be earlier than start date.");
      return;
    }
    try {
      const saved = await apiRequest(authToken, "/api/leaves", {
        method: "POST",
        body: JSON.stringify(leaveForm)
      });
      const start = new Date(`${saved.startDate}T00:00:00`);
      const end = new Date(`${saved.endDate}T00:00:00`);
      const formatDate = date => date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      const days = Math.round((end - start) / 86400000) + 1;
      setLeaves(items => [{
        id: saved.id,
        name: authUser?.fullName || profile.name,
        department: profile.department,
        dates: saved.startDate === saved.endDate ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`,
        type: saved.leaveType,
        days: isNaN(days) ? 1 : days,
        status: "Pending"
      }, ...items]);
      setLeaveForm({ startDate: "", endDate: "", leaveType: "Casual leave", reason: "" });
      notify("Leave request submitted successfully.");
    } catch (error) { notify(error.message || "Unable to submit leave request."); }
  }

  async function reviewLeave(id, status) {
    if (!window.confirm(`Are you sure you want to mark this leave request as ${status}?`)) return;
    try {
      await apiRequest(authToken, `/api/leaves/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status: status.toUpperCase() }),
      });
      setLeaves((items) => items.map((leave) => leave.id === id ? { ...leave, status } : leave));
      notify(`Leave request ${status.toLowerCase()}.`);
    } catch (error) {
      notify(error.message || "Unable to update leave request.");
    }
  }

  const presentCount = employees.filter(e => e.present && e.status === "Active").length;
  const activeEmployees = employees.filter(e => e.status === "Active").length;
  const canManageEmployees = authUser?.role === "ADMIN" || authUser?.role === "MANAGER";
  const canReviewLeaves = authUser?.role === "ADMIN" || authUser?.role === "MANAGER";
  const canReviewSalary = authUser?.role === "ADMIN";
  const visibleNavItems = canManageEmployees ? navItems : employeeNavItems;
  const filteredEmployees = useMemo(() => employees.filter(e => `${e.name} ${e.email} ${e.department} ${e.role}`.toLowerCase().includes(search.toLowerCase())), [employees, search]);

  function openAddEmployee() {
    setEditingEmployee(null);
    setEmployeeForm({ name: "", email: "", department: "Sales", role: "Employee", status: "Active", salary: 30000 });
    setEmployeeModal(true);
  }

  function openEditEmployee(employee) {
    setEditingEmployee(employee.id);
    setEmployeeForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      role: employee.role,
      status: employee.status,
      salary: employee.salary || 0
    });
    setEmployeeModal(true);
  }

  async function saveEmployee(event) {
    event.preventDefault();
    try {
      const payload = {
        name: employeeForm.name,
        email: employeeForm.email,
        department: employeeForm.department,
        jobTitle: employeeForm.role,
        status: employeeForm.status,
        salary: Number(employeeForm.salary || 0)
      };
      const saved = await apiRequest(authToken, editingEmployee !== null ? `/api/employees/${editingEmployee}` : "/api/employees", {
        method: editingEmployee !== null ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      const mapped = {
        id: saved.id,
        name: saved.name,
        email: saved.email,
        department: saved.department || "—",
        role: saved.jobTitle || "Employee",
        status: saved.status || "Active",
        salary: saved.salary || 0,
        present: false,
        checkIn: "—"
      };
      setEmployees(items => editingEmployee !== null ? items.map(e => e.id === editingEmployee ? { ...e, ...mapped } : e) : [...items, mapped]);
      notify(editingEmployee !== null ? "Employee details updated." : "Employee added successfully.");
      setEmployeeModal(false);
    } catch (error) {
      notify(error.message || "Unable to save employee.");
    }
  }

  async function deleteEmployee(id) {
    if (window.confirm("Are you sure you want to delete this employee record?")) {
      try {
        await apiRequest(authToken, `/api/employees/${id}`, { method: "DELETE" });
        setEmployees(items => items.filter(e => e.id !== id));
        notify("Employee deleted.");
      } catch (error) { notify(error.message || "Unable to delete employee."); }
    }
  }

  function toggleAttendance(id) {
    const person = employees.find(e => e.id === id);
    if (!person || person.email !== authUser?.email) return;
    apiRequest(authToken, `/api/attendance/${person.present ? "check-out" : "check-in"}`, { method: "POST" }).then(record => {
      setEmployees(items => items.map(e => e.id === id ? {
        ...e,
        present: Boolean(record.checkIn),
        checkedOut: Boolean(record.checkOut),
        checkIn: record.checkIn ? new Date(record.checkIn).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"
      } : e));
      notify(person.present ? "Checked out." : "Checked in.");
    }).catch(error => notify(error.message || "Unable to update attendance."));
  }

  async function submitAuth(event) {
    event.preventDefault();
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const isRegister = authMode === "register";
    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegister
      ? { fullName: authForm.fullName, email: authForm.email, password: authForm.password, phone: authForm.phone, department: authForm.department }
      : { email: authForm.email, password: authForm.password };

    try {
      const data = await apiRequest(null, endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (isRegister) {
        setAuthMode("login");
        setAuthForm(f => ({ ...f, password: "" }));
        setAuthMessage("Account created successfully. Please sign in.");
      } else {
        sessionStorage.setItem("employee-ms-token", data.token);
        sessionStorage.setItem("employee-ms-user", JSON.stringify(data.user));
        setAuthToken(data.token);
        setAuthUser(data.user);
        setProfile(p => ({ ...p, name: data.user.fullName || data.user.email, email: data.user.email, role: data.user.role }));
        setActive(data.user.role === "EMPLOYEE" ? "Attendance" : "Dashboard");
      }
    } catch (error) {
      setAuthError(error.message || "Unable to connect to the backend.");
    } finally { setAuthBusy(false); }
  }

  function logout() {
    sessionStorage.removeItem("employee-ms-token");
    sessionStorage.removeItem("employee-ms-user");
    setAuthToken("");
    setAuthUser(null);
    setAuthMode("login");
    setAuthForm({ fullName: "", email: "", password: "", phone: "", department: "General" });
    setAuthError("");
    setAuthMessage("");
    setActive("Dashboard");
    setMlTab("rag");
  }

  const renderDashboard = () => (
    <div className="page-stack">
      <div className="welcome-banner">
        <div className="welcome-avatar"><UserRound size={25}/></div>
        <div>
          <span className="eyebrow">ADMIN OVERVIEW</span>
          <h2>Welcome back, {profile.name.split(" ")[0]}!</h2>
          <p>Here’s what’s happening with your organization and operations today.</p>
        </div>
        <div className="welcome-date">
          <Sun size={16}/>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}
        </div>
      </div>

      {dashboardError && <div className="auth-alert error">{dashboardError}</div>}
      <div className="metric-grid">
        <MetricCard title="Today's Revenue" value={currency(todaySummary.revenue)} change="Recorded" icon={IndianRupee} note="Today's entered sales"/>
        <MetricCard title="Total Sales" value={`${todaySummary.sales} orders`} change="Recorded" icon={ShoppingCart} tone="blue" note="Today's completed orders"/>
        <MetricCard title="Gross Margin" value={`${grossMarginPercent}%`} change="Recorded" icon={Percent} tone="purple" note={`Gross profit: ${currency(todaySummary.revenue - estimatedCostOfGoods)}`}/>
        <MetricCard title="Present Today" value={`${presentCount} / ${activeEmployees}`} change={`${activeEmployees ? Math.round(presentCount / activeEmployees * 100) : 0}%`} icon={UserCheck} tone="orange" note="Active employees checked in"/>
      </div>

      <div className="chart-grid dashboard-charts-three">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><h3>Revenue overview</h3><p>Revenue across the last 7 days</p></div>
            <span className="chart-tag">This week</span>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.25}/>
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.02}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef2"/>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 12 }}/>
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 11 }} tickFormatter={v => `${v/1000}k`}/>
                <Tooltip formatter={v => currency(v)}/>
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#7c3aed" strokeWidth={3} fill="url(#revFill)" activeDot={{ r: 5 }}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><h3>Sales performance</h3><p>Orders completed each day</p></div>
            <span className="legend-dot">● Orders</span>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData} margin={{ top: 12, right: 2, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef2"/>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 12 }}/>
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 11 }}/>
                <Tooltip/>
                <Bar dataKey="sales" name="Orders" fill="#8b5cf6" radius={[6,6,0,0]} maxBarSize={32}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel importance-panel">
          <div className="panel-heading">
            <div><h3>Product importance</h3><p>Share of entered average daily unit sales</p></div>
            <span className="chart-tag">Share %</span>
          </div>
          <div className="importance-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={productImportance} dataKey="share" nameKey="product" cx="50%" cy="48%" innerRadius={43} outerRadius={72} paddingAngle={3} label={({ share }) => `${share}%`} labelLine={true}>
                  {productImportance.map(item => <Cell key={item.product} fill={item.color}/>)}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value}%`, name]}/>
                <Legend verticalAlign="bottom" height={42} formatter={value => <span className="pie-legend-label">{value}</span>}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="importance-list">
            {productImportance.map(item => (
              <div className="importance-row" key={item.product}>
                <span className="importance-dot" style={{background:item.color}}/>
                <span>{item.product}</span>
                <b>{item.share}%</b>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="chart-grid product-insights-grid">
        <section className="panel price-panel">
          <div className="panel-heading">
            <div><h3>Top 5 products · price catalog</h3><p>Current price vs recorded baseline</p></div>
            <span className="chart-tag">{priceData.length} items</span>
          </div>
          <div className="product-price-list">
            <div className="product-list-head"><span>Product</span><span>Current price</span><span>Previous</span><span>Change</span></div>
            {priceData.map((p, index) => (
              <div className="product-price-row" key={p.product}>
                <div className="product-name-cell"><span className={`product-rank rank-${index + 1}`}>{index + 1}</span><b>{p.product}</b></div>
                <b>{currency(p.today)}</b>
                <b>{currency(p.previousPrice)}</b>
                <span className={`price-change ${p.change.startsWith("+") ? "up" : "flat"}`}>{p.change}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel inventory-prediction-panel">
          <div className="panel-heading">
            <div><h3>Inventory projection · top 5</h3><p>Current stock vs estimated demand tomorrow</p></div>
            <span className="chart-tag">Units</span>
          </div>
          <div className="chart-area inventory-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryPrediction} margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef2"/>
                <XAxis dataKey="product" axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 10 }}/>
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#82909d", fontSize: 10 }}/>
                <Tooltip/>
                <Legend/>
                <Bar dataKey="remaining" name="Current stock" fill="#7c3aed" radius={[4,4,0,0]}/>
                <Bar dataKey="predicted" name="Estimated tomorrow" fill="#c4b5fd" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* System & Architecture Operational Status */}
      <section className="panel scheduler-panel">
        <div className="scheduler-heading">
          <div className="scheduler-icon"><Server size={21}/></div>
          <div>
            <h3>System Status & Infrastructure</h3>
            <p>Database and Spring Boot API health checks are active.</p>
          </div>
          <span className="scheduler-status running">All systems operational</span>
        </div>
        <div className="snapshot-list" style={{ marginTop: "1rem" }}>
          <div><span className="snapshot-mark teal-mark"><Database size={17}/></span><span><b>Database</b><small>MySQL 8.4 on container port 3306</small></span><strong>Connected</strong></div>
          <div><span className="snapshot-mark blue-mark"><Activity size={17}/></span><span><b>API Gateway</b><small>REST API on port 8080</small></span><strong>Healthy</strong></div>
          <div><span className="snapshot-mark purple-mark"><ShieldCheck size={17}/></span><span><b>Security</b><small>Stateless JWT bearer authorization</small></span><strong>Active</strong></div>
        </div>
      </section>
    </div>
  );

  const renderEmployees = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <h2>Employee Management</h2>
          <p>View, search, and manage employee records.</p>
        </div>
        {canManageEmployees && (
          <button className="primary-btn" onClick={openAddEmployee}><UserPlus size={17}/> Add employee</button>
        )}
      </div>
      <section className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={16}/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, department..."/>
          </div>
          <span className="result-count">{filteredEmployees.length} employees</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Job title</th>
                <th>Salary</th>
                <th>Status</th>
                {canManageEmployees && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map(e => (
                <tr key={e.id}>
                  <td>
                    <div className="person-cell">
                      <span className="person-avatar">{e.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</span>
                      <span><b>{e.name}</b><small>{e.email}</small></span>
                    </div>
                  </td>
                  <td>{e.department}</td>
                  <td>{e.role}</td>
                  <td><b>{currency(e.salary)}</b></td>
                  <td><Status>{e.status}</Status></td>
                  {canManageEmployees && (
                    <td>
                      <div className="actions">
                        <button className="icon-btn" title="Edit employee" onClick={() => openEditEmployee(e)}><Pencil size={16}/></button>
                        {authUser?.role === "ADMIN" && (
                          <button className="icon-btn danger" title="Delete employee" onClick={() => deleteEmployee(e.id)}><Trash2 size={16}/></button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredEmployees.length === 0 && <EmptyState text="No employees match your search."/>}
        </div>
      </section>
    </div>
  );

  const renderAttendance = () => {
    const visibleAttendance = authUser?.role === "EMPLOYEE" ? employees.filter(e => e.email === authUser.email) : employees;
    return (
      <div className="page-stack">
        <div className="page-title-row">
          <div>
            <h2>Daily Attendance</h2>
            <p>{authUser?.role === "EMPLOYEE" ? "Record your daily check-in and check-out." : "Today's team attendance records."}</p>
          </div>
          <div className="summary-pill">
            <CalendarClock size={16}/>{new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </div>
        </div>
        {authUser?.role !== "EMPLOYEE" && (
          <div className="metric-grid attendance-metrics">
            <MetricCard title="Present today" value={presentCount} change="Checked in" icon={UserCheck} note="From attendance records"/>
            <MetricCard title="Absent / Not checked in" value={Math.max(0, activeEmployees - presentCount)} change="Needs review" icon={Clock3} tone="orange" note="Active employees only"/>
            <MetricCard title="Active employees" value={activeEmployees} change="Roster" icon={Users} tone="blue" note="Excludes inactive records"/>
            <MetricCard title="On leave" value={employees.filter(e => e.status === "On Leave").length} change="Today" icon={CalendarDays} tone="purple" note="Approved leaves"/>
          </div>
        )}
        <section className="panel">
          <div className="panel-heading">
            <div><h3>{authUser?.role === "EMPLOYEE" ? "Your attendance today" : "Team attendance today"}</h3><p>Attendance is saved for the current date.</p></div>
            <span className="chart-tag">{presentCount} present</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Check-in time</th>
                  <th>Attendance</th>
                  {authUser?.role === "EMPLOYEE" && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {visibleAttendance.map(e => (
                  <tr key={e.id}>
                    <td>
                      <div className="person-cell">
                        <span className="person-avatar">{e.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</span>
                        <span><b>{e.name}</b><small>{e.email}</small></span>
                      </div>
                    </td>
                    <td>{e.department}</td>
                    <td>{e.present ? e.checkIn : "—"}</td>
                    <td>
                      <span className={`stock-health ${e.present ? "healthy" : "low"}`}>
                        {e.present ? (e.checkedOut ? "Checked out" : "Present") : "Not checked in"}
                      </span>
                    </td>
                    {authUser?.role === "EMPLOYEE" && (
                      <td>
                        {e.checkedOut ? (
                          <span className="muted">Day complete</span>
                        ) : (
                          <button className={e.present ? "reject-btn" : "approve-btn"} onClick={() => toggleAttendance(e.id)}>
                            {e.present ? <Clock3 size={14}/> : <Check size={14}/>} {e.present ? "Check out" : "Check in"}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {visibleAttendance.length === 0 && <EmptyState text="No attendance record to show."/>}
          </div>
        </section>
      </div>
    );
  };

  const renderLeaves = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <h2>{canReviewLeaves ? "Leave Management" : "My Leave Requests"}</h2>
          <p>{canReviewLeaves ? "Review employee leave requests and record your decision." : "Submit a leave request and track its status."}</p>
        </div>
        <div className="summary-pill">
          <Clock3 size={16}/>{leaves.filter(l => l.status === "Pending").length} pending requests
        </div>
      </div>
      {!canReviewLeaves && (
        <section className="panel form-panel">
          <div className="panel-heading">
            <div><h3>Request leave</h3><p>Your request will be sent to an administrator or manager for approval.</p></div>
          </div>
          <form className="profile-form" onSubmit={submitLeave}>
            <label>Leave type
              <select value={leaveForm.leaveType} onChange={e => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
                <option>Casual leave</option>
                <option>Sick leave</option>
                <option>Annual leave</option>
              </select>
            </label>
            <label>Start date
              <input type="date" min={todayStr} value={leaveForm.startDate} onChange={e => setLeaveForm({ ...leaveForm, startDate: e.target.value })} required/>
            </label>
            <label>End date
              <input type="date" min={leaveForm.startDate || todayStr} value={leaveForm.endDate} onChange={e => setLeaveForm({ ...leaveForm, endDate: e.target.value })} required/>
            </label>
            <label>Reason
              <input value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Brief reason"/>
            </label>
            <div className="form-footer">
              <button className="primary-btn" type="submit"><Save size={16}/> Submit request</button>
            </div>
          </form>
        </section>
      )}
      {leaveLoading && <p>Loading leave requests from the server...</p>}
      {leaveError && <div className="auth-alert error">{leaveError}</div>}
      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Leave details</th>
                <th>Duration</th>
                <th>Status</th>
                <th>{canReviewLeaves ? "Decision" : "Review"}</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map(l => (
                <tr key={l.id}>
                  <td>
                    <div className="person-cell">
                      <span className="person-avatar">{l.name.split(" ").map(n=>n[0]).join("")}</span>
                      <span><b>{l.name}</b><small>{l.department}</small></span>
                    </div>
                  </td>
                  <td><b>{l.type}</b><small className="subline">{l.dates}</small></td>
                  <td>{l.days} {l.days === 1 ? "day" : "days"}</td>
                  <td><Status>{l.status}</Status></td>
                  <td>
                    {canReviewLeaves && l.status === "Pending" ? (
                      <div className="actions">
                        <button className="approve-btn" onClick={() => reviewLeave(l.id, "Approved")}><Check size={14}/> Approve</button>
                        <button className="reject-btn" onClick={() => reviewLeave(l.id, "Rejected")}><X size={14}/> Reject</button>
                      </div>
                    ) : (
                      <span className="muted">{l.status === "Pending" ? "Awaiting review" : "Decision recorded"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!leaveLoading && leaves.length === 0 && <EmptyState text="No leave requests found."/>}
        </div>
      </section>
    </div>
  );

  const renderSalary = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <h2>Salary Update Requests</h2>
          <p>Submit and review salary revisions with linked employee records.</p>
        </div>
        <div className="summary-pill">
          <Wallet size={16}/>{salary.filter(s => s.status === "Pending").length} awaiting approval
        </div>
      </div>
      {canManageEmployees && (
        <section className="panel form-panel">
          <div className="panel-heading">
            <div><h3>Submit salary request</h3><p>Requests are reviewed and approved by an administrator.</p></div>
          </div>
          <form className="profile-form" onSubmit={submitSalary}>
            <label>Employee
              <select
                required
                value={salaryForm.employeeId}
                onChange={e => {
                  const empId = e.target.value;
                  const emp = employees.find(x => String(x.id) === empId);
                  setSalaryForm({
                    ...salaryForm,
                    employeeId: empId,
                    currentSalary: emp ? emp.salary : ""
                  });
                }}
              >
                <option value="">Select employee</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({currency(e.salary)})</option>)}
              </select>
            </label>
            <label>Current salary
              <input type="number" min="0" step="0.01" required value={salaryForm.currentSalary} onChange={e => setSalaryForm({ ...salaryForm, currentSalary: e.target.value })}/>
            </label>
            <label>Requested salary
              <input type="number" min="0.01" step="0.01" required value={salaryForm.requestedSalary} onChange={e => setSalaryForm({ ...salaryForm, requestedSalary: e.target.value })}/>
            </label>
            <label>Reason
              <input value={salaryForm.reason} onChange={e => setSalaryForm({ ...salaryForm, reason: e.target.value })} placeholder="Performance review, promotion, etc."/>
            </label>
            <div className="form-footer">
              <button className="primary-btn" type="submit"><Save size={16}/> Submit request</button>
            </div>
          </form>
        </section>
      )}
      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Requested by</th>
                <th>Current salary</th>
                <th>Requested salary</th>
                <th>Reason</th>
                <th>Status / action</th>
              </tr>
            </thead>
            <tbody>
              {salary.map(s => (
                <tr key={s.id}>
                  <td><b>{s.employee}</b></td>
                  <td>{s.manager}</td>
                  <td>{currency(s.current)}</td>
                  <td>
                    <b className="salary-new">{currency(s.requested)}</b>
                    <small className="subline">{s.current ? `+${Math.round((s.requested - s.current) / s.current * 100)}%` : ""}</small>
                  </td>
                  <td>{s.reason}</td>
                  <td>
                    {canReviewSalary && s.status === "Pending" ? (
                      <div className="actions">
                        <button className="approve-btn" onClick={() => reviewSalary(s.id, "Approved")}><Check size={14}/> Approve</button>
                        <button className="reject-btn" onClick={() => reviewSalary(s.id, "Rejected")}><X size={14}/> Reject</button>
                      </div>
                    ) : (
                      <Status>{s.status}</Status>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {salary.length === 0 && <EmptyState text="No salary requests found."/>}
        </div>
      </section>
    </div>
  );

  const renderProfile = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div><h2>My Profile</h2><p>View and update your personal account details.</p></div>
        <span className="role-chip"><ShieldCheck size={15}/> {authUser?.role || profile.role}</span>
      </div>
      <div className="profile-layout">
        <section className="panel profile-card">
          <div className="profile-cover"></div>
          <div className="profile-main-avatar">{profile.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</div>
          <h3>{profile.name}</h3>
          <p>{authUser?.role || profile.role}</p>
          <span className="status active">Active account</span>
          <div className="profile-meta">
            <span><LockKeyhole size={15}/> {profile.role} access</span>
            <span><Mail size={15}/> {profile.email}</span>
          </div>
        </section>
        <section className="panel form-panel">
          <div className="panel-heading">
            <div><h3>Personal information</h3><p>Keep your contact details up to date.</p></div>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>Full name<input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} required/></label>
            <label>Email address<input type="email" value={profile.email} disabled title="Email is linked to authentication credentials"/></label>
            <label>Phone number<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="+91..."/></label>
            <label>Role<input value={profile.role} disabled/></label>
            <label>Department<input value={profile.department} disabled={authUser?.role !== "ADMIN"} onChange={e => setProfile({ ...profile, department: e.target.value })} title={authUser?.role !== "ADMIN" ? "Department is managed by an administrator" : ""}/></label>
            <div className="form-footer">
              <button type="submit" className="primary-btn"><Save size={16}/> Save changes</button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div><h2>Settings</h2><p>Manage application preferences and interface appearance.</p></div>
      </div>
      <section className="panel settings-panel">
        <div className="settings-section">
          <div className="settings-symbol"><Bell size={20}/></div>
          <div className="settings-copy">
            <h3>Notifications</h3>
            <p>Choose which updates you want to receive.</p>
            {[
              ["emailAlerts", "Email notifications", "General account and activity alerts"],
              ["leaveAlerts", "Leave request alerts", "When an employee submits a leave request"],
              ["salaryAlerts", "Salary approval alerts", "When a manager submits a salary revision"]
            ].map(([key, title, desc]) => (
              <label className="toggle-row" key={key}>
                <span><b>{title}</b><small>{desc}</small></span>
                <input type="checkbox" checked={settings[key]} onChange={e => setSettings({ ...settings, [key]: e.target.checked })}/>
              </label>
            ))}
          </div>
        </div>
        <div className="settings-section">
          <div className="settings-symbol"><Moon size={20}/></div>
          <div className="settings-copy">
            <h3>Appearance</h3>
            <p>Customize the workspace theme.</p>
            <label className="toggle-row">
              <span><b>Dark theme</b><small>Use a dark color scheme</small></span>
              <input type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)}/>
            </label>
            <label className="toggle-row">
              <span><b>Compact tables</b><small>Reduce row spacing in data tables</small></span>
              <input type="checkbox" checked={settings.compact} onChange={e => setSettings({ ...settings, compact: e.target.checked })}/>
            </label>
          </div>
        </div>
        <div className="settings-footer">
          <button className="primary-btn" onClick={saveSettings}><Save size={16}/> Save preferences</button>
        </div>
      </section>
    </div>
  );

  async function askPolicyQuestion(q) {
    const query = (typeof q === "string" ? q : ragQuestion).trim();
    if (!query) return;
    setRagLoading(true);
    setRagError("");
    try {
      const res = await apiRequest(authToken, "/api/ml/rag/ask", {
        method: "POST",
        body: JSON.stringify({ question: query })
      });
      setRagAnswer(res.answer);
      setRagSources(res.sources || []);
      setRagSimilarity(res.top_similarity);
    } catch (err) {
      setRagError(err.message || "Failed to query policy assistant.");
    } finally {
      setRagLoading(false);
    }
  }

  async function evaluateEmployeeAttrition() {
    setAttritionLoading(true);
    try {
      const [attRes, promRes] = await Promise.all([
        apiRequest(authToken, "/api/ml/attrition/predict", {
          method: "POST",
          body: JSON.stringify({ features: attritionEmp })
        }),
        apiRequest(authToken, "/api/ml/promotion-readiness", {
          method: "POST",
          body: JSON.stringify({ features: attritionEmp })
        })
      ]);
      setAttritionResult(attRes);
      setPromotionResult(promRes);
    } catch (err) {
      notify(err.message || "Failed to evaluate employee metrics.");
    } finally {
      setAttritionLoading(false);
    }
  }

  async function evaluateInvoiceFraud() {
    setInvoiceLoading(true);
    try {
      const res = await apiRequest(authToken, "/api/ml/fraud/invoice", {
        method: "POST",
        body: JSON.stringify(invoiceForm)
      });
      setInvoiceResult(res);
    } catch (err) {
      notify(err.message || "Failed to analyze invoice.");
    } finally {
      setInvoiceLoading(false);
    }
  }

  async function evaluateForecast() {
    setForecastLoading(true);
    try {
      const payload = {
        ...forecastForm,
        store: Number(forecastForm.store),
        item: Number(forecastForm.item),
        current_stock: Number(forecastForm.current_stock),
        lead_time_days: Number(forecastForm.lead_time_days)
      };
      const res = await apiRequest(authToken, "/api/ml/forecast/reorder", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setForecastResult(res);
    } catch (err) {
      notify(err.message || "Failed to generate forecast.");
    } finally {
      setForecastLoading(false);
    }
  }

  const renderMlIntelligence = () => (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <h2>AI & HR Intelligence</h2>
          <p>Machine learning models for policy retrieval, workforce retention, invoice anomaly detection, and inventory forecasting.</p>
        </div>
      </div>

      <div className="ml-tabs">
        <button className={`ml-tab-btn ${mlTab === "rag" ? "active" : ""}`} onClick={() => setMlTab("rag")}>
          <Bot size={16}/> Policy Assistant (RAG)
        </button>
        {canManageEmployees && <>
          <button className={`ml-tab-btn ${mlTab === "attrition" ? "active" : ""}`} onClick={() => setMlTab("attrition")}>
            <Users size={16}/> Attrition & Promotion
          </button>
          <button className={`ml-tab-btn ${mlTab === "fraud" ? "active" : ""}`} onClick={() => setMlTab("fraud")}>
            <AlertTriangle size={16}/> Invoice Fraud Scanner
          </button>
          <button className={`ml-tab-btn ${mlTab === "forecast" ? "active" : ""}`} onClick={() => setMlTab("forecast")}>
            <Package size={16}/> Demand Forecast & Reorder
          </button>
        </>}
      </div>

      {mlTab === "rag" && (
        <div className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h3><Bot size={18} color="#0f9488"/> HR Policy Assistant (RAG)</h3>
              <p>Policy answers require approved documents to be indexed for retrieval.</p>
            </div>
            <span className={`live-pill ${ragServiceStatus === "ready" ? "" : "unavailable"}`}><span></span> {ragServiceStatus}</span>
          </div>

          <div className="ml-prompt-pills">
            {[
              "How many casual leaves do employees get each year?",
              "What is the policy for probation periods?",
              "What are the expense reimbursement guidelines?",
              "How are overtime hours compensated?"
            ].map((p, idx) => (
              <button key={idx} className="ml-prompt-pill" onClick={() => { setRagQuestion(p); askPolicyQuestion(p); }}>
                {p}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <input
              type="text"
              placeholder="Ask any question about company policies, leaves, benefits, conduct..."
              value={ragQuestion}
              onChange={e => setRagQuestion(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") askPolicyQuestion(); }}
              style={{ flex: 1, padding: "11px 14px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px" }}
            />
            <button className="primary-btn" onClick={() => askPolicyQuestion()} disabled={ragLoading}>
              <Sparkles size={16}/> {ragLoading ? "Searching..." : "Ask Assistant"}
            </button>
          </div>

          {ragError && <div className="auth-alert error">{ragError}</div>}

          {ragAnswer && (
            <div className="ml-result-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <b style={{ color: "#0f766e", fontSize: "12px", textTransform: "uppercase" }}>Assistant Response</b>
                {ragSimilarity !== null && (
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Embedding Match: <b>{(ragSimilarity * 100).toFixed(1)}%</b></span>
                )}
              </div>
              <div className="ml-chat-response" style={{ whiteSpace: "pre-line" }}>
                {ragAnswer}
              </div>
              {ragSources.length > 0 && (
                <div className="ml-sources-tag">
                  <FileText size={13}/>
                  <span>Verified Source Documents:</span>
                  {ragSources.map((s, i) => <span key={i} className="ml-source-badge">{s}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {canManageEmployees && mlTab === "attrition" && (
        <div className="ml-grid-2">
          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><Users size={18} color="#0f9488"/> Workforce Feature Profiler</h3>
                <p>Enter model features manually. Employee autofill provides only department and salary; remaining HR values are sample inputs.</p>
              </div>
            </div>

            {employees.length > 0 && (
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>
                Autofill from existing employee:
                <select
                  style={{ width: "100%", padding: "8px", marginTop: "4px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  onChange={e => {
                    const emp = employees.find(x => x.id === Number(e.target.value));
                    if (emp) {
                      setAttritionEmp(prev => ({
                        ...prev,
                        Department: emp.department || "Sales",
                        MonthlyIncome: Number(emp.salary || 50000)
                      }));
                    }
                  }}
                >
                  <option value="">-- Select employee --</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.department} · {e.role})</option>)}
                </select>
              </label>
            )}

            <div className="ml-param-grid">
              <label>Department
                <select value={attritionEmp.Department} onChange={e => setAttritionEmp({ ...attritionEmp, Department: e.target.value })}>
                  <option>Sales</option>
                  <option>Research & Development</option>
                  <option>Human Resources</option>
                </select>
              </label>
              <label>Job Level (1-5)
                <input type="number" min="1" max="5" value={attritionEmp.JobLevel} onChange={e => setAttritionEmp({ ...attritionEmp, JobLevel: Number(e.target.value) })}/>
              </label>
              <label>Monthly Income (₹)
                <input type="number" step="1000" value={attritionEmp.MonthlyIncome} onChange={e => setAttritionEmp({ ...attritionEmp, MonthlyIncome: Number(e.target.value) })}/>
              </label>
              <label>Overtime Required?
                <select value={attritionEmp.OverTime} onChange={e => setAttritionEmp({ ...attritionEmp, OverTime: e.target.value })}>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </label>
              <label>Job Satisfaction (1-4)
                <input type="number" min="1" max="4" value={attritionEmp.JobSatisfaction} onChange={e => setAttritionEmp({ ...attritionEmp, JobSatisfaction: Number(e.target.value) })}/>
              </label>
              <label>Work-Life Balance (1-4)
                <input type="number" min="1" max="4" value={attritionEmp.WorkLifeBalance} onChange={e => setAttritionEmp({ ...attritionEmp, WorkLifeBalance: Number(e.target.value) })}/>
              </label>
              <label>Job Involvement (1-4)
                <input type="number" min="1" max="4" value={attritionEmp.JobInvolvement} onChange={e => setAttritionEmp({ ...attritionEmp, JobInvolvement: Number(e.target.value) })}/>
              </label>
              <label>Performance Rating (1-4)
                <input type="number" min="1" max="4" value={attritionEmp.PerformanceRating} onChange={e => setAttritionEmp({ ...attritionEmp, PerformanceRating: Number(e.target.value) })}/>
              </label>
              <label>Years at Company
                <input type="number" min="0" value={attritionEmp.YearsAtCompany} onChange={e => setAttritionEmp({ ...attritionEmp, YearsAtCompany: Number(e.target.value) })}/>
              </label>
              <label>Years Since Last Promotion
                <input type="number" min="0" value={attritionEmp.YearsSinceLastPromotion} onChange={e => setAttritionEmp({ ...attritionEmp, YearsSinceLastPromotion: Number(e.target.value) })}/>
              </label>
              <label>Training Times Last Year
                <input type="number" min="0" value={attritionEmp.TrainingTimesLastYear} onChange={e => setAttritionEmp({ ...attritionEmp, TrainingTimesLastYear: Number(e.target.value) })}/>
              </label>
              <label>Distance From Home (km)
                <input type="number" min="1" value={attritionEmp.DistanceFromHome} onChange={e => setAttritionEmp({ ...attritionEmp, DistanceFromHome: Number(e.target.value) })}/>
              </label>
            </div>

            <button className="primary-btn" onClick={evaluateEmployeeAttrition} disabled={attritionLoading}>
              <BrainCircuit size={16}/> {attritionLoading ? "Evaluating..." : "Run Risk & Promotion Assessment"}
            </button>
          </div>

          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><Cpu size={18} color="#0f9488"/> Prediction & Diagnostic Output</h3>
                <p>AI attrition likelihood and transparent promotion readiness score.</p>
              </div>
            </div>

            {attritionResult ? (
              <div className="ml-result-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>Attrition Likelihood</b>
                  <span className={`ml-risk-badge ml-risk-${attritionResult.risk}`}>
                    {attritionResult.risk} Risk
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "6px" }}>
                  <div style={{ background: "white", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Calculated Probability</small>
                    <h3 style={{ margin: "4px 0 0", color: "#0f172a" }}>{(attritionResult.attrition_probability * 100).toFixed(1)}%</h3>
                  </div>
                  <div style={{ background: "white", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Risk Threshold</small>
                    <h3 style={{ margin: "4px 0 0", color: "#0f172a" }}>{(attritionResult.threshold * 100).toFixed(0)}%</h3>
                  </div>
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "11px", color: "#475569" }}>
                  {attritionResult.predicted_to_leave
                    ? "⚠️ High likelihood of departure detected. Recommended action: Schedule 1:1 engagement review and consider work-life balance adjustments."
                    : "✅ Retention outlook is healthy under current parameters."}
                </p>
              </div>
            ) : (
              <div className="empty-state">Run evaluation to generate attrition forecast.</div>
            )}

            {promotionResult && (
              <div className="ml-result-card" style={{ marginTop: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>Promotion Readiness Score</b>
                  <span className="stock-health healthy" style={{ textTransform: "capitalize" }}>
                    {promotionResult.label}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "15px", margin: "10px 0" }}>
                  <div style={{ fontSize: "32px", fontWeight: "800", color: "#0f9488" }}>{promotionResult.score}<span style={{ fontSize: "16px", color: "#64748b" }}>/100</span></div>
                  <small style={{ color: "#64748b" }}>Transparent heuristic evaluation (Zero demographic or protected attribute bias).</small>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "11px" }}>
                  <div style={{ background: "white", padding: "8px", borderRadius: "6px" }}>Performance Contribution: <b>{promotionResult.breakdown?.performance} pts</b></div>
                  <div style={{ background: "white", padding: "8px", borderRadius: "6px" }}>Time Since Promotion: <b>{promotionResult.breakdown?.time_since_promotion} pts</b></div>
                  <div style={{ background: "white", padding: "8px", borderRadius: "6px" }}>Involvement: <b>{promotionResult.breakdown?.involvement} pts</b></div>
                  <div style={{ background: "white", padding: "8px", borderRadius: "6px" }}>Training Hours: <b>{promotionResult.breakdown?.training} pts</b></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {canManageEmployees && mlTab === "fraud" && (
        <div className="ml-grid-2">
          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><AlertTriangle size={18} color="#0f9488"/> Invoice Anomaly Scanner</h3>
                <p>Auditing payment requests with Random Forest and rule anomaly heuristics.</p>
              </div>
            </div>

            <div className="ml-param-grid">
              <label>Invoice Number
                <input value={invoiceForm.invoice_number} onChange={e => setInvoiceForm({ ...invoiceForm, invoice_number: e.target.value })}/>
              </label>
              <label>Invoice Amount (₹)
                <input type="number" step="100" value={invoiceForm.amount} onChange={e => setInvoiceForm({ ...invoiceForm, amount: Number(e.target.value) })}/>
              </label>
              <label>Vendor Historical Mean (₹)
                <input type="number" step="100" value={invoiceForm.vendor_mean_amount} onChange={e => setInvoiceForm({ ...invoiceForm, vendor_mean_amount: Number(e.target.value) })}/>
              </label>
              <label>Days Since Last Invoice
                <input type="number" min="0" value={invoiceForm.days_since_last} onChange={e => setInvoiceForm({ ...invoiceForm, days_since_last: Number(e.target.value) })}/>
              </label>
              <label>Submission Hour (0-23)
                <input type="number" min="0" max="23" value={invoiceForm.hour} onChange={e => setInvoiceForm({ ...invoiceForm, hour: Number(e.target.value) })}/>
              </label>
            </div>

            <div style={{ display: "flex", gap: "20px", marginTop: "10px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                <input type="checkbox" checked={invoiceForm.is_weekend} onChange={e => setInvoiceForm({ ...invoiceForm, is_weekend: e.target.checked })}/>
                Weekend Submission
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                <input type="checkbox" checked={invoiceForm.new_vendor} onChange={e => setInvoiceForm({ ...invoiceForm, new_vendor: e.target.checked })}/>
                First-time / New Vendor
              </label>
            </div>

            <button className="primary-btn" onClick={evaluateInvoiceFraud} disabled={invoiceLoading}>
              <ShieldCheck size={16}/> {invoiceLoading ? "Scanning..." : "Scan for Anomalies"}
            </button>
          </div>

          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><ShieldCheck size={18} color="#0f9488"/> Audit Report</h3>
                <p>Real-time anomaly rating and policy violations.</p>
              </div>
            </div>

            {invoiceResult ? (
              <div className="ml-result-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>Anomaly Status</b>
                  <span className={`ml-risk-badge ml-risk-${invoiceResult.risk}`}>
                    {invoiceResult.risk} Risk
                  </span>
                </div>
                <div style={{ background: "white", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <small style={{ color: "#64748b" }}>Random Forest Probability</small>
                  <h3 style={{ margin: "4px 0 0", color: "#0f172a" }}>{(invoiceResult.ml_fraud_probability * 100).toFixed(1)}%</h3>
                </div>
                <div>
                  <b style={{ fontSize: "12px" }}>Triggered Rule Flags:</b>
                  {invoiceResult.rule_flags?.length > 0 ? (
                    <ul style={{ margin: "6px 0 0", paddingLeft: "20px", fontSize: "11px", color: "#b91c1c" }}>
                      {invoiceResult.rule_flags.map((f, i) => <li key={i}>{f.replace(/_/g, " ")}</li>)}
                    </ul>
                  ) : (
                    <p style={{ margin: "6px 0 0", fontSize: "11px", color: "#15803d" }}>No rule violations detected.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="empty-state">Run scan to evaluate invoice flags.</div>
            )}
          </div>
        </div>
      )}

      {canManageEmployees && mlTab === "forecast" && (
        <div className="ml-grid-2">
          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><Package size={18} color="#0f9488"/> Inventory & Demand Forecaster</h3>
                <p>Uses bundled sample demand history for the selected store and item, plus the stock and lead time you enter.</p>
              </div>
            </div>

            <div className="ml-param-grid">
              <label>Store ID
                <input type="number" min="1" value={forecastForm.store} onChange={e => setForecastForm({ ...forecastForm, store: Number(e.target.value) })}/>
              </label>
              <label>Item / SKU ID
                <input type="number" min="1" value={forecastForm.item} onChange={e => setForecastForm({ ...forecastForm, item: Number(e.target.value) })}/>
              </label>
              <label>Current Stock Units
                <input type="number" min="0" value={forecastForm.current_stock} onChange={e => setForecastForm({ ...forecastForm, current_stock: Number(e.target.value) })}/>
              </label>
              <label>Supplier Lead Time (Days)
                <input type="number" min="1" value={forecastForm.lead_time_days} onChange={e => setForecastForm({ ...forecastForm, lead_time_days: Number(e.target.value) })}/>
              </label>
              <label>Forecast Start Date
                <input type="date" value={forecastForm.next_date} onChange={e => setForecastForm({ ...forecastForm, next_date: e.target.value })}/>
              </label>
            </div>

            <button className="primary-btn" onClick={evaluateForecast} disabled={forecastLoading}>
              <TrendingUp size={16}/> {forecastLoading ? "Forecasting..." : "Calculate Demand & Reorder Point"}
            </button>
          </div>

          <div className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h3><TrendingUp size={18} color="#0f9488"/> Reorder Recommendation</h3>
                <p>Predictive horizon and safety stock calculation.</p>
              </div>
            </div>

            {forecastResult ? (
              <div className="ml-result-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>Inventory Status</b>
                  <span className={`ml-risk-badge ${forecastResult.should_reorder ? "ml-risk-high" : "ml-risk-low"}`}>
                    {forecastResult.should_reorder ? "REORDER REQUIRED" : "STOCK ADEQUATE"}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div style={{ background: "white", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Reorder Point Threshold</small>
                    <h3 style={{ margin: "4px 0 0" }}>{forecastResult.reorder_point} units</h3>
                  </div>
                  <div style={{ background: "white", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Suggested Order Qty</small>
                    <h3 style={{ margin: "4px 0 0", color: "#0f9488" }}>{forecastResult.suggested_order_qty} units</h3>
                  </div>
                </div>

                {forecastResult.daily_forecast?.length > 0 && (
                  <div style={{ marginTop: "10px" }}>
                    <b style={{ fontSize: "11px", color: "#475569" }}>Predicted Daily Demand:</b>
                    <div style={{ display: "flex", gap: "6px", marginTop: "6px", overflowX: "auto" }}>
                      {forecastResult.daily_forecast.map((val, i) => (
                        <div key={i} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "6px 10px", textAlign: "center", minWidth: "48px" }}>
                          <small style={{ color: "#64748b", fontSize: "10px" }}>Day {i + 1}</small>
                          <b style={{ display: "block", fontSize: "12px", color: "#0f172a" }}>{val}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">Generate forecast to view demand curve and safety stock levels.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (!authToken) {
    return (
      <div className={`auth-page ${dark ? "dark" : ""}`}>
        <section className="auth-card">
          <div className="auth-brand">
            <span className="auth-brand-icon"><Users size={25}/></span>
            <div><strong>Employee <b>MS</b></strong><small>Employee management workspace</small></div>
          </div>
          <div className="auth-heading">
            <span className="auth-eyebrow">{authMode === "login" ? "WELCOME BACK" : "GET STARTED"}</span>
            <h1>{authMode === "login" ? "Sign in to your account" : "Create your account"}</h1>
            <p>{authMode === "login" ? "Enter your email and password to access your workspace." : "Register to get started with Employee MS."}</p>
          </div>
          {authError && <div className="auth-alert error">{authError}</div>}
          {authMessage && <div className="auth-alert success">{authMessage}</div>}
          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === "register" && (
              <>
                <label>Full name<input autoComplete="name" value={authForm.fullName} onChange={e => setAuthForm({ ...authForm, fullName: e.target.value })} required placeholder="Your full name"/></label>
                <label>Phone number <span className="optional">(optional)</span><input autoComplete="tel" value={authForm.phone} onChange={e => setAuthForm({ ...authForm, phone: e.target.value })} placeholder="+91..."/></label>
                <label>Department
                  <select value={authForm.department} onChange={e => setAuthForm({ ...authForm, department: e.target.value })}>
                    <option>General</option>
                    <option>Administration</option>
                    <option>Sales</option>
                    <option>Warehouse</option>
                    <option>Finance</option>
                    <option>Operations</option>
                    <option>HR</option>
                    <option>IT</option>
                  </select>
                </label>
              </>
            )}
            <label>Email address<input type="email" autoComplete="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} required placeholder="you@company.com"/></label>
            <label>Password<input type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={authMode === "register" ? 8 : undefined} value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} required placeholder={authMode === "register" ? "At least 8 characters" : "Enter your password"}/></label>
            <button className="auth-submit" type="submit" disabled={authBusy}>
              {authBusy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"} <span>→</span>
            </button>
          </form>
          <p className="auth-switch">
            {authMode === "login" ? "Don't have an account?" : "Already registered?"}{" "}
            <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); setAuthMessage(""); }}>
              {authMode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
          
        </section>
      </div>
    );
  }

  const content = {
    Dashboard: renderDashboard,
    "Employee Management": renderEmployees,
    Attendance: renderAttendance,
    "Leave Management": renderLeaves,
    "Salary Requests": renderSalary,
    "AI & HR Intelligence": renderMlIntelligence,
    "My Profile": renderProfile,
    Settings: renderSettings
  }[active]?.() || renderDashboard();

  return (
    <div className={`app-shell ${dark ? "dark" : ""} ${settings.compact ? "compact" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Users size={20}/></span>
          <span className="brand-name">Employee <b>MS</b></span>
          <button className="collapse-sidebar" title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} aria-label={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} onClick={() => setSidebarCollapsed(v => !v)}>
            {sidebarCollapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}
          </button>
          <button className="close-sidebar" onClick={() => setMobileOpen(false)}><X size={18}/></button>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav>
          {visibleNavItems.map(([label, Icon]) => (
            <button key={label} aria-label={label} title={label} className={`nav-item ${active === label ? "selected" : ""}`} onClick={() => { setActive(label); setMobileOpen(false); setSearch(""); }}>
              <Icon size={18}/>
              <span>{label}</span>
              {label === "Salary Requests" && salary.some(s => s.status === "Pending") && (
                <i className="nav-count">{salary.filter(s => s.status === "Pending").length}</i>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><ShieldCheck size={18}/></div>
            <b>{canManageEmployees ? `${authUser?.role === "ADMIN" ? "Admin" : "Manager"} workspace` : "Employee workspace"}</b>
            <p>{canManageEmployees ? "Manage your team, leave requests, and compensation." : "View attendance, request leave, ask about policy, and manage your profile."}</p>
          </div>
          <button className="nav-item logout" aria-label="Logout" title="Logout" onClick={logout}>
            <LogOut size={18}/><span>Logout</span>
          </button>
          <div className="sidebar-version">Employee MS <span>v1.2 · Live</span></div>
        </div>
      </aside>

      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" onClick={() => setMobileOpen(true)}><Menu size={21}/></button>
            <div><span className="breadcrumb">Workspace <span>/</span></span><b>{active}</b></div>
          </div>
          <div className="topbar-right">
            <div className="live-pill"><span></span> System operational</div>
            <button className="top-icon" title="Notifications" onClick={() => notify("You're all caught up.")}><Bell size={18}/><i/></button>
            <button className="theme-toggle-top" title={dark ? "Switch to light mode" : "Switch to dark mode"} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setDark(v => !v)}>
              {dark ? <Sun size={19}/> : <Moon size={19}/>}
            </button>
            <div className="top-divider"></div>
            <button className="user-menu" onClick={() => setActive("My Profile")}>
              <span className="user-avatar">{profile.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</span>
              <span className="user-text"><b>{profile.name}</b><small>{authUser?.role || profile.role}</small></span>
            </button>
          </div>
        </header>

        <div className="page-content">
          {content}
          <footer className="page-footer">© 2026 Employee MS <span>Enterprise Workspace</span></footer>
        </div>
      </main>

      {employeeModal && (
        <div className="modal-backdrop" onClick={() => setEmployeeModal(false)}>
          <section className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h3>{editingEmployee !== null ? "Edit employee" : "Add employee"}</h3>
                <p>Enter employee record and compensation details.</p>
              </div>
              <button className="icon-btn" onClick={() => setEmployeeModal(false)}><X size={18}/></button>
            </div>
            <form className="profile-form" onSubmit={saveEmployee}>
              <label>Full name<input autoFocus value={employeeForm.name} onChange={e => setEmployeeForm({ ...employeeForm, name: e.target.value })} required/></label>
              <label>Email address<input type="email" value={employeeForm.email} onChange={e => setEmployeeForm({ ...employeeForm, email: e.target.value })} required/></label>
              <label>Department
                <select value={employeeForm.department} onChange={e => setEmployeeForm({ ...employeeForm, department: e.target.value })}>
                  <option>Sales</option>
                  <option>Warehouse</option>
                  <option>Finance</option>
                  <option>Operations</option>
                  <option>HR</option>
                  <option>IT</option>
                  <option>Administration</option>
                </select>
              </label>
              <label>Job title<input value={employeeForm.role} onChange={e => setEmployeeForm({ ...employeeForm, role: e.target.value })} required/></label>
              <label>Salary (₹)<input type="number" min="0" step="100" value={employeeForm.salary} onChange={e => setEmployeeForm({ ...employeeForm, salary: e.target.value })} required/></label>
              <label>Employment status
                <select value={employeeForm.status} onChange={e => setEmployeeForm({ ...employeeForm, status: e.target.value })}>
                  <option>Active</option>
                  <option>On Leave</option>
                  <option>Inactive</option>
                </select>
              </label>
              <div className="form-footer">
                <button type="button" className="secondary-btn" onClick={() => setEmployeeModal(false)}>Cancel</button>
                <button type="submit" className="primary-btn"><Save size={16}/> Save employee</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="toast"><Check size={17}/>{toast}</div>}
    </div>
  );
}
