from flask import Flask, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

# Initialize extensions
db = SQLAlchemy()
login_manager = LoginManager()

def create_app():
    """Construct the core application."""
    app = Flask(__name__, instance_relative_config=True)
    
    # Configure the app
    CORS(app, supports_credentials=True, resources={r"/api/*": {"origins": "*"}})
    app.config['SECRET_KEY'] = 'a-super-secret-key-that-no-one-can-guess' 
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # Initialize extensions with the app
    db.init_app(app)
    login_manager.init_app(app)
    login_manager.session_protection = "strong"

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify({'message': 'Authentication required. Please login.'}), 401

    with app.app_context():
        # Import parts of our application
        from . import routes

        # Create database tables for our models
        db.create_all()

        return app
