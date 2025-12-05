// ---- BASE URL ----
const BASE_URL = "https://finance-tracker-backend-ng8p.onrender.com".trim();

// ---- auth check ----
const token = localStorage.getItem("token");
if (!token) {
  alert("Please login first!");
  window.location.href = "login.html";
}

// ---- DOM elements ----
const transactionForm = document.getElementById("transactionForm");
const tableBody = document.querySelector("#transactionTable tbody");
const exportBtn = document.getElementById("exportCSV");
const toggleAddBtn = document.getElementById("toggleAddBtn");
const addRect = document.getElementById("addRect");
const cancelAddBtn = document.getElementById("cancelAddBtn");
const addTransactionBtn = document.getElementById("addTransactionBtn");
const dateInput = document.getElementById("date");
const totalIncomeEl = document.getElementById("totalIncome");
const totalExpenseEl = document.getElementById("totalExpense");
const balanceEl = document.getElementById("balance");
const navLogoutBtn = document.getElementById("navLogoutBtn");
const categoryChartCanvas = document.getElementById("categoryChart").getContext("2d");
let categoryChart;
const chartSection = document.getElementById("chartSection");
const showChartBtn = document.getElementById("showChartBtn");

// Filters
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const fromDate = document.getElementById("fromDate");
const toDate = document.getElementById("toDate");
const applyFilter = document.getElementById("applyFilter");
const clearFilter = document.getElementById("clearFilter");

// set default date to today
const today = new Date().toISOString().split("T")[0];
dateInput.value = today;

// ---- UI toggles ----
toggleAddBtn.addEventListener("click", () => addRect.classList.toggle("hidden"));
cancelAddBtn.addEventListener("click", () => {
  addRect.classList.add("hidden");
  transactionForm.reset();
  dateInput.value = today;
  addTransactionBtn.innerText = "Add";
  addTransactionBtn.onclick = null;
});
showChartBtn.addEventListener("click", () => {
  chartSection.classList.toggle("hidden");
  if (!chartSection.classList.contains("hidden")) { 
    renderCategoryChart();
    chartSection.scrollIntoView({behavior:"smooth"});
  }
});
navLogoutBtn.addEventListener("click", () => {
  localStorage.removeItem("token");
  window.location.href="index.html";
});

// ---- fetch transactions ----
let allTransactions = [];

async function getTransactions() {
  try {
    const res = await fetch(`${BASE_URL}/api/transactions/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error("Failed to fetch");
    const data = await res.json();
    allTransactions = data.transactions || [];

    renderTransactions();
  } catch(err) {
    console.error(err);
    tableBody.innerHTML="<tr><td colspan='6'>Error fetching transactions</td></tr>";
  }
}

// ---- render transactions with filters ----
function renderTransactions() {
  let filtered = [...allTransactions];

  const searchVal = searchInput.value.toLowerCase();
  const categoryVal = categoryFilter.value.toLowerCase();
  const fromVal = fromDate.value;
  const toVal = toDate.value;

  // Filter table rows
  filtered = filtered.filter(tx => {
    let match = true;
    if(searchVal) match = match && (tx.description?.toLowerCase().includes(searchVal) || tx.category.toLowerCase().includes(searchVal));
    if(categoryVal) match = match && tx.category.toLowerCase() === categoryVal;
    if(fromVal) match = match && new Date(tx.date) >= new Date(fromVal);
    if(toVal) match = match && new Date(tx.date) <= new Date(toVal);
    return match;
  });

  // ---- UPDATE TOTALS FOR ALL TRANSACTIONS ----
  const totalIncome = allTransactions.filter(t=>t.type==="income").reduce((a,b)=>a+b.amount,0);
  const totalExpense = allTransactions.filter(t=>t.type==="expense").reduce((a,b)=>a+b.amount,0);
  totalIncomeEl.innerText = totalIncome;
  totalExpenseEl.innerText = totalExpense;
  balanceEl.innerText = totalIncome - totalExpense;

  if(filtered.length === 0){
    tableBody.innerHTML = "<tr><td colspan='6'>No transactions found</td></tr>";
    return;
  }

  tableBody.innerHTML = filtered.map(tx => `
    <tr data-id="${tx._id}">
      <td>${tx.type}</td>
      <td>₹${tx.amount}</td>
      <td>${tx.category}</td>
      <td>${tx.description||"-"}</td>
      <td>${new Date(tx.date).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</td>
      <td>
        <button class="editBtn" style="margin-right:5px;">Edit</button>
        <button class="deleteBtn" style="background:#ef4444;color:#fff;">Delete</button>
      </td>
    </tr>
  `).join("");
}

// ---- add transaction ----
transactionForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const type = document.getElementById("type").value;
  const amount = Number(document.getElementById("amount").value);
  const category = document.getElementById("category").value;
  const description = document.getElementById("description").value;
  const date = document.getElementById("date").value;

  try {
    const res = await fetch(`${BASE_URL}/api/transactions/add`, {
      method:"POST",
      headers:{"Content-Type":"application/json", Authorization:`Bearer ${token}`},
      body: JSON.stringify({ type, amount, category, description, date })
    });
    if(res.ok){
      transactionForm.reset();
      dateInput.value = today;
      addRect.classList.add("hidden");
      await getTransactions();
      if(!chartSection.classList.contains("hidden")) renderCategoryChart();
    } else {
      const data = await res.json();
      alert(data.message || "Could not add transaction");
    }
  } catch(err){ console.error(err); alert("Something went wrong."); }
});

// ---- Delete & Edit ----
tableBody.addEventListener("click", async (e)=>{
  const tr = e.target.closest("tr");
  const id = tr?.dataset.id;
  if(e.target.classList.contains("deleteBtn")){
    if(confirm("Are you sure you want to delete this transaction?")){
      try{
        const res = await fetch(`${BASE_URL}/api/transactions/delete/${id}`, { method:"DELETE", headers:{ Authorization:`Bearer ${token}` } });
        if(res.ok){ await getTransactions(); if(!chartSection.classList.contains("hidden")) renderCategoryChart(); } 
        else { alert("Could not delete transaction"); }
      } catch(err){ console.error(err); alert("Something went wrong"); }
    }
  }

  if(e.target.classList.contains("editBtn")){
    const tx = allTransactions.find(t=>t._id===id);
    addRect.classList.remove("hidden");
    document.getElementById("type").value = tx.type;
    document.getElementById("amount").value = tx.amount;
    document.getElementById("category").value = tx.category;
    document.getElementById("description").value = tx.description || "";
    document.getElementById("date").value = new Date(tx.date).toISOString().split("T")[0];

    addTransactionBtn.innerText = "Update";
    addTransactionBtn.onclick = async (event)=>{
      event.preventDefault();
      try{
        const updatedTx = {
          type: document.getElementById("type").value,
          amount: Number(document.getElementById("amount").value),
          category: document.getElementById("category").value,
          description: document.getElementById("description").value,
          date: document.getElementById("date").value
        };
        const res = await fetch(`${BASE_URL}/api/transactions/update/${id}`, {
          method:"PUT",
          headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
          body: JSON.stringify(updatedTx)
        });
        if(res.ok){
          addRect.classList.add("hidden");
          transactionForm.reset();
          addTransactionBtn.innerText = "Add";
          addTransactionBtn.onclick=null;
          await getTransactions();
          if(!chartSection.classList.contains("hidden")) renderCategoryChart();
        } else { alert("Update failed"); }
      } catch(err){ console.error(err); alert("Something went wrong"); }
    };
  }
});

// ---- export CSV ----
exportBtn.addEventListener("click", async ()=>{
  try {
    const res = await fetch(`${BASE_URL}/api/transactions/export-csv`, { headers:{ Authorization:`Bearer ${token}` } });
    if(!res.ok){ alert("Unauthorized"); return; }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download="transactions.csv"; a.click();
    window.URL.revokeObjectURL(url);
  } catch(err){ console.error(err); alert("Could not download CSV."); }
});

// ---- render pie chart ----
async function renderCategoryChart(){
  try {
    const res = await fetch(`${BASE_URL}/api/transactions/category-summary`, { headers:{ Authorization:`Bearer ${token}` } });
    if(!res.ok){ console.error("Chart fetch failed"); return; }
    const data = await res.json();
    const labels = (data||[]).map(item=>item._id||"Unknown");
    const amounts = (data||[]).map(item=>item.total||0);
    if(categoryChart) categoryChart.destroy();
    categoryChart = new Chart(categoryChartCanvas,{
      type:"pie",
      data:{ labels, datasets:[{data:amounts, backgroundColor:["#FF6384","#36A2EB","#FFCE56","#4BC0C0","#9966FF","#FF9F40","#8BC34A","#E91E63"]}]},
      options:{ responsive:true, maintainAspectRatio:true }
    });
  } catch(err){ console.error(err); }
}

// ---- Filters ----
applyFilter.addEventListener("click", ()=>{ renderTransactions(); });
clearFilter.addEventListener("click", ()=>{
  searchInput.value="";
  categoryFilter.value="";
  fromDate.value="";
  toDate.value="";
  renderTransactions();
});

// ---- initial load ----
window.addEventListener("DOMContentLoaded", ()=>{ getTransactions(); });





