from flask import current_app as app, request, jsonify
from . import db
from .models import User, Transaction, Budget
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import login_user, logout_user, login_required, current_user
from datetime import datetime

# Import AI logic and models
from .ai_logic import (
    # ✨ We only import the functions we need
    predict_intent as ai_predict_intent,
    parse_voice_command,
    get_suggestions_for_user, 
    calculate_forecast_for_user, 
    generate_smart_budget
)
from .chatbot import get_bot_reply

# --- AUTHENTICATION API ENDPOINTS ---
@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json()
    email, password = data.get('email'), data.get('password')
    if User.query.filter_by(email=email).first(): return jsonify({'message': 'Email address already registered'}), 409
    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(email=email, password_hash=hashed_password)
    db.session.add(new_user)
    db.session.commit()
    login_user(new_user)
    return jsonify({'message': 'Signup and login successful!'}), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email, password = data.get('email'), data.get('password')
    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password): return jsonify({'message': 'Invalid credentials'}), 401
    login_user(user)
    return jsonify({'message': 'Login successful!'})

@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Logout successful!'})

@app.route('/api/status', methods=['GET'])
def status():
    if current_user.is_authenticated:
        return jsonify({'is_logged_in': True, 'user': {'email': current_user.email}})
    return jsonify({'is_logged_in': False})

# --- DATA & AI API ENDPOINTS ---
@app.route('/api/transactions', methods=['GET', 'POST'])
@login_required
def handle_transactions():
    if request.method == 'POST':
        data = request.get_json()
        new_transaction = Transaction(description=data.get('description'), amount=data.get('amount'), category=data.get('category'), date=datetime.now().strftime('%Y-%m-%d'), user_id=current_user.id)
        db.session.add(new_transaction)
        db.session.commit()
        return jsonify(new_transaction.to_dict()), 201
    transactions = Transaction.query.filter_by(user_id=current_user.id).order_by(Transaction.date.desc()).all()
    return jsonify([t.to_dict() for t in transactions])

@app.route('/api/transactions/<int:transaction_id>', methods=['DELETE'])
@login_required
def delete_transaction(transaction_id):
    transaction = Transaction.query.filter_by(id=transaction_id, user_id=current_user.id).first()
    if not transaction: return jsonify({'message': 'Not found'}), 404
    db.session.delete(transaction)
    db.session.commit()
    return jsonify({'message': 'Deleted'})

@app.route('/api/budgets', methods=['GET', 'POST'])
@login_required
def handle_budgets():
    if request.method == 'POST':
        data = request.get_json()
        Budget.query.filter_by(user_id=current_user.id).delete()
        for category, amount in data.items():
            db.session.add(Budget(category=category, amount=amount, user_id=current_user.id))
        db.session.commit()
        return jsonify({'message': 'Budgets updated'})
    budgets = Budget.query.filter_by(user_id=current_user.id).all()
    return jsonify({b.category: b.amount for b in budgets})


# ✨ This endpoint calls the Gemini-powered ai_predict_intent
@app.route('/api/predict', methods=['POST'])
def predict_all():
    data = request.get_json()
    if not data or 'description' not in data:
        return jsonify({'error': 'Missing description'}), 400

    description = data.get('description', '')
    
    # 1. Call the new unified function (which uses Gemini)
    intent = ai_predict_intent(description)
    
    # 2. Split the result
    try:
        predicted_type, predicted_category = intent.split('_', 1)
    except ValueError:
        # Fallback if something goes wrong
        predicted_type = 'expense'
        predicted_category = 'Other'

    return jsonify({
        'predicted_type': predicted_type,
        'predicted_category': predicted_category
    })


@app.route('/api/analysis', methods=['GET'])
@login_required
def get_analysis():
    user_transactions = Transaction.query.filter_by(user_id=current_user.id).all()
    user_budgets = Budget.query.filter_by(user_id=current_user.id).all()
    return jsonify({
        'forecast': calculate_forecast_for_user(user_transactions),
        'suggestions': get_suggestions_for_user(user_transactions),
        'smart_budget': generate_smart_budget(user_transactions),
        'saved_budgets': {b.category: b.amount for b in user_budgets}
    })

@app.route('/api/parse-voice', methods=['POST'])
def parse_voice():
    data = request.get_json()
    text = data.get('text', '').lower()
    if not text: return jsonify({'error': 'No text provided'}), 400

    # This function now also uses the Gemini-powered predict_intent
    parsed_data = parse_voice_command(text)
        
    return jsonify({
        'description': parsed_data.get('description'),
        'amount': parsed_data.get('amount'),
        'type': parsed_data.get('type'),
        'category': parsed_data.get('category')
    })

@app.route('/api/chatbot', methods=['POST'])
@login_required
def chatbot_endpoint():
    data = request.get_json()
    message = data.get('message', '')
    if not message: return jsonify({'error': 'No message provided'}), 400
    user_transactions = Transaction.query.filter_by(user_id=current_user.id).order_by(Transaction.date).all()
    response_text = get_bot_reply(message, user_transactions)
    return jsonify({'reply': response_text})