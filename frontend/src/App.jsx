
import { useEffect, useState } from "react";
import { apiRequest } from "./api";

const emptyLot = {
  block_no: "",
  lot_no: "",
  owner: "",
  user_id: "",
  status: "occupied",
};

const emptyDue = {
  month: "",
  monthly_amount: "500",
  description: "",
};

const emptyPayment = {
  lot_id: "",
  due_id: "",
  amount: "",
  payment_date: new Date().toISOString().slice(0, 10),
  method: "cash",
};

function money(value) {
  return Number(value || 0).toLocaleString("en-PH", {
    style: "currency",
    currency: "PHP",
  });
}

const pageInfo = {
  balances: {
    title: "Dashboard",
    subtitle: "Overview of your homeowners association dues.",
    icon: "▦",
  },
  lots: {
    title: "Lots Management",
    subtitle: "Manage homeowner information and property records.",
    icon: "⌂",
  },
  dues: {
    title: "Monthly Dues",
    subtitle: "Manage and monitor monthly association dues.",
    icon: "▣",
  },
  payments: {
    title: "Payment Records",
    subtitle: "View and manage homeowner payment transactions.",
    icon: "₱",
  },
  delinquent: {
    title: "Delinquent Accounts",
    subtitle: "Monitor homeowners with three or more unpaid months.",
    icon: "⚠",
  },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("treasurer@hoa.test");
  const [password, setPassword] = useState("password");

  const [tab, setTab] = useState("balances");
  const [rows, setRows] = useState([]);
  const [lots, setLots] = useState([]);
  const [dues, setDues] = useState([]);

  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const isTreasurer = user?.role === "treasurer";

  const tabs = [
    { id: "balances", label: "Dashboard", icon: "▦" },
    { id: "lots", label: "Lots Management", icon: "⌂" },
    { id: "dues", label: "Monthly Dues", icon: "▣" },
    { id: "payments", label: "Payments", icon: "₱" },
    ...(isTreasurer
      ? [{ id: "delinquent", label: "Delinquent Accounts", icon: "⚠" }]
      : []),
  ];

  async function login(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const result = await apiRequest("login.php", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      setUser(result.user);
      setTab("balances");
      setMessage("Welcome to KapitbahayHOA!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await apiRequest("logout.php", { method: "POST" });
    } catch (err) {
      console.error(err);
    }

    setUser(null);
    setRows([]);
    setLots([]);
    setDues([]);
    setForm({});
    setEditingId(null);
    setMessage("");
    setError("");
  }

  async function loadData() {
    if (!user) return;

    setLoading(true);
    setError("");

    try {
      const endpoint = `${tab}.php`;
      const result = await apiRequest(endpoint);

      setRows(result.data || []);

      if (tab === "payments") {
        const [lotResult, dueResult] = await Promise.all([
          apiRequest("lots.php"),
          apiRequest("dues.php"),
        ]);

        setLots(lotResult.data || []);
        setDues(dueResult.data || []);
      }

      if (tab === "lots") {
        setLots(result.data || []);
      }

      if (tab === "dues") {
        setDues(result.data || []);
      }
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user, tab]);

  function changeTab(id) {
    setTab(id);
    setSearch("");
    setForm({});
    setEditingId(null);
    setMessage("");
    setError("");
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function startEdit(item) {
    setEditingId(item.id);

    if (tab === "lots") {
      setForm({
        block_no: item.block_no || "",
        lot_no: item.lot_no || "",
        owner: item.owner || "",
        user_id: item.user_id || "",
        status: item.status || "occupied",
      });
    }

    if (tab === "dues") {
      setForm({
        month: item.month || "",
        monthly_amount: item.monthly_amount || "",
        description: item.description || "",
      });
    }

    if (tab === "payments") {
      setForm({
        lot_id: item.lot_id || "",
        due_id: item.due_id || "",
        amount: item.amount || "",
        payment_date: item.payment_date || "",
        method: item.method || "cash",
      });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveRecord(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const endpoint = `${tab}.php`;
      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `${endpoint}?id=${editingId}`
        : endpoint;

      const payload = { ...form };

      if (tab === "lots") {
        payload.user_id = payload.user_id || null;
      }

      if (tab === "payments") {
        payload.lot_id = Number(payload.lot_id);
        payload.due_id = Number(payload.due_id);
        payload.amount = Number(payload.amount);
      }

      if (tab === "dues") {
        payload.monthly_amount = Number(payload.monthly_amount);
      }

      const result = await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });

      setMessage(result.message || "Record saved successfully.");
      setForm({});
      setEditingId(null);

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteRecord(id) {
    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const result = await apiRequest(`${tab}.php?id=${id}`, {
        method: "DELETE",
      });

      setMessage(result.message || "Record deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredRows = rows.filter((item) =>
    Object.values(item).some((value) =>
      String(value ?? "").toLowerCase().includes(search.toLowerCase().trim())
    )
  );

  const totalBalance = rows.reduce(
    (sum, item) => sum + Number(item.balance || 0),
    0
  );

  const totalUnpaidMonths = rows.reduce(
    (sum, item) => sum + Number(item.months_unpaid || 0),
    0
  );

  const delinquentCount = rows.filter(
    (item) => item.is_delinquent
  ).length;

  const styles = `
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: #f4f6fa;
      color: #172033;
      font-family: Inter, Arial, sans-serif;
    }

    button, input, select {
      font: inherit;
    }

    button {
      cursor: pointer;
      transition: 0.2s ease;
    }

    button:hover {
      filter: brightness(.95);
    }

    .login-page {
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 24px;
      background: linear-gradient(135deg, #14284b, #3157a4);
    }

    .login-card {
      width: 100%;
      max-width: 430px;
      background: white;
      padding: 38px;
      border-radius: 18px;
      box-shadow: 0 20px 60px rgba(0,0,0,.18);
    }

    .login-logo {
      width: 65px;
      height: 65px;
      margin: 0 auto 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 18px;
      background: #eaf0fa;
      color: #244b91;
      font-size: 32px;
    }

    .login-card h1 {
      text-align: center;
      font-size: 25px;
      margin: 0 0 8px;
      color: #172b4d;
    }

    .login-subtitle {
      text-align: center;
      color: #788397;
      font-size: 13px;
      margin-bottom: 28px;
    }

    .login-card label, .field label {
      display: block;
      color: #344054;
      font-weight: 600;
      font-size: 13px;
      margin-bottom: 8px;
    }

    .login-card input, .field input, .field select {
      width: 100%;
      padding: 12px 14px;
      border: 1px solid #dce2ec;
      border-radius: 9px;
      background: white;
      color: #172033;
      outline: none;
    }

    .login-card input {
      margin-bottom: 18px;
    }

    .primary-button {
      background: #3157a4;
      color: white;
      border: 0;
      border-radius: 9px;
      padding: 12px 18px;
      font-weight: 600;
    }

    .login-button {
      width: 100%;
      margin-top: 8px;
      padding: 14px;
    }

    .demo-box {
      background: #f4f7fc;
      border: 1px solid #e5eaf3;
      border-radius: 10px;
      padding: 14px;
      margin-top: 24px;
      color: #536178;
      font-size: 12px;
      line-height: 1.8;
    }

    .demo-box strong {
      color: #172b4d;
    }

    .app-layout {
      min-height: 100vh;
      display: flex;
    }

    .sidebar {
      width: 255px;
      background: #172b4d;
      color: white;
      padding: 25px 16px;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0 10px 30px;
      border-bottom: 1px solid rgba(255,255,255,.12);
    }

    .brand-icon {
      width: 43px;
      height: 43px;
      border-radius: 12px;
      background: #3157a4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 23px;
    }

    .brand-name {
      font-size: 17px;
      font-weight: 800;
    }

    .brand-caption {
      font-size: 10px;
      color: #aab8d0;
      margin-top: 4px;
    }

    .nav-label {
      color: #91a2bd;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1.3px;
      padding: 28px 12px 12px;
    }

    .sidebar nav {
      display: grid;
      gap: 7px;
    }

    .nav-button {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      border: 0;
      background: transparent;
      color: #c5d0e1;
      padding: 13px 14px;
      border-radius: 9px;
      text-align: left;
      font-size: 13px;
      font-weight: 500;
    }

    .nav-button.active {
      background: #3157a4;
      color: white;
      font-weight: 700;
    }

    .nav-icon {
      width: 20px;
      text-align: center;
      font-size: 17px;
    }

    .sidebar-bottom {
      margin-top: auto;
      padding: 18px 10px 0;
      border-top: 1px solid rgba(255,255,255,.12);
    }

    .sidebar-user {
      font-size: 13px;
      font-weight: 700;
      color: white;
    }

    .sidebar-role {
      color: #aab8d0;
      font-size: 11px;
      margin-top: 5px;
      text-transform: capitalize;
    }

    .logout-button {
      width: 100%;
      margin-top: 18px;
      background: rgba(255,255,255,.1);
      color: white;
      border: 1px solid rgba(255,255,255,.15);
      border-radius: 8px;
      padding: 11px;
      font-size: 12px;
    }

    .main-area {
      flex: 1;
      min-width: 0;
    }

    .topbar {
      min-height: 76px;
      padding: 16px 34px;
      background: white;
      border-bottom: 1px solid #e9edf3;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
    }

    .topbar-title {
      font-size: 14px;
      font-weight: 700;
      color: #172b4d;
    }

    .topbar-caption {
      color: #8a94a6;
      font-size: 11px;
      margin-top: 4px;
    }

    .profile {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .avatar {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #eaf0fa;
      color: #3157a4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
    }

    .profile-name {
      font-size: 12px;
      font-weight: 700;
    }

    .profile-role {
      font-size: 10px;
      color: #8a94a6;
      margin-top: 3px;
      text-transform: capitalize;
    }

    .content {
      max-width: 1500px;
      margin: 0 auto;
      padding: 32px;
    }

    .page-heading {
      margin-bottom: 25px;
    }

    .page-heading h1 {
      margin: 0;
      font-size: 25px;
      color: #172b4d;
    }

    .page-heading p {
      color: #8590a2;
      font-size: 13px;
      margin-top: 8px;
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
      margin: 25px 0;
    }

    .summary-card {
      background: white;
      border: 1px solid #e9edf3;
      border-radius: 13px;
      padding: 22px;
      box-shadow: 0 3px 12px rgba(20,40,75,.03);
    }

    .summary-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }

    .summary-label {
      color: #7d889b;
      font-size: 12px;
      font-weight: 600;
    }

    .summary-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #eaf0fa;
      color: #3157a4;
      font-size: 19px;
    }

    .summary-value {
      display: block;
      font-size: 25px;
      font-weight: 800;
      color: #172b4d;
      margin-top: 16px;
    }

    .summary-note {
      color: #9aa3b1;
      font-size: 11px;
      margin-top: 7px;
    }

    .panel {
      background: white;
      border: 1px solid #e9edf3;
      border-radius: 13px;
      padding: 22px;
      margin-bottom: 22px;
      box-shadow: 0 3px 12px rgba(20,40,75,.03);
    }

    .panel-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }

    .panel-heading h2, .panel h3 {
      color: #172b4d;
      font-size: 15px;
      margin: 0;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 17px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .field label {
      margin: 0;
    }

    .form-actions {
      display: flex;
      gap: 9px;
      margin-top: 20px;
      flex-wrap: wrap;
    }

    .secondary-button {
      background: #edf1f7;
      color: #475467;
      border: 0;
      border-radius: 9px;
      padding: 12px 18px;
      font-weight: 600;
    }

    .search-input {
      width: 100%;
      max-width: 330px;
      padding: 11px 14px;
      border: 1px solid #dce2ec;
      border-radius: 9px;
      outline: none;
      font-size: 12px;
    }

    .table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 700px;
      text-align: left;
    }

    th {
      padding: 14px;
      background: #f5f7fb;
      color: #657188;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: .6px;
      white-space: nowrap;
    }

    td {
      padding: 14px;
      border-bottom: 1px solid #edf0f5;
      color: #344054;
      font-size: 12px;
      white-space: nowrap;
    }

    tbody tr:hover {
      background: #f8faff;
    }

    .badge {
      display: inline-block;
      border-radius: 20px;
      padding: 6px 10px;
      font-size: 10px;
      font-weight: 700;
      text-transform: capitalize;
    }

    .badge-good {
      background: #e5f5ed;
      color: #18794e;
    }

    .badge-danger {
      background: #fff0ef;
      color: #bd3932;
    }

    .badge-neutral {
      background: #edf1f7;
      color: #596579;
    }

    .action-group {
      display: flex;
      gap: 6px;
    }

    .edit-button, .delete-button {
      border: 0;
      border-radius: 7px;
      padding: 7px 10px;
      font-size: 11px;
      font-weight: 600;
    }

    .edit-button {
      color: #3157a4;
      background: #eaf0fa;
    }

    .delete-button {
      color: #bd3932;
      background: #fff0ef;
    }

    .alert-success, .alert-error {
      padding: 13px 16px;
      border-radius: 9px;
      margin-bottom: 18px;
      font-size: 12px;
    }

    .alert-success {
      background: #e8f6ee;
      color: #18794e;
    }

    .alert-error {
      background: #fff0ef;
      color: #bd3932;
    }

    .empty {
      text-align: center;
      padding: 30px;
      color: #9aa3b1;
    }

    .loading {
      color: #3157a4;
      font-size: 12px;
      margin-bottom: 15px;
    }

    .footer {
      text-align: center;
      color: #9aa3b1;
      font-size: 11px;
      padding: 25px;
      border-top: 1px solid #e9edf3;
      margin-top: 30px;
    }

    @media (max-width: 900px) {
      .sidebar {
        width: 210px;
      }

      .content {
        padding: 22px;
      }

      .topbar {
        padding: 15px 22px;
      }
    }

    @media (max-width: 650px) {
      .app-layout {
        display: block;
      }

      .sidebar {
        width: 100%;
        padding: 16px;
      }

      .brand {
        padding-bottom: 15px;
      }

      .nav-label {
        padding-top: 16px;
      }

      .sidebar nav {
        display: flex;
        overflow-x: auto;
        padding-bottom: 5px;
      }

      .nav-button {
        width: auto;
        flex-shrink: 0;
        white-space: nowrap;
        padding: 10px 12px;
      }

      .sidebar-bottom {
        display: none;
      }

      .topbar {
        padding: 14px 18px;
      }

      .content {
        padding: 20px 14px;
      }

      .summary-grid {
        grid-template-columns: 1fr;
        gap: 12px;
      }

      .form-grid {
        grid-template-columns: 1fr;
      }

      .login-card {
        padding: 27px 22px;
      }

      .page-heading h1 {
        font-size: 21px;
      }
    }
  `;

  // LOGIN SCREEN
  if (!user) {
    return (
      <>
        <style>{styles}</style>

        <div className="login-page">
          <form className="login-card" onSubmit={login}>
            <div className="login-logo">⌂</div>

            <h1>KapitbahayHOA</h1>
            <p className="login-subtitle">
              Homeowners Association Dues Management System
            </p>

            {error && <div className="alert-error">{error}</div>}

            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <button
              className="primary-button login-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Sign In"}
            </button>

            <div className="demo-box">
              <strong>Demo Accounts</strong>
              <br />
              Treasurer: treasurer@hoa.test
              <br />
              Homeowner: maria@hoa.test
              <br />
              Password: password
            </div>
          </form>
        </div>
      </>
    );
  }

  const currentPage = pageInfo[tab] || pageInfo.balances;

  function renderField(label, field, type = "text", required = false) {
    return (
      <div className="field" key={field}>
        <label>{label}</label>
        <input
          type={type}
          value={form[field] || ""}
          onChange={(e) => updateForm(field, e.target.value)}
          required={required}
          min={type === "number" ? "0" : undefined}
          step={type === "number" ? "0.01" : undefined}
        />
      </div>
    );
  }

  function renderForm() {
    if (!isTreasurer || tab === "balances" || tab === "delinquent") {
      return null;
    }

    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>
            {editingId ? "Update Record" : `Add New ${
              tab === "lots" ? "Lot" : tab === "dues" ? "Monthly Due" : "Payment"
            }`}
          </h2>
          {editingId && (
            <span className="badge badge-neutral">Editing record</span>
          )}
        </div>

        <form onSubmit={saveRecord}>
          <div className="form-grid">
            {tab === "lots" && (
              <>
                {renderField("Block Number", "block_no", "text", true)}
                {renderField("Lot Number", "lot_no", "text", true)}
                {renderField("Owner Name", "owner", "text", true)}
                {renderField("Homeowner User ID", "user_id")}
                <div className="field">
                  <label>Lot Status</label>
                  <select
                    value={form.status || "occupied"}
                    onChange={(e) => updateForm("status", e.target.value)}
                  >
                    <option value="occupied">Occupied</option>
                    <option value="vacant">Vacant</option>
                  </select>
                </div>
              </>
            )}

            {tab === "dues" && (
              <>
                {renderField("Due Month", "month", "month", true)}
                {renderField("Monthly Amount (₱)", "monthly_amount", "number", true)}
                {renderField("Description", "description", "text", true)}
              </>
            )}

            {tab === "payments" && (
              <>
                <div className="field">
                  <label>Homeowner Lot</label>
                  <select
                    value={form.lot_id || ""}
                    onChange={(e) => updateForm("lot_id", e.target.value)}
                    required
                  >
                    <option value="">Select Lot</option>
                    {lots.map((lot) => (
                      <option key={lot.id} value={lot.id}>
                        Block {lot.block_no} - Lot {lot.lot_no} ({lot.owner})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Monthly Due</label>
                  <select
                    value={form.due_id || ""}
                    onChange={(e) => {
                      const selected = dues.find(
                        (due) => String(due.id) === e.target.value
                      );

                      updateForm("due_id", e.target.value);

                      if (selected) {
                        updateForm("amount", selected.monthly_amount);
                      }
                    }}
                    required
                  >
                    <option value="">Select Due Month</option>
                    {dues.map((due) => (
                      <option key={due.id} value={due.id}>
                        {due.month} - {money(due.monthly_amount)}
                      </option>
                    ))}
                  </select>
                </div>

                {renderField("Amount (₱)", "amount", "number", true)}
                {renderField("Payment Date", "payment_date", "date", true)}

                <div className="field">
                  <label>Payment Method</label>
                  <select
                    value={form.method || "cash"}
                    onChange={(e) => updateForm("method", e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="gcash">GCash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="form-actions">
            <button className="primary-button" disabled={loading}>
              {loading
                ? "Saving..."
                : editingId
                ? "Update Record"
                : "Save Record"}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setForm({});
                setEditingId(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    );
  }

  function renderActions(item) {
    if (!isTreasurer) return null;

    return (
      <td>
        <div className="action-group">
          <button
            className="edit-button"
            onClick={() => startEdit(item)}
          >
            Edit
          </button>

          <button
            className="delete-button"
            onClick={() => deleteRecord(item.id)}
          >
            Delete
          </button>
        </div>
      </td>
    );
  }

  function renderTable() {
    let columns = [];
    let keyField = "id";

    if (tab === "balances" || tab === "delinquent") {
      keyField = "lot_id";
      columns = [
        ["Block", "block_no"],
        ["Lot", "lot_no"],
        ["Owner", "owner"],
        ["Total Dues", "total_dues", "money"],
        ["Total Paid", "total_paid", "money"],
        ["Balance", "balance", "money"],
        ["Unpaid Months", "months_unpaid"],
      ];

      if (tab === "balances") {
        columns.push(["Status", "is_delinquent", "status"]);
      }
    }

    if (tab === "lots") {
      columns = [
        ["Block", "block_no"],
        ["Lot", "lot_no"],
        ["Owner", "owner"],
        ["Status", "status", "badge"],
      ];
    }

    if (tab === "dues") {
      columns = [
        ["Month", "month"],
        ["Description", "description"],
        ["Monthly Amount", "monthly_amount", "money"],
      ];
    }

    if (tab === "payments") {
      columns = [
        ["Block", "block_no"],
        ["Lot", "lot_no"],
        ["Owner", "owner"],
        ["Month", "month"],
        ["Amount", "amount", "money"],
        ["Date Paid", "payment_date"],
        ["Method", "method"],
      ];
    }

    return (
      <section className="panel">
        <div className="panel-heading">
          <h2>Records</h2>
          <input
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search records..."
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
                {isTreasurer &&
                  ["lots", "dues", "payments"].includes(tab) && (
                    <th>Actions</th>
                  )}
              </tr>
            </thead>

            <tbody>
              {filteredRows.map((item) => (
                <tr key={item[keyField]}>
                  {columns.map(([label, field, format]) => (
                    <td key={field}>
                      {format === "money"
                        ? money(item[field])
                        : format === "status"
                        ? (
                          <span className={`badge ${
                            item[field] ? "badge-danger" : "badge-good"
                          }`}>
                            {item[field] ? "Delinquent" : "Updated"}
                          </span>
                        )
                        : format === "badge"
                        ? (
                          <span className={`badge ${
                            item[field] === "occupied"
                              ? "badge-good"
                              : "badge-neutral"
                          }`}>
                            {item[field]}
                          </span>
                        )
                        : item[field] ?? "—"}
                    </td>
                  ))}

                  {renderActions(item)}
                </tr>
              ))}

              {filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={
                      columns.length +
                      (isTreasurer && ["lots", "dues", "payments"].includes(tab)
                        ? 1
                        : 0)
                    }
                    className="empty"
                  >
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <>
      <style>{styles}</style>

      <div className="app-layout">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-icon">⌂</div>
            <div>
              <div className="brand-name">KapitbahayHOA</div>
              <div className="brand-caption">DUES MANAGEMENT SYSTEM</div>
            </div>
          </div>

          <div className="nav-label">MAIN MENU</div>

          <nav>
            {tabs.map((item) => (
              <button
                key={item.id}
                className={`nav-button ${tab === item.id ? "active" : ""}`}
                onClick={() => changeTab(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-user">{user.name}</div>
            <div className="sidebar-role">{user.role}</div>
            <button className="logout-button" onClick={logout}>
              ↪ &nbsp; Sign Out
            </button>
          </div>
        </aside>

        <div className="main-area">
          <header className="topbar">
            <div>
              <div className="topbar-title">Homeowners Association</div>
              <div className="topbar-caption">
                Management Portal / {currentPage.title}
              </div>
            </div>

            <div className="profile">
              <div className="avatar">
                {user.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div>
                <div className="profile-name">{user.name}</div>
                <div className="profile-role">{user.role}</div>
              </div>
            </div>
          </header>

          <main className="content">
            <div className="page-heading">
              <h1>{currentPage.title}</h1>
              <p>{currentPage.subtitle}</p>
            </div>

            {message && (
              <div className="alert-success">{message}</div>
            )}

            {error && (
              <div className="alert-error">{error}</div>
            )}

            {loading && (
              <div className="loading">Loading records...</div>
            )}

            {tab === "balances" && (
              <div className="summary-grid">
                <div className="summary-card">
                  <div className="summary-top">
                    <span className="summary-label">Total Lots</span>
                    <span className="summary-icon">⌂</span>
                  </div>
                  <strong className="summary-value">{rows.length}</strong>
                  <div className="summary-note">
                    Homeowner lot records
                  </div>
                </div>

                <div className="summary-card">
                  <div className="summary-top">
                    <span className="summary-label">Unpaid Months</span>
                    <span className="summary-icon">▣</span>
                  </div>
                  <strong className="summary-value">
                    {totalUnpaidMonths}
                  </strong>
                  <div className="summary-note">
                    Combined unpaid months
                  </div>
                </div>

                <div className="summary-card">
                  <div className="summary-top">
                    <span className="summary-label">Outstanding Balance</span>
                    <span className="summary-icon">₱</span>
                  </div>
                  <strong className="summary-value">
                    {money(totalBalance)}
                  </strong>
                  <div className="summary-note">
                    Total remaining dues
                  </div>
                </div>
              </div>
            )}

            {tab === "delinquent" && (
              <div className="summary-grid">
                <div className="summary-card">
                  <div className="summary-top">
                    <span className="summary-label">Delinquent Lots</span>
                    <span className="summary-icon">⚠</span>
                  </div>
                  <strong className="summary-value">
                    {rows.length}
                  </strong>
                  <div className="summary-note">
                    Accounts returned by delinquent report
                  </div>
                </div>
              </div>
            )}

            {renderForm()}
            {renderTable()}

            <footer className="footer">
              <strong>KapitbahayHOA</strong>
              <br />
              Homeowners Association Dues Management System
              <br />
              Developed by Kylle Froi Visitacion - BSIT-3C
            </footer>
          </main>
        </div>
      </div>
    </>
  );
}
