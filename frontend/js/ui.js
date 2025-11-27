// js/ui.js

// --- DOM Element Selection ---
const balanceDisplay = document.getElementById('balance');
const incomeDisplay = document.getElementById('money-plus');
const expenseDisplay = document.getElementById('money-minus');
const expenseList = document.getElementById('expense-list');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const advisorList = document.getElementById('advisor-list');
const forecastDisplay = document.getElementById('forecast-amount');
const budgetList = document.getElementById('budget-list');

/**
 * Displays a toast notification on the screen.
 * @param {string} message - The message to display.
 * @param {string} type - 'success' (green) or 'error' (red).
 */
export function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerText = message;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => toast.remove());
    }, 3000);
}

/**
 * Fills the main transaction form with data from the OCR scan.
 * @param {object} scanData - The data returned from the OCR process.
 */
export function fillScanResults(scanData) {
    if (scanData.amount > 0) {
        amountInput.value = scanData.amount.toFixed(2);
    }
    document.getElementById('type-expense').checked = true;
    descriptionInput.value = "Scanned Receipt";
    descriptionInput.focus();
}

/**
 * Fills the form with data parsed from a voice command.
 * @param {object} data - Parsed data from the voice command.
 */
export function fillVoiceResults(data) {
    if (data.description) {
        descriptionInput.value = data.description.charAt(0).toUpperCase() + data.description.slice(1);
    }
    if (data.amount) {
        amountInput.value = Math.abs(data.amount);
    }
    if (data.type) {
        setTransactionTypeRadio(data.type);
    }
    if (data.category) {
        setCategoryDropdown(data.category);
    }
}


/**
 * Creates and adds a list item for a transaction to the webpage with a unique ID.
 */
export function addTransactionDOM(transaction) {
    const item = document.createElement('li');
    item.id = `transaction-${transaction.id}`; // Add a unique ID for smooth DOM manipulation

    const sign = transaction.amount < 0 ? '-' : '+';
    const itemClass = transaction.amount < 0 ? 'negative' : 'positive';
    item.classList.add(itemClass);
    item.innerHTML = `
        ${transaction.description} 
        <span>${sign}₹${Math.abs(transaction.amount)}</span>
        <button class="delete-btn" onclick="removeTransactionHandler(${transaction.id})">x</button>
    `;
    // Add new items to the top of the list
    expenseList.prepend(item);
}

/**
 * Updates the summary display (Balance, Income, Expense) and ensures correct colors.
 */
export function updateSummaryDOM(balance, income, expense) {
    balanceDisplay.innerText = `₹${balance.toFixed(2)}`;
    incomeDisplay.innerText = `+₹${income.toFixed(2)}`;
    expenseDisplay.innerText = `-₹${Math.abs(expense).toFixed(2)}`;

    // Ensure color classes are always present
    incomeDisplay.classList.add('plus');
    expenseDisplay.classList.add('minus');
    balanceDisplay.classList.remove('plus', 'minus');

    triggerPopAnimation([balanceDisplay, incomeDisplay, expenseDisplay]);
}

/**
 * Displays the smart suggestions in the UI.
 */
export function displaySuggestions(suggestions) {
    if (!advisorList) return;
    advisorList.innerHTML = '';
    suggestions.forEach(suggestion => {
        const li = document.createElement('li');
        li.innerHTML = suggestion;
        advisorList.appendChild(li);
    });
}

/**
 * Displays the monthly expense forecast in the UI.
 */
export function displayForecast(amount) {
    if (forecastDisplay) {
        forecastDisplay.innerText = (amount === 0) ? 'Not enough data' : `₹${amount.toFixed(2)}`;
    }
}

/**
 * Renders an interactive budget planner UI.
 */
export function displayBudgets(savedBudgets, monthlyExpenses) {
    if (!budgetList) return;
    budgetList.innerHTML = '';
    
    const defaultBudgets = { 'Food': 10000, 'Shopping': 5000, 'Transport': 3000, 'Bills': 5000, 'Entertainment': 2000 };
    const finalBudgets = { ...defaultBudgets, ...savedBudgets };

    for (const category in finalBudgets) {
        if (category === 'Income') continue;

        const budgetAmount = finalBudgets[category];
        const spentAmount = monthlyExpenses[category] || 0;
        const percentage = budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;
        const remaining = budgetAmount - spentAmount;
        
        const budgetItem = document.createElement('div');
        budgetItem.className = 'budget-item';
        budgetItem.innerHTML = `
            <div class="budget-item-header">
                <label for="budget-${category}">${category}</label>
                <input type="number" class="budget-input" id="budget-${category}" data-category="${category}" value="${Math.round(budgetAmount)}">
            </div>
            <div class="progress-bar">
                <div class="progress-bar-fill ${percentage > 100 ? 'over-budget' : ''}" style="width: ${Math.min(percentage, 100)}%;"></div>
            </div>
            <div class="budget-item-details">
                <span>Spent: ₹${spentAmount.toFixed(0)}</span>
                <span>${remaining >= 0 ? `Left: ₹${remaining.toFixed(0)}` : `Over: ₹${Math.abs(remaining).toFixed(0)}`}</span>
            </div>
        `;
        budgetList.appendChild(budgetItem);
    }
}

/**
 * Populates budget inputs with AI-suggested values.
 */
export function applyAISuggestions(smartBudget) {
    const inputs = document.querySelectorAll('.budget-input');
    let suggestionApplied = false;
    for (const input of inputs) {
        const category = input.dataset.category;
        if (smartBudget && smartBudget[category]) {
            input.value = Math.round(smartBudget[category]);
            suggestionApplied = true;
        }
    }

    if (suggestionApplied) {
        showToast('AI has suggested a new budget!', 'success');
    } else {
        showToast('Not enough spending data to suggest a budget.', 'error');
    }
}

/**
 * Gathers the current budget values from the input fields.
 */
export function getBudgetValues() {
    const budgetValues = {};
    const inputs = document.querySelectorAll('.budget-input');
    inputs.forEach(input => {
        const category = input.dataset.category;
        const amount = parseFloat(input.value);
        if (category && !isNaN(amount)) budgetValues[category] = amount;
    });
    return budgetValues;
}

function triggerPopAnimation(elements) {
    elements.forEach(el => {
        el.classList.add('pop');
        setTimeout(() => { el.classList.remove('pop'); }, 300);
    });
}

export function clearListDOM() {
    if (expenseList) expenseList.innerHTML = '';
}

export function clearFormInputs() {
    descriptionInput.value = '';
    amountInput.value = '';
    categoryInput.selectedIndex = 0;
    document.getElementById('type-income').checked = true;
}

/**
 * Gets form values and shows a toast on error.
 */
export function getFormValues() {
    if (descriptionInput.value.trim() === '' || amountInput.value.trim() === '') {
        showToast('Please add a description and amount.', 'error');
        return null;
    }
    const transactionType = document.querySelector('input[name="type"]:checked').value;
    let amount = Math.abs(+amountInput.value);
    if (transactionType === 'expense') amount = -amount;
    return { description: descriptionInput.value, amount, category: categoryInput.value };
}

export function setCategoryDropdown(category) {
    const optionExists = [...categoryInput.options].some(option => option.value === category);
    if (optionExists) categoryInput.value = category;
}

export function setTransactionTypeRadio(type) {
    if (type === 'income') {
        document.getElementById('type-income').checked = true;
    } else if (type === 'expense') {
        document.getElementById('type-expense').checked = true;
    }
}