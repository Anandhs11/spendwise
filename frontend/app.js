const API_URL = "http://localhost:5000/api";
// On Render, switch to:
// const API_URL = "https://spendwise-backend.onrender.com/api";

const form = document.querySelector("form");
const descriptionInput =
  document.getElementById("description") ||
  document.querySelector('input[name="description"]') ||
  document.querySelectorAll("input")[0];
const amountInput =
  document.getElementById("amount") ||
  document.querySelector('input[name="amount"]') ||
  document.querySelectorAll("input")[1];
const categoryInput =
  document.getElementById("category") ||
  document.querySelector("select");
const dateInput =
  document.getElementById("date") ||
  document.querySelector('input[type="date"]');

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
  const totalsByCategory = {};

  for (let i = 0; i < expenses.length; i++) {
    const item = expenses[i];
    const amt = Number(item.amount) || 0;
    const cat = item.category || "Other";
    total += amt;
    totalsByCategory[cat] = (totalsByCategory[cat] || 0) + amt;
  }

  if (totalExpensesEl) {
    totalExpensesEl.textContent = formatMoney(total);
  }

  if (topCategoryEl) {
    const entries = Object.entries(totalsByCategory);
    if (entries.length === 0) {
      topCategoryEl.textContent = "None yet";
    } else {
      entries.sort((a, b) => b[1] - a[1]);
      topCategoryEl.textContent = entries[0][0];
    }
  }
}

function renderRows(expenses) {
  updateStats(expenses);
  if (!transactionsBody) return;

  transactionsBody.innerHTML = "";
  for (let i = 0; i < expenses.length; i++) {
    const item = expenses[i];
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + escapeText(item.description) + "</td>" +
      "<td>" + escapeText(item.category) + "</td>" +
      "<td>" + escapeText(item.date) + "</td>" +
      "<td>" + formatMoney(item.amount) + "</td>" +
      '<td><button type="button" class="delete-btn" data-id="' +
      escapeText(item.id) +
      '">Delete</button></td>';
    transactionsBody.appendChild(tr);
  }
}

async function fetchExpenses() {
  const response = await fetch(API_URL + "/expenses");
  if (!response.ok) {
    throw new Error("GET /expenses returned " + response.status);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : data.expenses || [];
}

async function loadExpenses() {
  try {
    const expenses = await fetchExpenses();
    renderRows(expenses);
  } catch (err) {
    console.error("Load error:", err);
  }
}

async function onFormSubmit(event) {
  event.preventDefault();

  const description = descriptionInput ? descriptionInput.value.trim() : "";
  const amount = amountInput ? Number(amountInput.value) : NaN;
  const category = categoryInput ? categoryInput.value : "Other";
  const date = dateInput ? dateInput.value : new Date().toISOString().slice(0, 10);

  if (!description || !Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid description and amount greater than 0.");
    return;
  }

  try {
    const response = await fetch(API_URL + "/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description, amount, category, date }),
    });

    const bodyText = await response.text();
    if (!response.ok) {
      throw new Error("POST /expenses returned " + response.status + ": " + bodyText);
    }

    if (descriptionInput) descriptionInput.value = "";
    if (amountInput) amountInput.value = "";
    await loadExpenses();
  } catch (err) {
    console.error("Add expense error:", err);
    alert(err.message);
  }
}

async function onTableClick(event) {
  const button = event.target.closest(".delete-btn");
  if (!button) return;

  const id = button.getAttribute("data-id");
  if (!id) return;

  try {
    const response = await fetch(API_URL + "/expenses/" + encodeURIComponent(id), {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error("DELETE /expenses returned " + response.status);
    }
    await loadExpenses();
  } catch (err) {
    console.error("Delete error:", err);
    alert(err.message);
  }
}

if (form) {
  form.addEventListener("submit", onFormSubmit);
}
if (transactionsBody) {
  transactionsBody.addEventListener("click", onTableClick);
}

window.addEventListener("DOMContentLoaded", loadExpenses);