import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { z } from "zod";
import { pool } from "./db.js";
import { departments, priorities, statuses, slaHours } from "./config.js";
dotenv.config();
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));
const asyncRoute = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const auth = asyncRoute(async (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) return res.status(401).json({ message: "Sign in required" });
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    const [u] = await pool.query(
      "SELECT id,name,email,role,department FROM users WHERE id=? AND is_active=1",
      [data.id],
    );
    if (!u.length)
      return res.status(401).json({ message: "Account unavailable" });
    req.user = u[0];
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Session expired. Please sign in again." });
  }
});
const allow =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res
          .status(403)
          .json({ message: "You do not have permission for this action" });
const log = async (userId, requestId, action, details) =>
  pool.query(
    "INSERT INTO activity_logs(user_id,request_id,action,details) VALUES(?,?,?,?)",
    [userId || null, requestId || null, action, details],
  );
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", service: "Employee Service Request System" }),
);
app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({
        message: "Enter a valid email and password (minimum 8 characters).",
      });
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE email=? AND is_active=1",
      [parsed.data.email],
    );
    if (
      !rows.length ||
      !(await bcrypt.compare(parsed.data.password, rows[0].password_hash))
    )
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    const u = rows[0],
      token = jwt.sign({ id: u.id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      });
    res.json({
      token,
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
      },
    });
  }),
);
app.get("/api/auth/me", auth, (req, res) => res.json({ user: req.user }));

app.get(
  "/api/users",
  auth,
  allow("admin", "agent"),
  asyncRoute(async (req, res) => {
    let query = `
      SELECT id, name, email, role, department
      FROM users
      WHERE is_active = 1
    `;

    if (req.user.role === "agent") {
      query += " AND role IN ('agent', 'admin')";
    }

    query += " ORDER BY name";

    const [rows] = await pool.query(query);
    res.json({ users: rows });
  }),
);

app.get(
  "/api/dashboard",
  auth,
  asyncRoute(async (req, res) => {
    const own = req.user.role === "employee";
    const where = own ? "WHERE employee_id=?" : "";
    const args = own ? [req.user.id] : [];
    const [[totals]] = await pool.query(
      `SELECT COUNT(*) total, SUM(status IN ('Open','Assigned','In Progress','Waiting')) active, SUM(status='Resolved' OR status='Closed') resolved, SUM(sla_due_at<UTC_TIMESTAMP() AND status NOT IN ('Resolved','Closed')) overdue FROM service_requests ${where}`,
      args,
    );
    const [byStatus] = await pool.query(
      `SELECT status,COUNT(*) count FROM service_requests ${where} GROUP BY status`,
      args,
    );
    const [byDepartment] = await pool.query(
      `SELECT department,COUNT(*) count FROM service_requests ${where} GROUP BY department`,
      args,
    );
    const [[avg]] = await pool.query(
      `SELECT ROUND(AVG(TIMESTAMPDIFF(HOUR,created_at,resolved_at)),1) avg_resolution_hours FROM service_requests ${own ? "WHERE employee_id=? AND resolved_at IS NOT NULL" : "WHERE resolved_at IS NOT NULL"}`,
      args,
    );
    res.json({
      totals,
      byStatus,
      byDepartment,
      avgResolutionHours: avg.avg_resolution_hours || 0,
    });
  }),
);
const requestSchema = z.object({
  department: z.enum(departments),
  category: z.string().min(2).max(100),
  title: z.string().min(5).max(180),
  description: z.string().min(10).max(3000),
  priority: z.enum(priorities),
});
app.get(
  "/api/requests",
  auth,
  asyncRoute(async (req, res) => {
    const filters = [],
      args = [];
    if (req.user.role === "employee") {
      filters.push("r.employee_id=?");
      args.push(req.user.id);
    }
    if (req.query.status && statuses.includes(req.query.status)) {
      filters.push("r.status=?");
      args.push(req.query.status);
    }
    if (req.query.department && departments.includes(req.query.department)) {
      filters.push("r.department=?");
      args.push(req.query.department);
    }
    const q = filters.length ? "WHERE " + filters.join(" AND ") : "";
    const [rows] = await pool.query(
      `SELECT r.*,e.name employee_name,a.name assignee_name FROM service_requests r JOIN users e ON e.id=r.employee_id LEFT JOIN users a ON a.id=r.assigned_to ${q} ORDER BY r.created_at DESC`,
      args,
    );
    res.json({ requests: rows });
  }),
);
app.post(
  "/api/requests",
  auth,
  allow("employee", "admin"),
  asyncRoute(async (req, res) => {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: parsed.error.issues[0].message });
    const d = parsed.data,
      code = `SR-${Date.now().toString().slice(-10)}`,
      due = new Date(Date.now() + slaHours[d.priority] * 3600000);
    const [r] = await pool.query(
      `INSERT INTO service_requests(request_code,employee_id,department,category,title,description,priority,sla_due_at) VALUES(?,?,?,?,?,?,?,?)`,
      [
        code,
        req.user.id,
        d.department,
        d.category,
        d.title,
        d.description,
        d.priority,
        due,
      ],
    );
    await log(req.user.id, r.insertId, "REQUEST_CREATED", `Created ${code}`);
    res.status(201).json({
      id: r.insertId,
      requestCode: code,
      message: "Request submitted successfully.",
    });
  }),
);
app.get(
  "/api/requests/:id",
  auth,
  asyncRoute(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT r.*,e.name employee_name,e.email employee_email,a.name assignee_name FROM service_requests r JOIN users e ON e.id=r.employee_id LEFT JOIN users a ON a.id=r.assigned_to WHERE r.id=?`,
      [req.params.id],
    );
    if (!rows.length)
      return res.status(404).json({ message: "Request not found" });
    const r = rows[0];
    if (req.user.role === "employee" && r.employee_id !== req.user.id)
      return res
        .status(403)
        .json({ message: "You can only view your own requests." });
    const [comments] = await pool.query(
      "SELECT c.*,u.name user_name,u.role FROM request_comments c JOIN users u ON u.id=c.user_id WHERE request_id=? ORDER BY c.created_at",
      [r.id],
    );
    const [activity] = await pool.query(
      "SELECT l.*,u.name user_name FROM activity_logs l LEFT JOIN users u ON u.id=l.user_id WHERE request_id=? ORDER BY l.created_at DESC",
      [r.id],
    );
    res.json({ request: r, comments, activity });
  }),
);
app.patch(
  "/api/requests/:id",
  auth,
  allow("admin", "agent"),
  asyncRoute(async (req, res) => {
    const schema = z
      .object({
        status: z.enum(statuses).optional(),
        priority: z.enum(priorities).optional(),
        assignedTo: z.number().int().positive().nullable().optional(),
      })
      .refine((x) => Object.keys(x).length > 0);
    const p = schema.safeParse(req.body);
    if (!p.success)
      return res
        .status(400)
        .json({ message: "Provide a valid status, priority or assignee." });
    const [found] = await pool.query(
      "SELECT * FROM service_requests WHERE id=?",
      [req.params.id],
    );
    if (!found.length)
      return res.status(404).json({ message: "Request not found" });
    const r = found[0],
      d = p.data;
    if (d.assignedTo !== undefined && d.assignedTo !== null) {
      const [u] = await pool.query(
        "SELECT id FROM users WHERE id=? AND role IN ('agent','admin') AND is_active=1",
        [d.assignedTo],
      );
      if (!u.length)
        return res.status(400).json({
          message: "Assignee must be an active service agent or admin.",
        });
    }
    if (d.status === "Closed" && r.status !== "Resolved")
      return res
        .status(400)
        .json({ message: "Resolve a request before closing it." });
    const sets = [],
      vals = [];
    for (const [key, col] of [
      ["status", "status"],
      ["priority", "priority"],
      ["assignedTo", "assigned_to"],
    ])
      if (d[key] !== undefined) {
        sets.push(`${col}=?`);
        vals.push(d[key]);
      }
    if (d.status === "Resolved") sets.push("resolved_at=UTC_TIMESTAMP()");
    if (d.status && d.status !== "Resolved" && r.status === "Resolved")
      sets.push("resolved_at=NULL");
    vals.push(req.params.id);
    await pool.query(
      `UPDATE service_requests SET ${sets.join(",")} WHERE id=?`,
      vals,
    );
    await log(
      req.user.id,
      r.id,
      "REQUEST_UPDATED",
      Object.entries(d)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", "),
    );
    res.json({ message: "Request updated successfully." });
  }),
);
app.post(
  "/api/requests/:id/comments",
  auth,
  asyncRoute(async (req, res) => {
    const p = z
      .object({ comment: z.string().min(2).max(1500) })
      .safeParse(req.body);
    if (!p.success)
      return res
        .status(400)
        .json({ message: "Comment must contain 2–1500 characters." });
    const [r] = await pool.query(
      "SELECT id,employee_id FROM service_requests WHERE id=?",
      [req.params.id],
    );
    if (!r.length)
      return res.status(404).json({ message: "Request not found" });
    if (req.user.role === "employee" && r[0].employee_id !== req.user.id)
      return res
        .status(403)
        .json({ message: "You can only comment on your own requests." });
    await pool.query(
      "INSERT INTO request_comments(request_id,user_id,comment) VALUES(?,?,?)",
      [r[0].id, req.user.id, p.data.comment],
    );
    await log(req.user.id, r[0].id, "COMMENT_ADDED", "Added a request comment");
    res.status(201).json({ message: "Comment added." });
  }),
);
app.get(
  "/api/activity",
  auth,
  allow("admin"),
  asyncRoute(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT l.*,u.name user_name,r.request_code FROM activity_logs l LEFT JOIN users u ON u.id=l.user_id LEFT JOIN service_requests r ON r.id=l.request_id ORDER BY l.created_at DESC LIMIT 200",
    );
    res.json({ activity: rows });
  }),
);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});
const port = process.env.PORT || 5000;
app.listen(port, () =>
  console.log(`Employee Service API running at http://localhost:${port}`),
);
