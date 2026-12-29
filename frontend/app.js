const IS_LOCAL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const API_URL = IS_LOCAL
  ? "http://localhost:5000/api"
  : "https://spendwise-backend.onrender.com/api"; // replace with your live backend /api URL

const form = document.querySelector("form");
const titleInput =
  document.getElementById("description") ||
  document.getElementById("title") ||
  document.querySelectorAll("input")[0];
const amountInput =
  document.getElementById("amount") || document.querySelectorAll("input")[1];
const categoryInput =
  document.getElementById("category") || document.querySelector("select");
const dateInput =
  document.getElementById("date") || document.querySelector('input[type="date"]');

const totalExpensesEl = document.getElementById("total-expenses");
const topCategoryEl = document.getElementById("top-category");
const transactionsBody = document.querySelector("tbody");

function formatMoney(value) {
  const num = Number(value);
  return "$" + (Number.isFinite(num) ? num.toFixed(2) : "0.00");
}

function escapeText(value) {
  const span = document.createElement("span");
  span.textContent = value == null ? "" : String(value);
  return span.innerHTML;
}

function updateStats(expenses) {
  let total = 0;
  const byCategory = {};

  for (const item of expenses) {
    const amt = Number(item.amount) || 0;
    const cat = item.category || "Other";
    total += amt;
    byCategory[cat] = (byCategory[cat] || 0) + amt;
  }

  if (totalExpensesEl) totalExpensesEl.textContent = formatMoney(total);

  if (topCategoryEl) {
    const entries = Object.entries(byCategory);
    if (entries.length === 0) {
      topCategoryEl.textContent = "None yet";
    } else {
      entries.sort((a, b) => b[1] - a[1]);
      topCategoryEl.textContent = entries[0][0];
    }
  }
}

function renderExpenses(expenses) {
  updateStats(expenses);
  if (!transactionsBody) return;

  transactionsBody.innerHTML = "";
  for (const item of expenses) {
    const label = item.title || item.description || "";
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + escapeText(label) + "</td>" +
      "<td>" + escapeText(item.category) + "</td>" +
      "<td>" + escapeText(item.date) + "</td>" +
      "<td>" + formatMoney(item.amount) + "</td>" +
      '<td><button type="button" class="delete-btn" data-id="' +
      escapeText(item.id) +
      '">Delete</button></td>';
    transactionsBody.appendChild(tr);
  }
}

async function loadExpenses() {
  try {
    const res = await fetch(API_URL + "/expenses");
    if (!res.ok) throw new Error("GET failed: " + res.status);
    const data = await res.json();
    renderExpenses(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error("Load error:", err);
  }
}

async function handleSubmit(event) {
  event.preventDefault();

  const payload = {
    title: titleInput ? titleInput.value.trim() : "",
    amount: amountInput ? Number(amountInput.value) : NaN,
    category: categoryInput ? categoryInput.value : "Other",
    date: dateInput ? dateInput.value : new Date().toISOString().slice(0, 10),
  };

  if (!payload.title || !Number.isFinite(payload.amount) || payload.amount <= 0) {
    alert("Enter a valid description/title and amount.");
    return;
  }

  try {
    const res = await fetch(API_URL + "/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    if (!res.ok) throw new Error("POST failed (" + res.status + "): " + text);

    if (titleInput) titleInput.value = "";
    if (amountInput) amountInput.value = "";
    await loadExpenses();
  } catch (err) {
    console.error("Add expense error:", err);
    alert(err.message);
  }
}

async function handleDelete(event) {
  const btn = event.target.closest(".delete-btn");
  if (!btn) return;
  const id = btn.getAttribute("data-id");

  try {
    const res = await fetch(API_URL + "/expenses/" + encodeURIComponent(id), {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("DELETE failed: " + res.status);
    await loadExpenses();
  } catch (err) {
    console.error("Delete error:", err);
  }
}

if (form) form.addEventListener("submit", handleSubmit);
if (transactionsBody) transactionsBody.addEventListener("click", handleDelete);
window.addEventListener("DOMContentLoaded", loadExpenses);