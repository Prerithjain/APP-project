from fastapi import FastAPI, HTTPException, Depends, Response, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3
import pandas as pd
import numpy as np
import bcrypt
import os
import json
from datetime import datetime
from mailer import send_itinerary_email

app = FastAPI(title="Voyago Lite API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "voyago_lite.db"

# --- Database Helper ---
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# --- Models ---
class UserSignup(BaseModel):
    full_name: str
    email: str
    password: str
    confirm_password: str

class UserLogin(BaseModel):
    email: str
    password: str

class RecommendationRequest(BaseModel):
    destination: str
    categories: List[str]
    significance: List[str]
    budget: float
    num_days: int
    preferences: List[str]

class TripCreate(BaseModel):
    user_id: int
    origin: str
    destination: str
    categories: List[str]
    num_days: int
    budget: float
    travel_mode: str
    selected_places: List[str] = [] # List of place names
    start_date: str
    end_date: str

class ExpenseCreate(BaseModel):
    trip_id: int
    user_id: int
    category: str
    amount: float
    currency: str
    date: str
    note: str

# --- Auth Endpoints ---

@app.post("/api/auth/signup")
def signup(user: UserSignup):
    if user.password != user.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    
    hashed = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt())
    
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO Users (full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (user.full_name, user.email, hashed.decode('utf-8'), datetime.utcnow().isoformat())
        )
        conn.commit()
        user_id = cur.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
    conn.close()
    
    # Send welcome email (mock or real if configured)
    send_itinerary_email(user.email, "Welcome to Voyago Lite", "<h1>Welcome!</h1><p>Thanks for joining Voyago Lite.</p>")
    
    return {"message": "User created successfully", "user_id": user_id}

@app.post("/api/auth/login")
def login(user: UserLogin, response: Response):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM Users WHERE email = ?", (user.email,))
    row = cur.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(user.password.encode('utf-8'), row['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Set session cookie (simple implementation)
    response.set_cookie(key="session_user", value=str(row['id']), httponly=True, samesite='lax')
    
    return {"message": "Login successful", "user": {"id": row['id'], "full_name": row['full_name'], "email": row['email']}}

@app.post("/api/auth/logout")
def logout(response: Response):
    response.delete_cookie("session_user")
    return {"message": "Logged out"}

# --- Data & Recommendations ---

@app.get("/api/filters")
def get_filters():
    conn = get_db_connection()
    # Get unique values for filters
    df = pd.read_sql_query("SELECT DISTINCT City, State, Type, Significance, Best_Time_to_visit FROM TravelDatasetImported", conn)
    conn.close()
    
    return {
        "cities": sorted(df['City'].dropna().unique().tolist()),
        "states": sorted(df['State'].dropna().unique().tolist()),
        "types": sorted(df['Type'].dropna().unique().tolist()),
        "significance": sorted(df['Significance'].dropna().unique().tolist()),
        "best_times": sorted(df['Best_Time_to_visit'].dropna().unique().tolist())
    }

@app.post("/api/recommendations")
def get_recommendations(req: RecommendationRequest):
    conn = get_db_connection()
    df = pd.read_sql_query("SELECT * FROM TravelDatasetImported", conn)
    conn.close()
    
    # 1. Filter by Destination (City or State)
    # Check if destination matches City or State
    mask = (df['City'].str.lower() == req.destination.lower()) | (df['State'].str.lower() == req.destination.lower())
    filtered = df[mask].copy()
    
    if filtered.empty:
        # Fallback: if no exact match, try partial match or return top rated overall
        filtered = df.copy()
    
    # 2. Filter by Categories (Type)
    if req.categories:
        filtered = filtered[filtered['Type'].isin(req.categories)]
        
    # 3. Filter by Significance
    if req.significance:
        filtered = filtered[filtered['Significance'].isin(req.significance)]
        
    if filtered.empty:
        return {"recommendations": []}

    # 4. Compute Cost Estimate
    # travel_mode_factor not passed in recommendation req, assuming average 1.0 for ranking
    travel_mode_factor = 1.0 
    
    # cost_estimate = Entrance_Fee_INR * (1 + 0.2 * (1 - normalized_rating/5)) * travel_mode_factor
    filtered['cost_estimate'] = filtered['Entrance_Fee_INR'] * (1 + 0.2 * (1 - filtered['Google_review_rating']/5.0)) * travel_mode_factor
    
    # day_multiplier = min(1.0, num_days / 3)
    day_multiplier = min(1.0, req.num_days / 3.0)
    
    filtered['estimated_cost'] = np.round(filtered['cost_estimate'] * day_multiplier, 2)
    
    # 5. Compute Utility Score
    # utility_score = (
    #   0.5 * (normalized_rating / 5.0) +
    #   0.3 * (min(1, budget / (estimated_cost + 1)) ) +
    #   0.2 * (1 / (1 + np.log1p(time_needed_to_visit_hrs)))
    # )
    
    # Ensure numeric types
    filtered['Google_review_rating'] = pd.to_numeric(filtered['Google_review_rating'])
    filtered['time_needed_to_visit_hrs'] = pd.to_numeric(filtered['time_needed_to_visit_hrs'])
    
    # Normalize rating 0-5
    min_r = filtered['Google_review_rating'].min()
    max_r = filtered['Google_review_rating'].max()
    if max_r > min_r:
        filtered['normalized_rating'] = (filtered['Google_review_rating'] - min_r) / (max_r - min_r) * 5.0
    else:
        filtered['normalized_rating'] = 5.0

    filtered['utility_score'] = (
        0.5 * (filtered['normalized_rating'] / 5.0) +
        0.3 * (np.minimum(1, req.budget / (filtered['estimated_cost'] + 1))) +
        0.2 * (1 / (1 + np.log1p(filtered['time_needed_to_visit_hrs'])))
    )
    
    # Sort and return top 15
    top_n = filtered.sort_values(by='utility_score', ascending=False).head(15)
    
    return {"recommendations": top_n.to_dict(orient='records')}

# --- Trip Builder ---

@app.post("/api/trips/create")
def create_trip(trip: TripCreate):
    conn = get_db_connection()
    df = pd.read_sql_query("SELECT * FROM TravelDatasetImported", conn)
    
    # 1. Select Places
    if trip.selected_places:
        selected_df = df[df['Name'].isin(trip.selected_places)].copy()
    else:
        # Use recommendation logic if no places selected
        # (Simplified reuse of logic above or call internal function)
        # For now, let's assume user selects places or we pick top 5 from destination
        mask = (df['City'].str.lower() == trip.destination.lower()) | (df['State'].str.lower() == trip.destination.lower())
        selected_df = df[mask].sort_values(by='Google_review_rating', ascending=False).head(5).copy()

    if selected_df.empty:
        conn.close()
        raise HTTPException(status_code=400, detail="No places found for this trip")

    # 2. Greedy Fill Algorithm for Itinerary
    # Sort by rating (proxy for utility here if not computed)
    selected_df = selected_df.sort_values(by='Google_review_rating', ascending=False)
    
    itinerary_items = []
    current_day = 1
    day_time_used = 0
    MAX_HOURS_PER_DAY = 8
    
    # Travel mode factor
    mode_map = {'flight': 1.4, 'train': 1.0, 'road': 0.9, 'bus': 0.8, 'car': 1.2}
    t_factor = mode_map.get(trip.travel_mode.lower(), 1.0)
    
    total_est_cost = 0
    
    for _, place in selected_df.iterrows():
        duration = float(place['time_needed_to_visit_hrs'])
        if duration <= 0: duration = 1.0
        
        if day_time_used + duration > MAX_HOURS_PER_DAY:
            current_day += 1
            day_time_used = 0
            
        if current_day > trip.num_days:
            break # Trip full
            
        # Time arithmetic (Start 9:00 AM)
        start_hour = 9 + day_time_used
        end_hour = start_hour + duration
        
        start_time = f"{int(start_hour):02d}:{(start_hour%1)*60:02.0f}"
        end_time = f"{int(end_hour):02d}:{(end_hour%1)*60:02.0f}"
        
        # Cost
        fee = float(place['Entrance_Fee_INR'])
        rating = float(place['Google_review_rating'])
        # Cost formula
        cost = fee * (1 + 0.2 * (1 - rating/5.0)) * t_factor
        total_est_cost += cost
        
        itinerary_items.append({
            "day": current_day,
            "place_name": place['Name'],
            "start_time": start_time,
            "end_time": end_time,
            "notes": f"Type: {place['Type']}",
            "estimated_cost": round(cost, 2)
        })
        
        day_time_used += duration

    # Transit estimate
    transit_estimate = 500 * t_factor * trip.num_days # Base 500 INR per day transit
    total_trip_cost = total_est_cost + transit_estimate
    
    # 3. Save to DB
    cur = conn.cursor()
    
    # Generate HTML table
    itinerary_df = pd.DataFrame(itinerary_items)
    html_table = itinerary_df.to_html(classes='table table-sm', index=False)
    
    # Insert with start_date and end_date
    cur.execute("""
        INSERT INTO Trips (user_id, origin, destination, category, num_days, budget, travel_mode, itinerary_html, total_cost, created_at, start_date, end_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (trip.user_id, trip.origin, trip.destination, ",".join(trip.categories), trip.num_days, trip.budget, trip.travel_mode, html_table, total_trip_cost, datetime.utcnow().isoformat(), trip.start_date, trip.end_date))
    
    trip_id = cur.lastrowid
    
    # Save Items
    for item in itinerary_items:
        cur.execute("""
            INSERT INTO ItineraryItems (trip_id, day, place_name, start_time, end_time, notes, estimated_cost)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (trip_id, item['day'], item['place_name'], item['start_time'], item['end_time'], item['notes'], item['estimated_cost']))
        
    conn.commit()
    
    # Get User Email
    cur.execute("SELECT email FROM Users WHERE id = ?", (trip.user_id,))
    user_row = cur.fetchone()
    if user_row:
        email_body = f"""
        <h2>Trip Confirmed: {trip.destination}</h2>
        <p><strong>Dates:</strong> {trip.start_date} to {trip.end_date} ({trip.num_days} days)</p>
        <p><strong>Budget:</strong> ₹{trip.budget}</p>
        <p><strong>Total Estimated Cost:</strong> ₹{total_trip_cost:.2f}</p>
        <hr>
        <h3>Your Itinerary</h3>
        {html_table}
        <br>
        <p>Safe Travels!</p>
        """
        send_itinerary_email(user_row['email'], f"Your Trip to {trip.destination}", email_body)
    
    conn.close()
    
    return {
        "trip_id": trip_id,
        "total_cost": total_trip_cost,
        "itinerary": itinerary_items,
        "html": html_table
    }

@app.get("/api/trips/user/{user_id}")
def get_user_trips(user_id: int):
    conn = get_db_connection()
    trips = pd.read_sql_query("SELECT * FROM Trips WHERE user_id = ?", conn, params=(user_id,))
    conn.close()
    return trips.to_dict(orient='records')

@app.delete("/api/trips/{trip_id}")
def delete_trip(trip_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    
    # Get trip details for email before deleting
    cur.execute("SELECT * FROM Trips WHERE id = ?", (trip_id,))
    trip = cur.fetchone()
    
    if not trip:
        conn.close()
        raise HTTPException(status_code=404, detail="Trip not found")
        
    # Delete expenses and items first (foreign keys)
    cur.execute("DELETE FROM Expenses WHERE trip_id = ?", (trip_id,))
    cur.execute("DELETE FROM ItineraryItems WHERE trip_id = ?", (trip_id,))
    cur.execute("DELETE FROM Trips WHERE id = ?", (trip_id,))
    conn.commit()
    
    # Send cancellation email
    cur.execute("SELECT email FROM Users WHERE id = ?", (trip['user_id'],))
    user = cur.fetchone()
    if user:
        send_itinerary_email(
            user['email'],
            f"Trip Cancelled: {trip['destination']}",
            f"<p>Your trip to {trip['destination']} has been successfully deleted.</p>"
        )
        
    conn.close()
    return {"message": "Trip deleted successfully"}

@app.get("/api/places")
def get_places(city: str):
    conn = get_db_connection()
    # Fetch all places for the city, sorted by rating by default
    df = pd.read_sql_query("SELECT * FROM TravelDatasetImported WHERE City = ? COLLATE NOCASE", conn, params=(city,))
    conn.close()
    
    if df.empty:
        return []
        
    # Clean up data for frontend
    df['Google_review_rating'] = pd.to_numeric(df['Google_review_rating'], errors='coerce').fillna(0)
    df['Entrance_Fee_INR'] = pd.to_numeric(df['Entrance_Fee_INR'], errors='coerce').fillna(0)
    df['time_needed_to_visit_hrs'] = pd.to_numeric(df['time_needed_to_visit_hrs'], errors='coerce').fillna(1)
    
    return df.to_dict(orient='records')

# --- Expenses ---

@app.post("/api/expenses")
def add_expense(exp: ExpenseCreate):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Expenses (trip_id, user_id, category, amount, currency, date, note)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (exp.trip_id, exp.user_id, exp.category, exp.amount, exp.currency, exp.date, exp.note))
    conn.commit()
    conn.close()
    return {"message": "Expense added"}

@app.get("/api/expenses/trip/{trip_id}")
def get_expenses(trip_id: int):
    conn = get_db_connection()
    exps = pd.read_sql_query("SELECT * FROM Expenses WHERE trip_id = ?", conn, params=(trip_id,))
    conn.close()
    return exps.to_dict(orient='records')

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
