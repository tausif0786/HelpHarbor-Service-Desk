
import bcrypt from "bcryptjs";
import { pool } from "./db.js";

const requiredDemoPasswords = [
  "DEMO_ADMIN_PASSWORD",
  "DEMO_OPS_ADMIN_PASSWORD",
  "DEMO_AGENT_PASSWORD",
  "DEMO_HR_AGENT_PASSWORD",
  "DEMO_FACILITY_AGENT_PASSWORD",
  "DEMO_EMPLOYEE_PASSWORD",
  "DEMO_PRIYA_PASSWORD",
  "DEMO_RAHUL_PASSWORD",
  "DEMO_NEHA_PASSWORD",
  "DEMO_VIKRAM_PASSWORD",
];

const missingPasswords = requiredDemoPasswords.filter(
  (key) => !process.env[key] || process.env[key].length < 8,
);

if (missingPasswords.length) {
  console.error(
    "Missing or invalid demo password environment variables:",
    missingPasswords.join(", "),
  );
  process.exit(1);
}

const users = [
  {
    oldEmail: "admin@northstar.demo",
    name: "Desk Administrator",
    email: "admin@helpharbor.test",
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: "admin",
    department: null,
  },
  {
    oldEmail: "employee@northstar.demo",
    name: "Aarav Employee",
    email: "aarav@helpharbor.test",
    password: process.env.DEMO_EMPLOYEE_PASSWORD,
    role: "employee",
    department: "IT",
  },
  {
    oldEmail: "agent@northstar.demo",
    name: "Service Agent",
    email: "agent@helpharbor.test",
    password: process.env.DEMO_AGENT_PASSWORD,
    role: "agent",
    department: "IT",
  },
  {
    name: "Operations Admin",
    email: "ops.admin@helpharbor.test",
    password: process.env.DEMO_OPS_ADMIN_PASSWORD,
    role: "admin",
    department: null,
  },
  {
    name: "HR Support Agent",
    email: "hr.agent@helpharbor.test",
    password: process.env.DEMO_HR_AGENT_PASSWORD,
    role: "agent",
    department: "HR",
  },
  {
    name: "Facility Support Agent",
    email: "facility.agent@helpharbor.test",
    password: process.env.DEMO_FACILITY_AGENT_PASSWORD,
    role: "agent",
    department: "Facility",
  },
  {
    name: "Priya Sharma",
    email: "priya@helpharbor.test",
    password: process.env.DEMO_PRIYA_PASSWORD,
    role: "employee",
    department: "HR",
  },
  {
    name: "Rahul Verma",
    email: "rahul@helpharbor.test",
    password: process.env.DEMO_RAHUL_PASSWORD,
    role: "employee",
    department: "IT",
  },
  {
    name: "Neha Singh",
    email: "neha@helpharbor.test",
    password: process.env.DEMO_NEHA_PASSWORD,
    role: "employee",
    department: "Facility",
  },
  {
    name: "Vikram Kumar",
    email: "vikram@helpharbor.test",
    password: process.env.DEMO_VIKRAM_PASSWORD,
    role: "employee",
    department: "IT",
  },
];

try {
  for (const user of users) {
    const hash = await bcrypt.hash(user.password, 12);

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ? OR email = ? LIMIT 1",
      [user.oldEmail || user.email, user.email],
    );

    if (existing.length) {
      await pool.query(
        `UPDATE users
         SET name=?, email=?, password_hash=?, role=?, department=?, is_active=1
         WHERE id=?`,
        [
          user.name,
          user.email,
          hash,
          user.role,
          user.department,
          existing[0].id,
        ],
      );
    } else {
      await pool.query(
        `INSERT INTO users
         (name,email,password_hash,role,department)
         VALUES(?,?,?,?,?)`,
        [user.name, user.email, hash, user.role, user.department],
      );
    }
  }

  // Create sample requests only when the database has none.
  const [[count]] = await pool.query(
    "SELECT COUNT(*) AS n FROM service_requests",
  );

  if (!count.n) {
    const [[emp]] = await pool.query(
      "SELECT id FROM users WHERE email=?",
      ["aarav@helpharbor.test"],
    );

    const [[agent]] = await pool.query(
      "SELECT id FROM users WHERE email=?",
      ["agent@helpharbor.test"],
    );

    const samples = [
      [
        "IT",
        "Hardware",
        "Laptop battery draining quickly",
        "Battery drops from 100% to 20% within one hour. Please inspect the device.",
        "High",
        "In Progress",
        8,
      ],
      [
        "HR",
        "Leave & Attendance",
        "Correct attendance for 18 November",
        "My attendance shows absent although leave was approved.",
        "Medium",
        "Open",
        24,
      ],
      [
        "Facility",
        "Maintenance",
        "Meeting room projector not working",
        "Projector in meeting room 2 does not power on.",
        "Critical",
        "Assigned",
        4,
      ],
      [
        "IT",
        "Access",
        "Request access to project repository",
        "Need read access to the internal project repository.",
        "Low",
        "Resolved",
        72,
      ],
    ];

    for (const [d, cat, title, desc, priority, status, hours] of samples) {
      const code =
        "SR-" +
        Date.now().toString().slice(-8) +
        "-" +
        Math.floor(Math.random() * 90 + 10);

      const [r] = await pool.query(
        `INSERT INTO service_requests
         (request_code,employee_id,assigned_to,department,category,
          title,description,priority,status,sla_due_at,resolved_at)
         VALUES(?,?,?,?,?,?,?,?,?,
         DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? HOUR),
         IF(?='Resolved',UTC_TIMESTAMP(),NULL))`,
        [
          code,
          emp.id,
          status === "Open" ? null : agent.id,
          d,
          cat,
          title,
          desc,
          priority,
          status,
          hours,
          status,
        ],
      );

      await pool.query(
        `INSERT INTO activity_logs
         (user_id,request_id,action,details)
         VALUES(?,?,?,?)`,
        [emp.id, r.insertId, "REQUEST_CREATED", `Created ${code}`],
      );
    }
  }

  console.log("HelpHarbor seed completed. 10 demo users are ready.");
} catch (error) {
  console.error("Seed failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
