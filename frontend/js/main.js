// js/main.js

import {
    clearListDOM,
    addTransactionDOM,
    updateSummaryDOM,
    getFormValues,
    clearFormInputs,
    setCategoryDropdown,
    displayForecast,
    displaySuggestions,
    setTransactionTypeRadio,
    displayBudgets,
    applyAISuggestions,
    getBudgetValues,
    showToast,
    fillScanResults,
    fillVoiceResults
} from './ui.js';
import { renderChart } from './chart.js';
import './chatbot.js'; // This line runs the separate chatbot code

// --- CONSTANTS & STATE ---
const API_BASE_URL = 'http://127.0.0.1:5001';
let transactions = [];
let smartBudget = {};
let savedBudgets = {};
let isLoggedIn = false;

// --- API & CORE LOGIC ---

/**
 * Checks login status and initializes the appropriate mode (Guest or Logged-in).
 */
async function checkLoginStatus() {
    const userInfo = document.getElementById('user-info');
    const guestInfo = document.getElementById('guest-info');
    const userEmailSpan = document.getElementById('user-email');
    const chatToggleButton = document.getElementById('chat-toggle-btn'); // Get the robot button

    try {
        const response = await fetch(`${API_BASE_URL}/api/status`, { credentials: 'include' });
        const data = await response.json();

        if (data.is_logged_in) {
            // --- LOGGED-IN MODE ---
            isLoggedIn = true;
            userInfo.style.display = 'flex';
            guestInfo.style.display = 'none';
            userEmailSpan.textContent = `Welcome, ${data.user.email}`;
            chatToggleButton.style.display = 'flex'; // Show the chatbot button
            await fetchData(); // Fetch data from the server
        } else {
            // --- GUEST MODE ---
            isLoggedIn = false;
            userInfo.style.display = 'none';
            guestInfo.style.display = 'flex';
            chatToggleButton.style.display = 'none'; // Keep the chatbot button hidden
            initializeGuestMode(); // Start with empty data
        }
    } catch (error) {
        console.error("Server connection failed, starting in Guest Mode", error);
        isLoggedIn = false;
        userInfo.style.display = 'none';
        guestInfo.style.display = 'flex';
        chatToggleButton.style.display = 'none'; // Keep the chatbot button hidden
        initializeGuestMode();
    }
}

/**
 * Initializes the app for guests with temporary, local data.
 */
function initializeGuestMode() {
    transactions = [];
    savedBudgets = {};
    smartBudget = {};
    updateUI({ 
        suggestions: ["Login or Sign Up to save your data permanently!"],
        forecast: 0,
        saved_budgets: {},
        smart_budget: {}
    });
}

/**
 * Fetches all necessary data from the backend for a logged-in user.
 */
async function fetchData() {
    try {
        const [transRes, analysisRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/transactions`, { credentials: 'include' }),
            fetch(`${API_BASE_URL}/api/analysis`, { credentials: 'include' })
        ]);
        if (!transRes.ok || !analysisRes.ok) throw new Error('Failed to fetch data');

        transactions = await transRes.json();
        const analysisData = await analysisRes.json();
        smartBudget = analysisData.smart_budget;
        savedBudgets = analysisData.saved_budgets;

        updateUI(analysisData);
    } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
    }
}

/**
 * Handles adding a new transaction for both guests and logged-in users.
 */
async function handleFormSubmit(e) {
    e.preventDefault();
    const formValues = getFormValues();
    if (!formValues) return;

    if (isLoggedIn) {
        // Logged-in: Save to server and update UI smoothly
        try {
            const response = await fetch(`${API_BASE_URL}/api/transactions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(formValues),
            });
            if (!response.ok) throw new Error('Failed to add transaction');
            const newTransaction = await response.json();
            transactions.unshift(newTransaction);
            runAnalysis(); // Fetch new AI analysis in the background
        } catch (error) {
            console.error('Failed to add transaction', error);
            showToast('Could not add transaction.', 'error');
            return;
        }
    } else {
        // Guest Mode: Update locally
        const newTransaction = { ...formValues, id: Date.now(), date: new Date().toISOString().split('T')[0] };
        transactions.unshift(newTransaction);
    }

    clearFormInputs();
    addTransactionDOM(transactions[0]);
    updateSummary();
    updateBudgetsUI();
    renderChart(transactions);
}

/**
 * Handles saving budgets (only for logged-in users).
 */
async function handleSaveBudgets() {
    if (!isLoggedIn) {
        showToast("Please login or sign up to save your budgets.", "error");
        return;
    }
    const budgetValues = getBudgetValues();
    try {
        await fetch(`${API_BASE_URL}/api/budgets`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(budgetValues),
        });
        showToast('Budgets saved successfully!', 'success');
        savedBudgets = budgetValues;
        updateBudgetsUI();
    } catch (error) {
        console.error('Failed to save budgets:', error);
        showToast('Could not save budgets.', 'error');
    }
}

/**
 * Handles deleting a transaction for both guests and logged-in users.
 */
window.removeTransactionHandler = async function(id) {
    if (isLoggedIn) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/transactions/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!response.ok) throw new Error('Failed to delete on server');
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            showToast('Could not delete transaction.', 'error');
            return;
        }
    }
    
    transactions = transactions.filter(t => t.id !== id);
    const itemToRemove = document.getElementById(`transaction-${id}`);
    if (itemToRemove) itemToRemove.remove();

    updateSummary();
    updateBudgetsUI();
    renderChart(transactions);
    if(isLoggedIn) runAnalysis(); // Re-run AI analysis
    showToast('Transaction deleted.', 'success');
}

// --- Helper Functions for modular updates ---
function updateUI(analysisData) {
    clearListDOM();
    transactions.forEach(addTransactionDOM);
    updateSummary();
    if (isLoggedIn && analysisData) {
        displayForecast(analysisData.forecast);
        displaySuggestions(analysisData.suggestions);
    }
    updateBudgetsUI();
    renderChart(transactions);
}

function updateSummary() {
    const amounts = transactions.map(t => t.amount);
    const income = amounts.filter(item => item > 0).reduce((acc, item) => (acc + item), 0);
    const expense = amounts.filter(item => item < 0).reduce((acc, item) => (acc + item), 0);
    const balance = income + expense;
    updateSummaryDOM(balance, income, expense);
}

function getMonthlyExpenses() {
    return transactions
        .filter(t => t.amount < 0 && new Date(t.date).getMonth() === new Date().getMonth())
        .reduce((acc, t) => {
            acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
            return acc;
        }, {});
}

function updateBudgetsUI() {
    const monthlyExpenses = getMonthlyExpenses();
    displayBudgets(savedBudgets, monthlyExpenses);
}

async function runAnalysis() {
    if (!isLoggedIn) return;
    try {
        const response = await fetch(`${API_BASE_URL}/analysis`, { credentials: 'include' });
        const analysisData = await response.json();
        smartBudget = analysisData.smart_budget;
        displayForecast(analysisData.forecast);
        displaySuggestions(analysisData.suggestions);
    } catch (error) {
        console.error('Failed to run analysis:', error);
    }
}

// --- Other Event Handlers ---
async function handleLogout() {
    try { 
        await fetch(`${API_BASE_URL}/api/logout`, { method: 'POST', credentials: 'include' }); 
        window.location.reload(); // Reload the page to enter Guest Mode
    } catch (error) { 
        console.error('Logout failed:', error); 
    }
}

async function handleDescriptionBlur(e) {
    const description = e.target.value;
    if (description.length < 4) return;
    try {
        // ✨ NEW: Call the single, efficient endpoint
        const response = await fetch(`${API_BASE_URL}/api/predict`, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ description }) 
        });
        
        if (!response.ok) throw new Error('Prediction API failed');
        
        const data = await response.json();
        
        // ✨ NEW: Set both values from one response
        if (data.predicted_category) setCategoryDropdown(data.predicted_category);
        if (data.predicted_type) setTransactionTypeRadio(data.predicted_type);

    } catch (error) { 
        console.error('AI prediction failed:', error); 
    }
}

async function handleScanReceipt() {
    const fileInput = document.getElementById('receipt-upload-input');
    const scanBtn = document.getElementById('scan-receipt-btn');
    const file = fileInput.files[0];
    if (!file) { showToast('Please choose an image first.', 'error'); return; }
    scanBtn.textContent = 'Scanning...';
    scanBtn.disabled = true;
    try {
        const worker = await Tesseract.createWorker('eng', 1, { logger: m => console.log(m) });
        const { data: { text } } = await worker.recognize(file);
        await worker.terminate();
        let total_amount = 0.0;
        const lines = text.split('\n');
        const keywords = ['total', 'amount', 'balance', 'subtotal', 'net', 'grand total'];
        for (const line of lines) {
            const lowerLine = line.toLowerCase();
            if (keywords.some(keyword => lowerLine.includes(keyword))) {
                const amountsInLine = line.match(/\d+[\.,]\d{2}/g) || line.match(/\d+/g);
                if (amountsInLine) {
                    total_amount = parseFloat(amountsInLine[amountsInLine.length - 1].replace(',', '.'));
                    break;
                }
            }
        }
        if (total_amount === 0.0) {
            const allAmounts = text.match(/\b\d{1,5}(?:[\.,]\d{2})?\b/g) || [];
            if (allAmounts.length > 0) {
                total_amount = Math.max(...allAmounts.map(a => parseFloat(a.replace(',', '.'))));
            }
        }
        fillScanResults({ amount: total_amount });
        showToast('Receipt scanned successfully!', 'success');
    } catch (error) {
        console.error('Client-side OCR failed:', error);
        showToast('Could not read the receipt.', 'error');
    } finally {
        scanBtn.textContent = 'Scan Now';
        scanBtn.disabled = false;
    }
}

async function handleVoiceInput() {
    const voiceBtn = document.getElementById('voice-btn');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { showToast("Sorry, your browser doesn't support voice input.", 'error'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    voiceBtn.classList.add('is-listening');
    showToast('Listening...', 'success');
    recognition.start();
    recognition.onresult = async (event) => {
        const speechResult = event.results[0][0].transcript;
        console.log('You said:', speechResult);
        try {
            const response = await fetch(`${API_BASE_URL}/api/parse-voice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ text: speechResult }), });
            if (!response.ok) throw new Error('AI could not understand the command.');
            const parsedData = await response.json();
            fillVoiceResults(parsedData);
            showToast('Got it! Check the form.', 'success');
        } catch (error) {
            console.error('Voice parsing failed:', error);
            showToast('Sorry, I could not understand that.', 'error');
        }
    };
    recognition.onspeechend = () => { recognition.stop(); voiceBtn.classList.remove('is-listening'); };
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') { showToast('Microphone access was denied.', 'error'); } 
        else { showToast('Voice recognition error.', 'error'); }
        voiceBtn.classList.remove('is-listening');
    };
}

// --- INITIALIZATION ---
const form = document.getElementById('expense-form');
const descriptionInput = document.getElementById('description');
const logoutBtn = document.getElementById('logout-btn');
const suggestBudgetBtn = document.getElementById('suggest-budget-btn');
const saveBudgetBtn = document.getElementById('save-budget-btn');
const chooseImgBtn = document.getElementById('choose-receipt-btn');
const receiptInput = document.getElementById('receipt-upload-input');
const scanBtn = document.getElementById('scan-receipt-btn');
const voiceBtn = document.getElementById('voice-btn');
const previewImg = document.getElementById('receipt-preview-img');
const previewText = document.getElementById('receipt-preview-text');

if (form) form.addEventListener('submit', handleFormSubmit);
if (descriptionInput) descriptionInput.addEventListener('blur', handleDescriptionBlur);
if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
if (suggestBudgetBtn) { suggestBudgetBtn.addEventListener('click', () => { applyAISuggestions(smartBudget); }); }
if (saveBudgetBtn) saveBudgetBtn.addEventListener('click', handleSaveBudgets);
if (chooseImgBtn) chooseImgBtn.addEventListener('click', () => receiptInput.click());
if (scanBtn) scanBtn.addEventListener('click', handleScanReceipt);
if (voiceBtn) voiceBtn.addEventListener('click', handleVoiceInput);
if (receiptInput) {
    receiptInput.addEventListener('change', () => {
        const file = receiptInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewImg.src = e.target.result;
                previewImg.style.display = 'block';
                previewText.style.display = 'none';
                scanBtn.style.display = 'block';
            }
            reader.readAsDataURL(file);
        }
    });
}

checkLoginStatus(); // Start the application