require("dotenv").config();

const express = require("express");
const session = require("express-session");
const path = require("path");
const fs = require("fs");
const initSqlJs = require("sql.js");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "strict",
    secure: false,
    maxAge: 1000 * 60 * 60
  }
}));

app.use(express.static(path.join(__dirname, "public")));

const dataFolder = path.join(__dirname, "data");
const dbPath = path.join(dataFolder, "complaints.sqlite");

let db;
let adminPasswordHash;

function saveDatabase() {
  const databaseData = db.export();
  fs.writeFileSync(dbPath, Buffer.from(databaseData));
}

function isAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }

  return res.status(401).json({
    message: "Please login as administrator."
  });
}

async function startServer() {
  fs.mkdirSync(dataFolder, { recursive: true });

  const SQL = await initSqlJs();

  if (fs.existsSync(dbPath)) {
    const file = fs.readFileSync(dbPath);
    db = new SQL.Database(file);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      district TEXT NOT NULL,
      location TEXT NOT NULL,
      issue TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT DEFAULT 'Pending',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  saveDatabase();

  adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_PASSWORD || "ChangeThisPassword123!",
    12
  );

  // Submit a new complaint
  app.post("/api/complaints", (req, res) => {
    const {
      name, phone, district,
      location, issue, description
    } = req.body;

    if (
      !name || !phone || !district ||
      !location || !issue || !description
    ) {
      return res.status(400).json({
        message: "Please fill all required fields."
      });
    }

    if (!/^\+?[0-9\s-]{8,15}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid phone number."
      });
    }

    db.run(
      `INSERT INTO complaints
      (name, phone, district, location, issue, description)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        phone.trim(),
        district.trim(),
        location.trim(),
        issue.trim(),
        description.trim()
      ]
    );

    const result = db.exec("SELECT last_insert_rowid() AS id");
    const complaintId = result[0].values[0][0];

    saveDatabase();

    res.status(201).json({
      success: true,
      complaintId,
      message: "Complaint registered successfully."
    });
  });

  // Admin login
  app.post("/api/admin/login", async (req, res) => {
    const { username, password } = req.body;

    const validUsername =
      username === (process.env.ADMIN_USERNAME || "admin");

    const validPassword =
      typeof password === "string" &&
      await bcrypt.compare(password, adminPasswordHash);

    if (!validUsername || !validPassword) {
      return res.status(401).json({
        message: "Invalid username or password."
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: "Unable to create login session."
        });
      }

      req.session.isAdmin = true;

      res.json({
        success: true,
        message: "Login successful."
      });
    });
  });

  // Get all complaints (Admin only)
  app.get("/api/admin/complaints", isAdmin, (req, res) => {
    const result = db.exec(
      `SELECT id, name, phone, district, location,
       issue, description, status, created_at
       FROM complaints ORDER BY id DESC`
    );

    const complaints = result.length
      ? result[0].values.map((row) => {
          const columns = result[0].columns;
          return Object.fromEntries(
            columns.map((column, index) => [column, row[index]])
          );
        })
      : [];

    res.json({ success: true, complaints });
  });

  // Admin logout
  app.post("/api/admin/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({
        success: true,
        message: "Logged out successfully."
      });
    });
  });

  app.listen(PORT, () => {
    console.log(`CG Animal Support running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Server startup failed:", error);
});