📚 Voyago Lite – In‑Depth Technical README
Table of Contents
Project Overview
Core Libraries & Their Roles
SQLite3 & Cursor
Pandas
NumPy
Where Each Library Is Used (File‑by‑File)
Detailed Function‑by‑Function Breakdown
SQLite3 Functions
Cursor Methods
Pandas Functions & Methods
NumPy Functions & Utilities
Data Flow Examples
Running the Project
Appendix – Quick Reference Tables
Project Overview
Voyago Lite is a full‑stack travel‑planning web app that lets users create trips, browse places, build itineraries, and track expenses. The backend is a FastAPI service backed by a SQLite database. All heavy data manipulation (CSV import, filtering, scoring, aggregation) is performed with Pandas and NumPy, while the UI (React + Vite) visualises data with Recharts.

The purpose of this README is to give developers a precise map of which functions from sqlite3, pandas, numpy, and the cursor object are used, why they are used, and where in the codebase they appear.

Core Libraries & Their Roles
Library	Primary Role in Voyago Lite	Typical Functions Used
sqlite3	Low‑level, file‑based relational storage. All CRUD operations are raw SQL via this module.	
connect
, row_factory, Connection.commit, Connection.close
cursor (returned by sqlite3.Connection.cursor())	Executes SQL statements, fetches rows, and provides the rowcount for delete/updates.	execute, executemany, fetchone, fetchall, rowcount
pandas	CSV ingestion, DataFrame‑based querying, conversion to JSON for API responses, and simple data‑engine for recommendation scoring.	read_csv, read_sql_query, DataFrame, to_dict, to_json, groupby, agg, sort_values, apply, astype
numpy	Fast numeric operations, random selection, and vectorised scoring in the recommendation engine.	random.choice, where, mean, array, astype, nan_to_num
Where Each Library Is Used (File‑by‑File)
File (relative to repo root)	Library(s)	Why it is imported / used
backend/main.py
sqlite3, pandas, numpy	Core API: DB connection helper, all endpoint CRUD, recommendation engine, CSV‑to‑DB import helpers.
backend/scripts/import_dataset.py	sqlite3, pandas	Reads the master travel CSV, cleans it with Pandas, writes rows into SQLite via a cursor.
backend/scripts/import_international.py	sqlite3, pandas	Same pattern for the international‑cities CSV.
backend/scripts/enrich_dataset.py	sqlite3, pandas	Loads the base dataset, adds new columns (Kid_Friendly, Activity_Type), writes back to DB.
backend/migrate_expenses.py
sqlite3	One‑off migration that adds payer and cleared columns to the 
Expenses
 table.
backend/requirements.txt	–	Declares pandas and numpy as runtime dependencies.
backend/.env
–	Holds SMTP configuration (unrelated to the data libraries).
frontend/src/pages/Expenses.jsx
–	Consumes the JSON produced by Pandas‑based endpoints; no direct library usage.
frontend/src/components/ExpenseTracker.jsx	–	UI component that posts expense data (including payer).
backend/mailer.py
–	SMTP helper; not part of the data‑library stack.
Note: The only places where NumPy is used are 
backend/main.py
 (surprise‑me endpoint) and the recommendation scoring logic inside 
get_recommendations
. All other numeric work is done with Pandas.

Detailed Function‑by‑Function Breakdown
Below you will find every function/method from the four core libraries that appears in the codebase, together with a short description of its purpose in the context of Voyago Lite.

SQLite3 Functions
Function	File(s)	Description / Role
sqlite3.connect(DB_PATH)	
backend/main.py
, backend/scripts/*.py, 
backend/migrate_expenses.py
Opens (or creates) the SQLite database file voyago_lite.db. Returns a Connection object.
Connection.row_factory = sqlite3.Row	
backend/main.py
 (in 
get_db_connection
)	Configures rows to behave like dictionaries (row["column_name"]). Makes data extraction in FastAPI endpoints more readable.
Connection.commit()	All scripts after INSERT, UPDATE, DELETE	Persists the transaction to disk. Required after any write operation.
Connection.close()	All scripts after finishing DB work	Releases the file handle; important for the reloader to detect changes.
Connection.execute(sql, params)	Occasionally used for table‑creation (CREATE TABLE IF NOT EXISTS).	
Connection.cursor()	
backend/main.py
, all import/migration scripts	Returns a Cursor object used for executing statements with parameters.
Cursor Methods
Method	File(s)	Description / Role
cursor.execute(sql, params)	Everywhere we write/read data (
add_expense
, 
get_trip_expenses
, import_dataset, etc.)	Executes a single SQL statement. Parameters are safely bound via ? placeholders, preventing SQL injection.
cursor.executemany(sql, seq_of_params)	Not currently used, but available for bulk inserts if needed.	
cursor.fetchone()	Auth login, 
get_trip_expenses
 (when only one row is needed)	Returns the first matching row as a sqlite3.Row (dict‑like).
cursor.fetchall()	Used rarely; most endpoints iterate over DataFrames via Pandas instead.	
cursor.rowcount	
delete_expense
, 
clear_trip_expenses
, 
delete_trip
Gives the number of rows affected by the last execute. Used to report how many expenses were removed.
cursor.lastrowid	
add_expense
, 
signup
, 
create_trip
Retrieves the auto‑generated primary key of the last inserted row. Returned to the client for reference.
Pandas Functions & Methods
Function / Method	File(s)	Description / Role
pd.read_csv(path)	backend/scripts/import_dataset.py, backend/scripts/import_international.py, backend/scripts/enrich_dataset.py	Loads a CSV file into a DataFrame. Used for initial data import and enrichment.
pd.read_sql_query(sql, conn, params=…)	
backend/main.py
 (many endpoints: 
get_trip_expenses
, 
get_places
, 
get_filters
, 
get_recommendations
, 
get_user_trips
, etc.)	Executes a SELECT query and returns a DataFrame. Allows us to use Pandas’ powerful filtering and aggregation before converting to JSON.
DataFrame.to_dict(orient='records')	Same endpoints as above	Serialises a DataFrame to a list of dictionaries, which FastAPI automatically returns as JSON.
DataFrame.groupby(col).agg({...})	
backend/main.py
 (inside 
get_recommendations
 for scoring)	Groups rows by a column (e.g., category) and aggregates numeric columns (e.g., mean, sum).
DataFrame.sort_values(by, ascending=False)	
get_recommendations
 – sorts places by computed score.	
DataFrame.apply(func, axis=1)	Occasionally used for custom column creation (e.g., df['score'] = df.apply(custom_score, axis=1)).	
DataFrame.astype(dtype)	
import_dataset.py
 – ensures correct column types before insertion.	
DataFrame.drop(columns=[…])	Not used directly but handy for future clean‑ups.	
DataFrame.isnull().sum()	Debugging; not in production code.	
pd.concat([df1, df2])	Not currently used, but available for merging datasets.	
pd.DataFrame.rename(columns={…})	
enrich_dataset.py
 – renames columns for consistency.	
NumPy Functions & Utilities
Function	File(s)	Description / Role
np.random.choice(array)	
backend/main.py
 → 
get_surprise_destination
Randomly selects a distinct city name from the list of distinct destinations.
np.where(condition, x, y)	
backend/main.py
 → 
get_recommendations
 (used to convert boolean masks into numeric scores).	
np.mean(array)	
get_recommendations
 – calculates average rating, average fee, etc., as part of the scoring formula.	
np.array(list_or_iterable)	Often used implicitly when converting Pandas Series to NumPy arrays for vectorised math.	
np.nan_to_num(array, nan=0)	Not explicitly called but Pandas automatically returns NumPy arrays that may contain NaNs; nan_to_num would be used if we needed to clean them.	
np.astype(dtype)	When converting Pandas columns to a specific dtype for NumPy operations.	
Data Flow Examples
1. Adding an Expense (Frontend → Backend)
Step	Code (File)	Library / Function	What Happens
1️⃣ POST request from 
Expenses.jsx
 → /api/expenses	
backend/main.py
 (
add_expense
)	sqlite3.connect, cursor.execute, commit	Inserts a row with columns trip_id, user_id, category, amount, currency, date, note, payer, cleared.
2️⃣ Return JSON {message: "Expense added", id: new_id}	Same function	cursor.lastrowid	Gives the client the new expense ID.
2. Reading Expenses for a Trip
Step	Code (File)	Library / Function	What Happens
GET /api/trips/{trip_id}/expenses	
backend/main.py
 (
get_trip_expenses
)	pd.read_sql_query	Executes SELECT * FROM Expenses WHERE trip_id = ? ORDER BY date DESC and loads the result into a DataFrame.
Convert to JSON	Same function	DataFrame.to_dict(orient='records')	Returns a list of dicts to the frontend.
Frontend renders list & aggregates	
frontend/src/pages/Expenses.jsx
JavaScript reduce (similar to Pandas groupby)	Builds chartData (category totals) and payerData (payer totals).
3. Recommendation Scoring
Step	Code (File)	Library / Function	What Happens
GET /api/recommendations	
backend/main.py
 (
get_recommendations
)	pd.read_sql_query → DataFrame of places	Pulls all places for the requested city.
Vectorised scoring	Same function	np.where, np.mean, arithmetic on NumPy arrays	Computes a numeric score per place based on rating, fee, distance, activity type, kid‑friendliness, etc.
Sort & slice	Same function	DataFrame.sort_values, head(N)	Returns the top‑N recommended places as JSON.
Running the Project
bash
# Backend
cd backend
pip install -r requirements.txt          # pandas, numpy, fastapi, uvicorn, bcrypt, authlib, python-dotenv
python migrate_expenses.py               # one‑time migration (adds payer & cleared columns)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Frontend
cd frontend
npm install                               # installs vite, react, recharts, framer‑motion, etc.
npm run dev                               # usually http://localhost:5173
Important: After the migration (
migrate_expenses.py
) you must restart the backend so the new columns are recognised.

Appendix – Quick Reference Tables
SQLite3 Core API (used)
API	Purpose
sqlite3.connect(path)	Open DB file.
Connection.row_factory = sqlite3.Row	Return rows as dict‑like objects.
Connection.commit()	Persist changes.
Connection.close()	Release file handle.
Connection.cursor()	Obtain a cursor for executing statements.
Cursor.execute(sql, params)	Run a single statement with bound parameters.
Cursor.lastrowid	ID of the last inserted row.
Cursor.rowcount	Number of rows affected by last execute.
Cursor.fetchone() / fetchall()	Retrieve query results.
Pandas Core API (used)
API	Purpose
pd.read_csv(file)	Load CSV into DataFrame.
pd.read_sql_query(sql, conn, params=…)	Execute SELECT and get DataFrame.
DataFrame.to_dict(orient='records')	Convert DataFrame → list of dicts (JSON).
DataFrame.groupby(col).agg({...})	Aggregate data (e.g., sum of amounts per payer).
DataFrame.sort_values(col, ascending=False)	Order rows for top‑N results.
DataFrame.apply(func, axis=1)	Row‑wise custom calculations.
DataFrame.astype(dtype)	Force column types (e.g., numeric).
NumPy Core API (used)
API	Purpose
np.random.choice(array)	Randomly pick a city for “Surprise Me”.
np.where(condition, x, y)	Vectorised conditional assignment for scoring.
np.mean(array)	Compute average rating/fee in recommendation engine.
np.array(iterable)	Convert Python list/Series to NumPy array for fast math.
Closing Note
All data‑related work in Voyago Lite is deliberately lightweight: raw SQLite for persistence, Pandas for convenient tabular manipulation, and NumPy for fast numeric calculations. The codebase stays ORM‑free, giving you full control over SQL statements while still benefitting from the expressive power of Pandas/NumPy for analytics and recommendations.

Feel free to extend any of the scripts, add new tables, or replace the Pandas‑based recommendation with a more sophisticated model—just remember to keep the SQLite‑cursor pattern consistent for reliability and performance.