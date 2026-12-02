import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Inbox,
  Plus,
  Users,
  Activity,
  Search,
  Bell,
  ChevronDown,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Monitor,
  Building2,
  UserRound,
  LogOut,
  X,
  ArrowUpRight,
  Filter,
  MessageSquare,
  Send,
  PanelLeftClose,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const formatDateTime = (value) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(new Date(value));
};

const colors = [
  "#4568e8",
  "#14a38b",
  "#f2a94a",
  "#e16b78",
  "#8b75d7",
  "#7793aa",
];

function getRouteFromHash() {
  const parts = window.location.hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);

  const validViews = ["overview", "requests", "team", "activity"];

  // Request details opened from a particular page
  if (
    parts.length === 3 &&
    validViews.includes(parts[0]) &&
    parts[1] === "request" &&
    parts[2]
  ) {
    return {
      view: parts[0],
      requestId: parts[2],
    };
  }

  return {
    view: validViews.includes(parts[0]) ? parts[0] : "overview",
    requestId: null,
  };
}

function App() {
  const [token, setToken] = useState(localStorage.getItem("desk_token") || ""),
    [user, setUser] = useState(null),
    [view, setViewState] = useState(() => getRouteFromHash().view),
    [requests, setRequests] = useState([]),
    [stats, setStats] = useState(null),
    [users, setUsers] = useState([]),
    [activity, setActivity] = useState([]),
    [selected, setSelected] = useState(() => getRouteFromHash().requestId),
    [detail, setDetail] = useState(null),
    [modal, setModal] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All"),
    [login, setLogin] = useState({
      email: "",
      password: "",
    }),
    [form, setForm] = useState({
      department: "IT",
      category: "Hardware",
      title: "",
      description: "",
      priority: "Medium",
    }),
    [comment, setComment] = useState("");
  function navigate(nextView) {
    const target = `#/${nextView}`;

    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setViewState(nextView);
      setSelected(null);
      setDetail(null);
    }
  }

  function closeRequest() {
    const target = `#/${view}`;

    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setSelected(null);
      setDetail(null);
    }
  }

  const call = async (path, opts = {}) => {
    const r = await fetch(API + path, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.message || "Request failed");
    return d;
  };
  const flash = (m) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 2600);
  };
  async function load() {
    if (!token) return;

    setBusy(true);
    setError("");

    try {
      const me = await call("/auth/me");
      setUser(me.user);

      const [r, s] = await Promise.all([call("/requests"), call("/dashboard")]);

      setRequests(r.requests || []);
      setStats(s);

      // Only Admin can access the users directory and global activity API.

      if (["admin", "agent"].includes(me.user.role)) {
        const u = await call("/users");
        setUsers(u.users || []);

        if (me.user.role === "admin") {
          const a = await call("/activity");
          setActivity(a.activity || []);
        } else {
          setActivity([]);
        }
      } else {
        setUsers([]);
        setActivity([]);
      }
    } catch (e) {
      setError(e.message || "Unable to load dashboard");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (token) load();
  }, [token]);

  // Keep the visible page and selected request in sync with the URL.
  useEffect(() => {
    function syncRoute() {
      const route = getRouteFromHash();
      setViewState(route.view);
      setSelected(route.requestId);
      setDetail(null);
    }

    if (!window.location.hash) {
      window.location.hash = "#/overview";
    } else {
      syncRoute();
    }

    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);

  // Restore a request drawer when its URL is opened or refreshed.
  useEffect(() => {
    if (!token || !selected) {
      setDetail(null);
      return;
    }

    let cancelled = false;

    async function loadSelectedRequest() {
      try {
        const d = await call(`/requests/${selected}`);
        if (!cancelled) setDetail(d);
      } catch (e) {
        if (!cancelled) {
          setDetail(null);
          setError(e.message || "Unable to load request details");
        }
      }
    }

    loadSelectedRequest();

    return () => {
      cancelled = true;
    };
  }, [token, selected]);
  async function signIn(e) {
    e.preventDefault();
    setError("");
    try {
      const d = await call("/auth/login", {
        method: "POST",
        body: JSON.stringify(login),
      });
      localStorage.setItem("desk_token", d.token);
      setToken(d.token);
      setUser(d.user);
    } catch (e) {
      setError(e.message);
    }
  }
  function signOut() {
    localStorage.removeItem("desk_token");
    setToken("");
    setUser(null);
    setRequests([]);
    setStats(null);
    setUsers([]);
    setActivity([]);
    setSelected(null);
    setDetail(null);
    setViewState("overview");
    window.location.hash = "#/overview";
  }

  async function openRequest(id) {
    const target = `#/${view}/request/${id}`;

    // Changing the hash triggers the route listener, which loads the detail.
    if (window.location.hash !== target) {
      window.location.hash = target;
      return;
    }

    // If the same request is already open, refresh its latest data.
    try {
      const d = await call(`/requests/${id}`);
      setDetail(d);
      setSelected(String(id));
    } catch (e) {
      setError(e.message);
    }
  }
  async function createRequest(e) {
    e.preventDefault();
    try {
      await call("/requests", { method: "POST", body: JSON.stringify(form) });
      setModal(false);
      setForm({
        department: "IT",
        category: "Hardware",
        title: "",
        description: "",
        priority: "Medium",
      });
      flash("Request submitted");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function update(id, patch) {
    try {
      await call(`/requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      flash("Request updated");
      await load();
      await openRequest(id);
    } catch (e) {
      setError(e.message);
    }
  }
  async function addComment(e) {
    e.preventDefault();
    try {
      await call(`/requests/${selected}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment }),
      });
      setComment("");
      await openRequest(selected);
      flash("Comment added");
    } catch (e) {
      setError(e.message);
    }
  }
  const filtered = useMemo(
    () =>
      requests.filter(
        (r) =>
          (filter === "All" || r.status === filter) &&
          `${r.request_code} ${r.title} ${r.employee_name || ""} ${r.department}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [requests, filter, search],
  );
  const isStaff = user && user.role !== "employee";
  if (!token || !user)
    return (
      <div className="login">
        <div className="login-left">
          <div className="brand">
            <div className="brand-icon">S</div>
            <span>
              service<span className="muted">desk</span>
            </span>
          </div>
          <div className="login-copy">
            <p className="eyebrow">EMPLOYEE EXPERIENCE PLATFORM</p>
            <h1>
              Workplace support,
              <br />
              <em>without the waiting.</em>
            </h1>
            <p>
              One place to raise requests, follow progress and keep every
              service interaction visible.
            </p>
            <div className="login-points">
              <span>
                <CheckCircle2 /> Clear ownership
              </span>
              <span>
                <Clock3 /> SLA visibility
              </span>
              <span>
                <Activity /> Traceable updates
              </span>
            </div>
          </div>
          <small className="login-foot">
            SERVICE DESK · INTERNAL WORKSPACE
          </small>
        </div>
        <div className="login-right">
          <form className="login-card" onSubmit={signIn}>
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to your workspace</h2>
            <p className="sub">Use your employee or service team account.</p>
            <label>
              Email address
              <input
                type="email"
                placeholder="Enter your email address"
                autoComplete="off"
                value={login.email}
                onChange={(e) => setLogin({ ...login, email: e.target.value })}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                placeholder="Enter your password"
                autoComplete="new-password"
                value={login.password}
                onChange={(e) =>
                  setLogin({ ...login, password: e.target.value })
                }
                required
              />
            </label>

            {error && (
              <div
                role="alert"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "14px 16px",
                  margin: "4px 0 18px",
                  background: "#fff1f2",
                  border: "1px solid #fecdd3",
                  borderRadius: "12px",
                  color: "#be123c",
                  fontSize: "14px",
                  lineHeight: "1.5",
                }}
              >
                <AlertTriangle size={20} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{error}</span>
                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "#be123c",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  ×
                </button>
              </div>
            )}

            <button className="primary wide">
              Continue <ArrowUpRight size={17} />
            </button>
            <p className="demo-note">
              Sign in with your registered account credentials.
            </p>
          </form>
        </div>
      </div>
    );
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <span>
            service<span className="muted">desk</span>
          </span>
        </div>
        <div className="org">NORTHSTAR · PEOPLE OPERATIONS</div>
        <div className="nav-label">WORKSPACE</div>
        <button
          className={view === "overview" ? "nav active" : "nav"}
          onClick={() => navigate("overview")}
        >
          <LayoutDashboard />
          Overview
        </button>
        <button
          className={view === "requests" ? "nav active" : "nav"}
          onClick={() => navigate("requests")}
        >
          <Inbox /> {isStaff ? "Request queue" : "My requests"}
          <span className="nav-count">{stats?.totals?.active || 0}</span>
        </button>
        {user.role === "admin" && (
          <>
            <button
              className={view === "team" ? "nav active" : "nav"}
              onClick={() => navigate("team")}
            >
              <Users />
              Service team
            </button>
            <button
              className={view === "activity" ? "nav active" : "nav"}
              onClick={() => navigate("activity")}
            >
              <Activity />
              Activity trail
            </button>
          </>
        )}
        <div className="side-bottom">
          <div className="helpbox">
            <div className="help-icon">?</div>
            <b>Need help?</b>
            <p>Raise a service request and the right team will follow up.</p>

            {user.role !== "agent" && (
              <button onClick={() => setModal(true)}>
                Create request <ArrowUpRight size={14} />
              </button>
            )}
          </div>
          <div className="profile">
            <div className="avatar">{user.name[0]}</div>
            <div>
              <b>{user.name}</b>
              <small>
                {user.role} {user.department ? `· ${user.department}` : ""}
              </small>
            </div>
            <button onClick={signOut} title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="top">
          <div>
            <p className="eyebrow">EMPLOYEE SERVICE PORTAL</p>
            <h1>
              {view === "overview"
                ? "Overview"
                : view === "requests"
                  ? isStaff
                    ? "Request queue"
                    : "My requests"
                  : view === "team"
                    ? "Service team"
                    : "Activity trail"}
            </h1>
          </div>
          <div className="top-right">
            <span className="online">
              <i />
              All systems operational
            </span>
            <button className="iconbtn" onClick={load}>
              <Activity size={18} />
            </button>
            <div className="avatar">{user.name[0]}</div>
          </div>
        </header>
        {error && (
          <div className="alert">
            <AlertTriangle size={17} />
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}
        {notice && <div className="notice">{notice}</div>}
        {view === "overview" && (
          <>
            <section className="hero">
              <div>
                <span className="hero-tag">YOUR WORKPLACE, CONNECTED</span>
                <h2>
                  {isStaff
                    ? "Service operations at a glance."
                    : "How can we help today?"}
                </h2>
                <p>
                  {isStaff
                    ? "Monitor incoming requests, ownership and service-level performance."
                    : "Raise a request with IT, HR or Facility and stay updated at every step."}
                </p>

                {user.role !== "agent" && (
                  <button onClick={() => setModal(true)}>
                    {isStaff ? "Create a request" : "Raise a request"}{" "}
                    <ArrowUpRight size={16} />
                  </button>
                )}
              </div>
              <div className="hero-art">
                <div className="orb orb1" />
                <div className="orb orb2" />
                <div className="hero-stat">
                  <span>Open requests</span>
                  <b>{stats?.totals?.active || 0}</b>
                  <small>Currently being handled</small>
                </div>
              </div>
            </section>
            <section className="kpis">
              {[
                {
                  label: "Total requests",
                  value: stats?.totals?.total || 0,
                  icon: Inbox,
                  tone: "blue",
                },
                {
                  label: "Active queue",
                  value: stats?.totals?.active || 0,
                  icon: Clock3,
                  tone: "amber",
                },
                {
                  label: "Resolved",
                  value: stats?.totals?.resolved || 0,
                  icon: CheckCircle2,
                  tone: "green",
                },
                {
                  label: "SLA overdue",
                  value: stats?.totals?.overdue || 0,
                  icon: AlertTriangle,
                  tone: "red",
                },
              ].map((k) => (
                <div className="kpi">
                  <div className={`kpi-icon ${k.tone}`}>
                    <k.icon size={19} />
                  </div>
                  <span>{k.label}</span>
                  <b>{k.value}</b>
                  <small>Live workspace data</small>
                </div>
              ))}
            </section>
            <section className="grid2">
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Request status</h3>
                    <p>Current distribution by workflow stage</p>
                  </div>
                  <button onClick={() => navigate("requests")}>
                    View queue <ArrowUpRight size={14} />
                  </button>
                </div>
                <div className="chart-row">
                  <div className="donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats?.byStatus || []}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={48}
                          outerRadius={68}
                          paddingAngle={3}
                        >
                          {(stats?.byStatus || []).map((x, i) => (
                            <Cell fill={colors[i % colors.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="legend">
                    {(stats?.byStatus || []).map((x, i) => (
                      <div>
                        <i style={{ background: colors[i % colors.length] }} />
                        <span>{x.status}</span>
                        <b>{x.count}</b>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Requests by department</h3>
                    <p>Where support is needed</p>
                  </div>
                </div>
                <div className="dept-list">
                  {["IT", "HR", "Facility"].map((d, i) => {
                    const n = Number(
                        stats?.byDepartment?.find((x) => x.department === d)
                          ?.count || 0,
                      ),
                      max = Math.max(
                        1,
                        ...(stats?.byDepartment || []).map((x) =>
                          Number(x.count),
                        ),
                      );
                    return (
                      <div className="dept">
                        <div>
                          <span>
                            {d === "IT" ? (
                              <Monitor />
                            ) : d === "HR" ? (
                              <UserRound />
                            ) : (
                              <Building2 />
                            )}
                            {d}
                          </span>
                          <b>{n}</b>
                        </div>
                        <div className="bar">
                          <i
                            style={{
                              width: `${(n / max) * 100}%`,
                              background: colors[i],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="avg">
                  <span>Average resolution time</span>
                  <b>
                    {stats?.avgResolutionHours || 0} <small>hours</small>
                  </b>
                </div>
              </div>
            </section>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Latest requests</h3>
                  <p>Recent activity across the service desk</p>
                </div>
                <button onClick={() => navigate("requests")}>
                  See all <ArrowUpRight size={14} />
                </button>
              </div>
              <RequestTable rows={requests.slice(0, 5)} onOpen={openRequest} />
            </section>
          </>
        )}
        {view === "requests" && (
          <section className="panel queue">
            <div className="panel-head">
              <div>
                <h3>
                  {isStaff ? "All service requests" : "Your service requests"}
                </h3>
                <p>Review request details, ownership and SLA due times</p>
              </div>

              {user.role !== "agent" && (
                <button
                  className="primary small"
                  onClick={() => setModal(true)}
                >
                  <Plus size={16} /> New request
                </button>
              )}
            </div>
            <div className="toolbar">
              <div className="search">
                <Search size={17} />
                <input
                  placeholder="Search requests, employee or department"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option>All</option>
                {[
                  "Open",
                  "Assigned",
                  "In Progress",
                  "Waiting",
                  "Resolved",
                  "Closed",
                ].map((x) => (
                  <option>{x}</option>
                ))}
              </select>
            </div>
            <RequestTable rows={filtered} onOpen={openRequest} />
          </section>
        )}
        {view === "team" && (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Service team directory</h3>
                <p>Active users who can own and resolve requests</p>
              </div>
            </div>
            <div className="team-grid">
              {users.map((u) => (
                <div className="team-card">
                  <div className="avatar">{u.name[0]}</div>
                  <div>
                    <b>{u.name}</b>
                    <small>
                      {u.role} · {u.department || "Operations"}
                    </small>
                    <small>{u.email}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {view === "activity" && (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Activity trail</h3>
                <p>Traceable actions across service requests</p>
              </div>
            </div>
            <div className="timeline">
              {activity.map((a) => (
                <div className="event">
                  <i />
                  <div>
                    <b>{a.action.replaceAll("_", " ")}</b>
                    <p>{a.details}</p>
                    <small>
                      {a.user_name || "System"} ·{" "}
                      {a.request_code || "Workspace"} ·{" "}
                      {formatDateTime(a.created_at)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        <footer>
          EMPLOYEE SERVICE DESK <span>· Internal support workspace</span>
        </footer>
      </main>
      {modal && (
        <div className="overlay" onClick={() => setModal(false)}>
          <form
            className="modal"
            onSubmit={createRequest}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <p className="eyebrow">NEW SERVICE REQUEST</p>
                <h2>Tell us what you need</h2>
                <p>Choose the team best suited to help.</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setModal(false)}
              >
                <X />
              </button>
            </div>
            <label>
              Department
              <select
                value={form.department}
                onChange={(e) =>
                  setForm({
                    ...form,
                    department: e.target.value,
                    category:
                      e.target.value === "IT"
                        ? "Hardware"
                        : e.target.value === "HR"
                          ? "Leave & Attendance"
                          : "Maintenance",
                  })
                }
              >
                <option>IT</option>
                <option>HR</option>
                <option>Facility</option>
              </select>
            </label>
            <label>
              Request category
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
              />
            </label>
            <label>
              Short title
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                minLength="5"
                maxLength="180"
                placeholder="e.g. Laptop is not connecting to Wi-Fi"
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                minLength="10"
                maxLength="3000"
                rows="4"
                placeholder="Describe the issue and what you need..."
                required
              />
            </label>
            <label>
              Priority
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {["Low", "Medium", "High", "Critical"].map((x) => (
                  <option>{x}</option>
                ))}
              </select>
            </label>
            <div className="sla-note">
              <Clock3 size={16} /> Target response window is based on selected
              priority.
            </div>
            <button className="primary wide">
              Submit request <ArrowUpRight size={16} />
            </button>
          </form>
        </div>
      )}
      {selected && detail && (
        <div className="overlay" onClick={closeRequest}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <p className="eyebrow">{detail.request.request_code}</p>
                <h2>{detail.request.title}</h2>
                <p>
                  {detail.request.department} · {detail.request.category}
                </p>
              </div>
              <button className="iconbtn" onClick={closeRequest}>
                <X />
              </button>
            </div>
            <div className="drawer-body">
              <div className="detail-tags">
                <span
                  className={`status ${detail.request.status.replaceAll(" ", "-").toLowerCase()}`}
                >
                  {detail.request.status}
                </span>
                <span
                  className={`priority ${detail.request.priority.toLowerCase()}`}
                >
                  {detail.request.priority} priority
                </span>
              </div>
              <p className="description">{detail.request.description}</p>
              <div className="detail-grid">
                <div>
                  <small>Raised by</small>
                  <b>{detail.request.employee_name}</b>
                </div>
                <div>
                  <small>Assigned to</small>
                  <b>{detail.request.assignee_name || "Unassigned"}</b>
                </div>
                <div>
                  <small>Created</small>
                  <b>{formatDateTime(detail.request.created_at)}</b>
                </div>
                <div>
                  <small>SLA due</small>
                  <b
                    className={
                      new Date(detail.request.sla_due_at) < new Date() &&
                      !["Resolved", "Closed"].includes(detail.request.status)
                        ? "overdue"
                        : ""
                    }
                  >
                    {formatDateTime(detail.request.sla_due_at)}
                  </b>
                </div>
              </div>
              {isStaff && (
                <div className="staff-controls">
                  <label>
                    Update status
                    <select
                      value={detail.request.status}
                      onChange={(e) =>
                        update(selected, { status: e.target.value })
                      }
                    >
                      {[
                        "Open",
                        "Assigned",
                        "In Progress",
                        "Waiting",
                        "Resolved",
                        "Closed",
                      ].map((s) => (
                        <option>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={detail.request.priority}
                      onChange={(e) =>
                        update(selected, { priority: e.target.value })
                      }
                    >
                      {["Low", "Medium", "High", "Critical"].map((s) => (
                        <option>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Assign to
                    <select
                      value={detail.request.assigned_to || ""}
                      onChange={(e) =>
                        update(selected, {
                          assignedTo: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      {users
                        .filter((u) => ["agent", "admin"].includes(u.role))
                        .map((u) => (
                          <option value={u.id}>{u.name}</option>
                        ))}
                    </select>
                  </label>
                </div>
              )}
              <h3>Conversation</h3>
              <div className="comments">
                {detail.comments.map((c) => (
                  <div className="comment">
                    <b>
                      {c.user_name} <small>{c.role}</small>
                    </b>
                    <p>{c.comment}</p>
                    <time>{new Date(c.created_at).toLocaleString()}</time>
                  </div>
                ))}
              </div>
              <form className="comment-form" onSubmit={addComment}>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add an update or comment..."
                  minLength="2"
                  required
                />
                <button className="primary">
                  <Send size={15} /> Send
                </button>
              </form>
              <h3>Activity history</h3>
              <div className="timeline">
                {detail.activity.map((a) => (
                  <div className="event">
                    <i />
                    <div>
                      <b>{a.action.replaceAll("_", " ")}</b>
                      <p>{a.details}</p>
                      <small>
                        {a.user_name || "System"} ·{" "}
                        {formatDateTime(a.created_at)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
function RequestTable({ rows, onOpen }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>REQUEST</th>
            <th>DEPARTMENT</th>
            <th>REQUESTER</th>
            <th>PRIORITY</th>
            <th>STATUS</th>
            <th>SLA DUE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr onClick={() => onOpen(r.id)}>
              <td>
                <b>{r.title}</b>
                <small>{r.request_code}</small>
              </td>
              <td>{r.department}</td>
              <td>{r.employee_name || "You"}</td>
              <td>
                <span className={`priority ${r.priority.toLowerCase()}`}>
                  {r.priority}
                </span>
              </td>
              <td>
                <span
                  className={`status ${r.status.replaceAll(" ", "-").toLowerCase()}`}
                >
                  {r.status}
                </span>
              </td>
              <td>
                <span
                  className={
                    new Date(r.sla_due_at) < new Date() &&
                    !["Resolved", "Closed"].includes(r.status)
                      ? "overdue"
                      : ""
                  }
                >
                  {new Date(r.sla_due_at).toLocaleString()}
                </span>
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan="6" className="empty">
                No requests found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export default App;
