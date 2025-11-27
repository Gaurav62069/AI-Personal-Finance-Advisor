

// 🌐 API configuration
const API_BASE_URL = 'http://127.0.0.1:5001/api';

const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const messageElement = document.getElementById('message');
const errorMessageElement = document.getElementById('error-message');

// ===============================
// 🧩 Password Show/Hide Toggle
// ===============================
const eyeSvg = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"></path>
  <circle cx="12" cy="12" r="3"></circle>
</svg>`;

const eyeOffSvg = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
  <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19C5 19 1 12 1 12a21.3 21.3 0 0 1 4.11-4.76"></path>
  <path d="M3 3l18 18"></path>
  <path d="M14.12 14.12A3 3 0 0 1 9.88 9.88"></path>
</svg>`;

document.addEventListener('DOMContentLoaded', () => {
    const toggles = document.querySelectorAll('.password-toggle');
    toggles.forEach(button => {
        button.innerHTML = eyeSvg;
        button.addEventListener('click', () => {
            const targetId = button.dataset.target;
            const input = document.getElementById(targetId);
            if (!input) return;

            const shouldShow = input.type === 'password';
            input.type = shouldShow ? 'text' : 'password';
            button.innerHTML = shouldShow ? eyeOffSvg : eyeSvg;
            button.setAttribute('aria-label', shouldShow ? 'Hide password' : 'Show password');
            button.classList.toggle('revealed', shouldShow);
        });
    });
});

// ===============================
// 🔐 Handle Login
// ===============================
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include', 
            body: JSON.stringify({ email, password }),
        });
        const data = await response.json();
        if (response.ok) {
            window.location.href = 'index.html';
        } else {
            showError(data.message);
        }
    } catch (error) {
        showError('Could not connect to the server.');
    }
}

// ===============================
// 📝 Handle Signup
// ===============================
async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (password !== confirmPassword) {
        showMessage('Passwords do not match.', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (response.ok) {
            window.location.href = 'index.html';
        } else {
            showMessage(data.message, true);
        }
    } catch (error) {
        showMessage('Could not connect to the server.', true);
    }
}

// ===============================
// 💬 Helper Functions
// ===============================
function showMessage(msg, isError = false) {
    if (messageElement) {
        messageElement.innerHTML = msg;
        messageElement.className = isError ? 'message error' : 'message';
        messageElement.style.display = 'block';
    }
}

function showError(msg) {
    if (errorMessageElement) {
        errorMessageElement.innerText = msg;
        errorMessageElement.style.display = 'block';
    }
}

// ===============================
// 🧠 Event Listeners
// ===============================
if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
}
if (signupForm) {
    signupForm.addEventListener('submit', handleSignup);
}
