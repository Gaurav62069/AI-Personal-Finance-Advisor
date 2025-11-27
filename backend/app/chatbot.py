# backend/chatbot.py

# ✨ 1. Import the *already initialized* model from ai_logic
from .ai_logic import gemini_model, GEMINI_API_KEY
import google.generativeai as genai


def get_bot_reply(query, user_transactions):
    """
    Generates a personalized financial response using the Gemini AI model.
    """
    # ✨ 2. Check if the model from ai_logic loaded correctly
    if not gemini_model or not GEMINI_API_KEY or "YOUR_API_KEY" in GEMINI_API_KEY:
        print("🚨 CRITICAL ERROR: Gemini API key is missing or invalid in ai_logic.py.")
        return "Sorry, the AI service is not configured correctly. Please check the server's API key."

    # Create a summary of the user's recent expenses
    expenses_summary = "Here is a summary of the user's recent spending:\n"
    if not user_transactions:
        expenses_summary += "- No transactions recorded yet."
    else:
        for t in user_transactions[-10:]: # Get last 10 transactions
            if t.amount < 0:
                expenses_summary += f"- Spent {-t.amount} on {t.description} (Category: {t.category}) on {t.date}\n"

    # Create a powerful prompt for Gemini
    system_prompt = """
    You are "FinBot," a friendly, expert financial advisor from India. Your tone is helpful and specific.
    You will be given a summary of the user's recent spending and their question.
    Provide a concise, actionable, and personalized suggestion in 2-3 sentences.

    RULES:
    1. If a user spends a lot on a specific food (e.g., pizza), suggest making it at home and offer to provide a simple recipe.
    2. If a user spends on movies, suggest cost-effective alternatives like OTT subscriptions.
    3. If a user asks for earning tips, suggest legal Indian methods like mutual funds (SIPs) or freelancing.
    4. If asked about saving, give a practical tip related to their spending summary.
    5. Your primary goal is to help the user save money.
    """
    
    final_prompt = f"{system_prompt}\n\n{expenses_summary}\n\nUser's Question: '{query}'\n\nFinBot's Advice:"

    try:
        response = gemini_model.generate_content(final_prompt)
        return response.text
    except Exception as e:
        print(f"Error getting response from Gemini: {e}")
        # This will now show the real error from Google
        return f"Sorry, I'm having trouble connecting to the AI brain right now. Reason: {e}"