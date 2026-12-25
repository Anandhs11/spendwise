const API_URL = "https://spendwise-backend.onrender.com/api";

// DOM Elements
const expenseForm = document.getElementById("expense-form");
const expenseList = document.getElementById("expense-list");
const totalExpensesEl = document.getElementById("total-expenses");
const topCategoryEl = document.getElementById("top-category");

// Set default date to today
document.getElementById("date").valueAsDate = new Date();

// 1. Fetch and render all data
async function loadDashboard() {
    try {
        const [expensesRes, summaryRes] = await Promise.all([
            fetch(`${API_URL}/expenses`),
            fetch(`${API_URL}/summary`)
        ]);

        const expenses = await expensesRes.json();
        const summary = await summaryRes.json();

        renderExpenses(expenses);
        renderSummary(summary);
    } catch (error) {
        console.error("Error loading data:", error);
    }
}

// 2. Render Expenses Table
function renderExpenses(expenses) {
    expenseList.innerHTML = "";

    if (expenses.length === 0) {
        expenseList.innerHTML = `
            <tr>
                <td colspan="5" class="py-6 text-center text-gray-400">No expenses recorded yet.</td>
            </tr>
        `;
        return;
    }

    expenses.forEach(exp => {
        const row = document.createElement("tr");
        row.className = "hover:bg-gray-50 transition";
        row.innerHTML = `
            <td class="py-3.5 px-4 font-medium text-gray-900">${exp.title}</td>
            <td class="py-3.5 px-4">
                <span class="px-2.5 py-1 text-xs font-semibold rounded-full ${getCategoryBadgeClass(exp.category)}">
                    ${exp.category}
                </span>
            </td>
            <td class="py-3.5 px-4 text-gray-500">${exp.date}</td>
            <td class="py-3.5 px-4 text-right font-semibold text-gray-900">$${parseFloat(exp.amount).toFixed(2)}</td>
            <td class="py-3.5 px-4 text-center">
                <button onclick="deleteExpense(${exp.id})" class="text-red-500 hover:text-red-700 font-medium text-xs focus:outline-none">
                    Delete
                </button>
            </td>
        `;
        expenseList.appendChild(row);
    });
}

// Helper to style category badges
function getCategoryBadgeClass(category) {
    switch (category) {
        case 'Food': return 'bg-emerald-50 text-emerald-700';
        case 'Transport': return 'bg-blue-50 text-blue-700';
        case 'Utilities': return 'bg-indigo-50 text-indigo-700';
        case 'Entertainment': return 'bg-purple-50 text-purple-700';
        default: return 'bg-gray-50 text-gray-700';
    }
}

// 3. Render Summary Card Stats
function renderSummary(summary) {
    totalExpensesEl.textContent = `$${parseFloat(summary.totalExpense).toFixed(2)}`;

    if (summary.categories && summary.categories.length > 0) {
        // Find highest spending category
        const top = summary.categories.reduce((prev, current) => 
            (prev.total > current.total) ? prev : current
        );
        topCategoryEl.textContent = `${top.category} ($${parseFloat(top.total).toFixed(2)})`;
    } else {
        topCategoryEl.textContent = "None yet";
    }
}

// 4. Add Expense (Submit Form)
expenseForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = document.getElementById("title").value;
    const amount = document.getElementById("amount").value;
    const category = document.getElementById("category").value;
    const date = document.getElementById("date").value;

    try {
        const response = await fetch(`${API_URL}/expenses`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, amount, category, date })
        });

        if (response.ok) {
            expenseForm.reset();
            document.getElementById("date").valueAsDate = new Date();
            loadDashboard(); // Refresh UI
        } else {
            alert("Error adding expense");
        }
    } catch (error) {
        console.error("Error:", error);
    }
});

// 5. Delete Expense
async function deleteExpense(id) {
    if (!confirm("Are you sure you want to delete this expense?")) return;

    try {
        const response = await fetch(`${API_URL}/expenses/${id}`, {
            method: "DELETE"
        });

        if (response.ok) {
            loadDashboard(); // Refresh UI
        }
    } catch (error) {
        console.error("Error deleting:", error);
    }
}

// Initial Load
loadDashboard();