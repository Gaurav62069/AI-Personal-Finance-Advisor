import google.generativeai as genai
from datetime import datetime, timedelta
import pandas as pd
import re
import json

# --- ✨ 1. GEMINI AI INITIALIZATION ---
GEMINI_API_KEY = "AIzaSyAwOCmUFrw_VJtUl7xosCfZP_wOjzf3ras" 
try:
    genai.configure(api_key=GEMINI_API_KEY)
    gemini_model = genai.GenerativeModel('gemini-pro-latest')
    print("✅ Gemini AI Model (gemini-pro-latest) Initialized in ai_logic.py!")
except Exception as e:
    gemini_model = None
    print(f"🚨 Could not initialize Gemini AI in ai_logic.py. Check API key. Error: {e}")


# --- ✨ 2. "TRULY BULLETPROOF" Prediction Function (With Examples) ---
def predict_intent(description):
    """
    Predicts the unified intent (type and category) using Gemini AI with Few-Shot examples.
    """
    if not gemini_model:
        print("🚨 Gemini model not initialized. Falling back to default.")
        return "expense_Other"
        
    
    prompt = f"""
    Analyze the following expense description and determine its 'type' and 'category'.
    Respond ONLY with a valid JSON object in this format: {{"type": "...", "category": "..."}}

    Categories List: [Food, Transport, Shopping, Bills, Entertainment, Education, Medical, Other, Income]

    Here are some examples to guide you:
    - "monthly salary" -> {{"type": "income", "category": "Income"}}
    - "zomato order" -> {{"type": "expense", "category": "Food"}}
    - "groceries" -> {{"type": "expense", "category": "Food"}}
    - "uber ride" -> {{"type": "expense", "category": "Transport"}}
    - "petrol" -> {{"type": "expense", "category": "Transport"}}
    - "new shoes" -> {{"type": "expense", "category": "Shopping"}}
    - "electricity bill" -> {{"type": "expense", "category": "Bills"}}
    - "movie ticket" -> {{"type": "expense", "category": "Entertainment"}}
    - "college fee" -> {{"type": "expense", "category": "Education"}}
    - "school tution fee" -> {{"type": "expense", "category": "Education"}}
    - "medicine" -> {{"type": "expense", "category": "Medical"}}
    - "gym fee" -> {{"type": "expense", "category": "Other"}}
    - "payment sent" -> {{"type": "expense", "category": "Other"}}

    Now, analyze this new description: "{description}"
    """
    
    response_text = ""
    try:
        
        response = gemini_model.generate_content(prompt)
        response_text = response.text
        
        
        cleaned_response = response_text.strip().replace("```json", "").replace("```", "").strip()
        data = json.loads(cleaned_response)
        
        predicted_type = data.get("type", "expense")
        predicted_category = data.get("category", "Other")
        
        return f"{predicted_type}_{predicted_category}"
        
    except Exception as e:
       
        print(f"[Gemini Intent Error] An error occurred. Error: {e}")
        print(f"[Gemini Intent Error] Raw response was: {response_text}")
        
        if "salary" in description.lower() or "received" in description.lower():
            return "income_Income"
        return "expense_Other"


# --- INSIGHTS & UTILITY FUNCTIONS (These stay the same) ---

def get_suggestions_for_user(user_transactions):
    suggestions = []
    expenses = [t for t in user_transactions if t.amount < 0]

    if len(expenses) < 5:
        return ["Start adding more expenses to get personalized advice!"]

    total_expense = sum(abs(t.amount) for t in expenses)
    if total_expense == 0:
        return ["No expenses recorded yet. Add some to get insights."]

    category_spending = {}
    for expense in expenses:
        cat = expense.category
        category_spending[cat] = category_spending.get(cat, 0) + abs(expense.amount)

    for category, amount in category_spending.items():
        percentage = (amount / total_expense) * 100
        if percentage > 35:
            suggestions.append(f"You've spent over {int(percentage)}% on **{category}**. Consider reviewing these costs.")

    food_expenses = [e for e in expenses if e.category == 'Food']
    
    if len(food_expenses) > 5:
        suggestions.append(f"You made **{len(food_expenses)}** purchases in Food. Maybe reduce outside coffee & snacks.")

    if not suggestions:
        suggestions.append("You're managing your expenses well. Keep it up!")
    return suggestions


def calculate_forecast_for_user(user_transactions):
    today = datetime.now()
    expenses_this_month = [
        t for t in user_transactions
        if t.amount < 0 and datetime.strptime(t.date, '%Y-%m-%d').month == today.month
    ]
    if len(expenses_this_month) < 3:
        return 0

    total_spent = sum(abs(t.amount) for t in expenses_this_month)
    avg_daily = total_spent / max(today.day, 1)
    days_in_month = (datetime(today.year, today.month + 1, 1) - timedelta(days=1)).day if today.month < 12 else 31
    return avg_daily * days_in_month


def generate_smart_budget(user_transactions):
    today = datetime.now()
    three_months_ago = today - timedelta(days=90)
    expenses = [t.to_dict() for t in user_transactions if t.amount < 0 and datetime.strptime(t.date, '%Y-%m-%d') >= three_months_ago]
    if len(expenses) < 10:
        return {}

    df = pd.DataFrame(expenses)
    df['date'] = pd.to_datetime(df['date'])
    df['month'] = df['date'].dt.month
    df['amount'] = df['amount'].abs()
    monthly_spending = df.groupby(['month', 'category'])['amount'].sum().reset_index()
    average_spending = monthly_spending.groupby('category')['amount'].mean().round(-2)
    return average_spending.to_dict()


def parse_voice_command(text):
    amount = 0
    description = text
    amount_match = re.search(r'(\d+)', text)
    if amount_match:
        amount = int(amount_match.group(0))
        description = re.sub(r'\d+', '', description)
        filler_words = ['rupees', 'spent', 'on', 'for', 'rs', 'i', 'a', 'an', 'spend']
        for word in filler_words:
            description = description.replace(word, '')
        description = description.strip()

    if not description:
        description = "Voice entry"

    # ✨ NEW: Call the powerful Gemini model
    intent = predict_intent(description)
    predicted_type, predicted_category = intent.split('_', 1)
    
    # Handle negative amount for expenses
    if predicted_type == 'expense' and amount > 0:
        amount = -amount
    elif predicted_type == 'income' and amount < 0:
        amount = abs(amount)

    return {
        'amount': amount, 
        'description': description,
        'type': predicted_type,
        'category': predicted_category
    }