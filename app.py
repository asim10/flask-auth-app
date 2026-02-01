from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from models import db, User
import os

app = Flask(__name__)
# Replace with your actual Postgres URI: 'postgresql://username:password@localhost:5432/dbname'
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://postgres:password@localhost:5432/strangedb'
app.config['SECRET_KEY'] = 'super-secret-key'

db.init_app(app)

with app.app_context():
    db.create_all()

# --- ROUTES ---

@app.after_request
def add_header(response):
    """
    Add headers to both force latest IE rendering engine or chrome frame,
    and also to cache as little as possible.
    """
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/check-unique', methods=['POST'])
def check_unique():
    data = request.json
    field = data.get('field') # 'eid' or 'username'
    value = data.get('value')
    
    if field == 'eid':
        exists = User.query.filter_by(eid=value).first() is not None
    elif field == 'username':
        exists = User.query.filter_by(username=value).first() is not None
    else:
        return jsonify({'error': 'Invalid field'}), 400
        
    return jsonify({'exists': exists})

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        try:
            data = request.form
            new_user = User(
                username=data['username'],
                first_name=data['first_name'],
                last_name=data['last_name'],
                eid=data['eid'],
                email=data['email']
            )
            new_user.set_password(data['password'])
            db.session.add(new_user)
            db.session.commit()
            return redirect(url_for('login'))
        except Exception as e:
            db.session.rollback() # VERY IMPORTANT: reset the session after an error
            return render_template('signup.html', error="Username or EID already taken.")
    return render_template('signup.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    error = None
    if request.method == 'POST':
        user = User.query.filter_by(username=request.form['username']).first()
        if user and user.check_password(request.form['password']):
            session.clear() # Clear any old session data
            session['user_id'] = user.id
            return redirect(url_for('dashboard'))
        error = "Invalid Credentials"
    return render_template('login.html', error=error)

@app.route('/dashboard')
def dashboard():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    # Fetch the actual user from the DB using the session ID
    user = User.query.get(session['user_id'])
    return render_template('dashboard.html', user=user)

@app.route('/logout')
def logout():
    session.clear() # Destroys session
    return redirect(url_for('login'))

if __name__ == '__main__':
    app.run(debug=True)