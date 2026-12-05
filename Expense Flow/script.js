// 1. DOM Element References
const balanceEl = document.getElementById('balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const form = document.getElementById('transaction-form');
const descInput = document.getElementById('desc-input');
const amountInput = document.getElementById('amount-input');
const typeInput = document.getElementById('type-input');
const categoryInput = document.getElementById('category-input');
const listEl = document.getElementById('transaction-list');
const emptyStateEl = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const filterCategory = document.getElementById('filter-category');
const clearAllBtn = document.getElementById('clear-all-btn');

// 2. Application State (Loaded from localStorage)
const STORAGE_KEY = 'expenseflow_transactions';
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// 3. Currency Formatter (Indian Rupee format)
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
};

// 4. Save State to localStorage
const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

// 5. Calculate & Update Summary Totals
const updateSummary = () => {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  balanceEl.textContent = formatCurrency(balance);
  incomeEl.textContent = `+${formatCurrency(totalIncome)}`;
  expenseEl.textContent = `-${formatCurrency(totalExpense)}`;
};

// 6. Render Filtered Transactions Safely (Prevents XSS)
const renderTransactions = () => {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCategory = filterCategory.value;

  const filtered = transactions.filter((t) => {
    const matchesSearch = t.description.toLowerCase().includes(query);
    const matchesCategory =
      selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  listEl.innerHTML = '';

  if (filtered.length === 0) {
    emptyStateEl.style.display = 'block';
    return;
  }

  emptyStateEl.style.display = 'none';

  filtered.forEach((t) => {
    const li = document.createElement('li');
    li.className = `transaction-item ${t.type}`;

    // Build elements via DOM API instead of innerHTML for user text (XSS protection)
    const infoDiv = document.createElement('div');
    infoDiv.className = 'item-info';

    const title = document.createElement('strong');
    title.textContent = t.description;

    const meta = document.createElement('span');
    meta.className = 'item-meta';
    meta.textContent = `${t.category} • ${t.date}`;

    infoDiv.append(title, meta);

    const rightDiv = document.createElement('div');
    rightDiv.className = 'item-right';

    const amountSpan = document.createElement('span');
    amountSpan.className = `item-amount ${t.type}`;
    const sign = t.type === 'income' ? '+' : '-';
    amountSpan.textContent = `${sign}${formatCurrency(t.amount)}`;

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', 'Delete transaction');
    delBtn.dataset.id = t.id;

    rightDiv.append(amountSpan, delBtn);
    li.append(infoDiv, rightDiv);
    listEl.appendChild(li);
  });
};

// 7. Refresh Full UI
const updateUI = () => {
  updateSummary();
  renderTransactions();
};

// 8. Add New Transaction
const addTransaction = (e) => {
  e.preventDefault();

  const description = descInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;

  if (!description || isNaN(amount) || amount <= 0) return;

  const newTransaction = {
    id: Date.now().toString(),
    description,
    amount,
    type,
    category,
    date: new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
  };

  transactions.unshift(newTransaction); // Add newest at the top
  saveTransactions();
  updateUI();

  form.reset();
  descInput.focus();
};

// 9. Event Delegation for Deleting Items
listEl.addEventListener('click', (e) => {
  if (e.target.classList.contains('delete-btn')) {
    const idToDelete = e.target.dataset.id;
    transactions = transactions.filter((t) => t.id !== idToDelete);
    saveTransactions();
    updateUI();
  }
});

// 10. Clear All Transactions
clearAllBtn.addEventListener('click', () => {
  if (transactions.length === 0) return;
  if (confirm('Delete all saved transactions?')) {
    transactions = [];
    saveTransactions();
    updateUI();
  }
});

// 11. Attach Listeners & Initialize
form.addEventListener('submit', addTransaction);
searchInput.addEventListener('input', renderTransactions);
filterCategory.addEventListener('change', renderTransactions);

updateUI();
