// frontend/js/chatbot.js

const API_BASE_URL = 'http://127.0.0.1:5001/api';

// --- DOM Element Selection ---
const chatToggleButton = document.getElementById('chat-toggle-btn');
const chatWidget = document.getElementById('chat-widget');
const closeChatButton = document.getElementById('close-chat-btn');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input-field');
const messagesContainer = document.getElementById('chat-messages');

/**
 * Toggles the visibility of the chat aside bar.
 */
function toggleChat() {
    document.body.classList.toggle('chat-open-left');

    const overlay = document.getElementById('chat-overlay');
    if (overlay) {
        overlay.classList.toggle('active');
    }
}

/**
 * Appends a message to the chat window.
 * @param {string} text - The message content.
 * @param {string} sender - 'user' or 'bot'.
 */
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    messageDiv.innerText = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/**
 * Handles the chat form submission.
 */
async function handleChatSubmit(e) {
    e.preventDefault();
    const userMessage = chatInput.value.trim();
    if (!userMessage) return;

    addMessage(userMessage, 'user');
    chatInput.value = '';

    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'message bot typing';
    typingIndicator.innerText = 'FinBot is typing...';
    messagesContainer.appendChild(typingIndicator);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
        const response = await fetch(`${API_BASE_URL}/chatbot`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ message: userMessage }),
        });
        if (!response.ok) throw new Error('AI service failed.');
        
        const data = await response.json();
        
        typingIndicator.remove();
        addMessage(data.reply, 'bot');

    } catch (error) {
        typingIndicator.remove();
        addMessage("Sorry, I'm having trouble connecting right now.", 'bot');
        console.error("Chatbot API error:", error);
    }
}

/**
 * Initializes all chatbot-related event listeners.
 */
function initializeChatbot() {
    if (chatToggleButton && closeChatButton && chatForm) {
        chatToggleButton.addEventListener('click', toggleChat);
        closeChatButton.addEventListener('click', toggleChat);
        chatForm.addEventListener('submit', handleChatSubmit);

        // Add a welcome message when the chat opens for the first time
        chatToggleButton.addEventListener('click', () => {
            if (messagesContainer.children.length === 0) {
                 setTimeout(() => {
                    addMessage("Hello! I'm FinBot. Ask me anything about your finances!", 'bot');
                }, 500);
            }
        }, { once: true });
    }
}

// Start the chatbot logic
initializeChatbot();
const chatOverlay = document.getElementById('chat-overlay');
if (chatOverlay) {
    chatOverlay.addEventListener('click', () => {
        document.body.classList.remove('chat-open-left');
        chatOverlay.classList.remove('active');
    });
}