const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// GET all expenses
app.get('/api/expenses', (req, res) => {
    db.all('SELECT * FROM expenses ORDER BY date DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// POST new expense
app.post('/api/expenses', (req, res) => {
    const { title, amount, category, date } = req.body;
    if (!title || !amount || !category || !date) {
        return res.status(400).json({ error: "All fields are required" });
    }
    const query = `INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)`;
    db.run(query, [title, parseFloat(amount), category, date], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, amount, category, date });
    });
});

// DELETE expense
app.delete('/api/expenses/:id', (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM expenses WHERE id = ?', id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Expense deleted", deletedId: id });
    });
});

// GET summary statistics
app.get('/api/summary', (req, res) => {
    db.all('SELECT category, SUM(amount) as total FROM expenses GROUP BY category', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.get('SELECT SUM(amount) as totalExpense FROM expenses', [], (err, totalRow) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                totalExpense: totalRow.totalExpense || 0,
                categories: rows
            });
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});