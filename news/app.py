from flask import Flask, render_template, request, redirect, url_for, flash, session, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime
import joblib
import os
from functools import wraps

app = Flask(__name__)
app.secret_key = 'your-secret-key-change-this'

# MongoDB connection
client = MongoClient('mongodb://localhost:27017/')
db = client['fake_news_db']
users_collection = db['users']
predictions_collection = db['predictions']

# Load ML models
clf = joblib.load('./training/fake_news_classifier.pkl')
vectorizer = joblib.load('./training/tfidf_vectorizer.pkl')

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        user = users_collection.find_one({'_id': ObjectId(session['user_id'])})
        if not user or not user.get('is_admin', False):
            flash('Admin access required', 'error')
            return redirect(url_for('dashboard'))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        username = request.form['username']
        email = request.form['email']
        password = request.form['password']
        
        # Check if user already exists
        if users_collection.find_one({'$or': [{'username': username}, {'email': email}]}):
            flash('Username or email already exists', 'error')
            return render_template('register.html')
        
        # Create new user
        user_data = {
            'username': username,
            'email': email,
            'password': generate_password_hash(password),
            'is_approved': False,
            'is_admin': False,
            'created_at': datetime.utcnow()
        }
        
        users_collection.insert_one(user_data)
        flash('Registration successful! Wait for admin approval.', 'success')
        return redirect(url_for('login'))
    
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        user = users_collection.find_one({'username': username})
        
        if user and check_password_hash(user['password'], password):
            if not user.get('is_approved', False):
                flash('Your account is pending admin approval', 'warning')
                return render_template('login.html')
            
            session['user_id'] = str(user['_id'])
            session['username'] = user['username']
            session['is_admin'] = user.get('is_admin', False)
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid username or password', 'error')
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    user_predictions = list(predictions_collection.find({'user_id': session['user_id']}).sort('created_at', -1))
    return render_template('dashboard.html', predictions=user_predictions)

@app.route('/predict', methods=['POST'])
@login_required
def predict():
    text = request.form['news_text']
    
    # Make prediction
    X_vec = vectorizer.transform([text])
    pred = clf.predict(X_vec)[0]
    proba = clf.predict_proba(X_vec)[0]
    
    # Save prediction to database
    prediction_data = {
        'user_id': session['user_id'],
        'username': session['username'],
        'text': text,
        'prediction': int(pred),
        'confidence_true': float(proba[0]),
        'confidence_fake': float(proba[1]),
        'created_at': datetime.utcnow()
    }
    
    prediction_id = predictions_collection.insert_one(prediction_data).inserted_id
    
    return render_template('prediction.html', 
                         prediction=prediction_data,
                         prediction_id=str(prediction_id))

@app.route('/admin')
@admin_required
def admin_panel():
    users = list(users_collection.find().sort('created_at', -1))
    all_predictions = list(predictions_collection.find().sort('created_at', -1))
    return render_template('admin.html', users=users, predictions=all_predictions)

@app.route('/admin/approve_user/<user_id>')
@admin_required
def approve_user(user_id):
    users_collection.update_one(
        {'_id': ObjectId(user_id)},
        {'$set': {'is_approved': True}}
    )
    flash('User approved successfully', 'success')
    return redirect(url_for('admin_panel'))

@app.route('/admin/delete_user/<user_id>')
@admin_required
def delete_user(user_id):
    users_collection.delete_one({'_id': ObjectId(user_id)})
    predictions_collection.delete_many({'user_id': user_id})
    flash('User deleted successfully', 'success')
    return redirect(url_for('admin_panel'))

# Create admin user if doesn't exist
def create_admin():
    admin = users_collection.find_one({'username': 'admin'})
    if not admin:
        admin_data = {
            'username': 'admin',
            'email': 'admin@fakenews.com',
            'password': generate_password_hash('admin123'),
            'is_approved': True,
            'is_admin': True,
            'created_at': datetime.utcnow()
        }
        users_collection.insert_one(admin_data)
        print("Admin user created - Username: admin, Password: admin123")

if __name__ == '__main__':
    create_admin()
    app.run(debug=True)


