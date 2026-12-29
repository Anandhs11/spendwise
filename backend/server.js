const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, "spendwise.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("SQLite connection error:", err.message);
  } else {
    console.log("Connected to SQLite database.");
  }
});

db.run(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL
  )
`);

// Health / root check (fixes "Cannot GET /")
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "spendwise-backend",
    endpoints: ["/api/expenses", "/api/expenses/:id", "/api/summary"],
  });
});

// GET all expenses
app.get("/api/expenses", (req, res) => {
  db.all("SELECT * FROM expenses ORDER BY date DESC, id DESC", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// POST new expense (accepts either `title` or `description`)
app.post("/api/expenses", (req, res) => {
  const rawTitle = req.body.title ?? req.body.description ?? "";
  const title = String(rawTitle).trim();
  const amount = Number(req.body.amount);
  const category = String(req.body.category || "Other").trim();
  const date = String(req.body.date || new Date().toISOString().slice(0, 10)).trim();

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      error: "Valid title/description and positive amount are required.",
    });
  }

  const query = `INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)`;
  db.run(query, [title, amount, category, date], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({
      id: this.lastID,
      title,
      amount,
      category,
      date,
    });
  });
});

// DELETE expense by id
app.delete("/api/expenses/:id", (req, res) => {
  db.run("DELETE FROM expenses WHERE id = ?", [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ deleted: this.changes });
  });
});

// GET summary totals
app.get("/api/summary", (req, res) => {
  db.all(
    "SELECT category, SUM(amount) AS total FROM expenses GROUP BY category ORDER BY total DESC",
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      db.get("SELECT SUM(amount) AS totalExpense FROM expenses", [], (err2, totalRow) => {
        if (err2) {
          return res.status(500).json({ error: err2.message });
        }
        res.json({
          totalExpense: Number(totalRow?.totalExpense) || 0,
          topCategory: rows[0]?.category || "None yet",
          byCategory: rows,
        });
      });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});