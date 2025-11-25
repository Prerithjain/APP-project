# 📘 Voyago Lite – Comprehensive Technical Report
# 📘 Voyago Lite – Complete Project Report & Technical Architecture

## 1. Executive Summary
**Project Name:** Voyago Lite  
**Type:** Full-Stack Web Application (Travel Planner)  
**Goal:** To provide a seamless, data-driven platform for users to plan trips, discover destinations, build itineraries, and track expenses collaboratively.

**Voyago Lite** distinguishes itself by combining a modern, responsive frontend with a lightweight yet powerful backend. Unlike traditional apps that rely on heavy database abstractions, Voyago Lite leverages the raw power of **Python's data science stack (Pandas, NumPy)** for logic and **SQLite3** for persistence. This results in a highly performant, easy-to-deploy application that handles complex data tasks (like recommendation scoring and expense analytics) with minimal overhead.

---

## 2. System Architecture

The application follows a **Client-Server Architecture** with a RESTful API interface.

### 2.1. High-Level Diagram
```mermaid
graph TD
    User[User / Browser] <-->|HTTP/JSON| Frontend[React + Vite Frontend]
    Frontend <-->|REST API| Backend[FastAPI Backend]
    Backend <-->|Raw SQL| DB[(SQLite3 Database)]
    Backend <-->|DataFrames| DataEngine[Pandas & NumPy]
    Backend -->|SMTP| Email[Email Server (Gmail/Outlook)]
```

### 2.2. Component Breakdown

#### **A. Frontend (The Client)**
- **Technology:** React 18, Vite, JavaScript (ES6+).
- **Styling:** Vanilla CSS with a custom design system (Variables, Flexbox/Grid) + Tailwind-like utility classes.
- **State Management:** React `useState`, `useEffect`, `useContext`.
- **Routing:** `react-router-dom` for client-side navigation.
- **Visualization:** `recharts` for interactive expense charts.
- **Maps:** `react-map-gl` (Mapbox) for geospatial visualization.
- **Key Pages:**
    - `Dashboard`: Main hub, city selection, "Surprise Me" feature.
    - `TripPlanner`: Place discovery, filtering, map view.
    - `TripDetails`: Itinerary management, checklist.
    - `Expenses`: Expense tracking, payer breakdown, charts.

#### **B. Backend (The Server)**
- **Technology:** Python 3.10+, FastAPI.
- **Server:** Uvicorn (ASGI server).
- **API Design:** RESTful endpoints returning JSON.
- **Security:**
    - **CORS:** Configured to allow frontend requests.
    - **Authentication:** Session-based (HttpOnly cookies) + Google OAuth (Authlib).
    - **Password Hashing:** Bcrypt for secure storage.

#### **C. Data Layer (Persistence & Logic)**
- **Database:** SQLite3 (`voyago_lite.db`). A serverless, file-based SQL database.
- **Data Processing:**
    - **Pandas:** Used as the primary "Data Engine" for reading/writing DB data, filtering, and formatting JSON responses.
    - **NumPy:** Used for vectorised calculations (scoring algorithms) and random sampling.

---

## 3. Detailed Technical Implementation

This section details the specific implementation of core features, highlighting the usage of Python libraries.

### 3.1. Database Schema (SQLite3)
The database consists of relational tables managed via raw SQL.

*   **`Users`**: Stores user credentials (`id`, `email`, `password_hash`, `full_name`).
*   **`Trips`**: Stores trip metadata (`id`, `user_id`, `destination`, `budget`, `dates`).
*   **`Expenses`**: Tracks spending (`id`, `trip_id`, `amount`, `category`, `payer`, `cleared`, `date`).
*   **`TravelDatasetImported`**: A read-only table containing thousands of places with metadata (ratings, fees, type), imported from CSV.
*   **`ChecklistItems`**: Stores todo items for trips.

### 3.2. Core Python Libraries: In-Depth Analysis

#### **A. SQLite3 & Cursor (The Persistence Layer)**
We deliberately avoid ORMs (Object-Relational Mappers) to maintain full control over SQL execution and performance.

*   **Connection Management**:
    *   `sqlite3.connect(DB_PATH)`: Establishes the link to the file.
    *   `conn.row_factory = sqlite3.Row`: **Critical** setting that allows accessing columns by name (e.g., `row['email']`) instead of index, bridging SQL and Python dictionaries.
*   **The Cursor Object**:
    *   Acts as the execution handle.
    *   `cursor.execute(sql, params)`: Runs SQL. We **strictly** use parameterized queries (`?` placeholders) to prevent SQL injection.
    *   `cursor.lastrowid`: Used immediately after an `INSERT` to get the new record's ID (e.g., when creating a new Trip).
    *   `cursor.rowcount`: Used after `DELETE` or `UPDATE` to confirm how many rows were affected.

#### **B. Pandas (The Data Engine)**
Pandas is not just for data science here; it is the **backbone of the API's read operations**.

*   **Reading Data**:
    *   `pd.read_sql_query(sql, conn)`: Replaces complex cursor iteration. It fetches data directly into a DataFrame.
    *   *Benefit*: We can instantly apply filters, sorts, and transformations in Python memory, which is often faster and more expressive than complex SQL for this scale.
*   **Data Transformation**:
    *   `df.to_dict(orient='records')`: The magic method that converts a DataFrame directly into a JSON-serializable list of dictionaries for the API response.
    *   `df.to_html()`: Used in `mailer.py` to generate professional HTML tables for emails automatically.
*   **ETL (Extract, Transform, Load)**:
    *   Scripts like `import_dataset.py` use `pd.read_csv()` to ingest raw data, clean it (e.g., stripping whitespace), and load it into SQLite.

#### **C. NumPy (The Calculation Engine)**
NumPy provides high-performance numeric operations, essential for the recommendation system.

*   **Vectorised Scoring**:
    *   In `get_recommendations`, we don't loop through places. We use `np.where()` to apply scoring logic to *entire columns* at once.
    *   *Example*: `df['score'] += np.where(df['rating'] > 4.5, 10, 0)` adds 10 points to all highly-rated places instantly.
*   **Randomness**:
    *   `np.random.choice()`: Used in the "Surprise Me" feature to pick a random destination efficiently from the dataset.

---

## 4. Feature Implementation Details

### 4.1. Expense Tracking Module
*   **Frontend**: React form captures `amount`, `category`, `payer`, etc.
*   **Backend**:
    *   `POST /api/expenses`: Receives data, uses `cursor.execute` to `INSERT` into `Expenses`.
    *   `GET /api/expenses`: Uses `pd.read_sql_query` to fetch history.
    *   `PATCH /api/expenses/{id}`: Dynamically builds an `UPDATE` SQL statement based on provided fields (e.g., marking as `cleared`).
*   **Analytics**: The frontend calculates totals using JavaScript `reduce` (mirroring Pandas `groupby`) to power the Pie and Bar charts.

### 4.2. Recommendation Engine
*   **Logic**: Deterministic scoring algorithm.
*   **Process**:
    1.  Fetch all places for a city into a DataFrame.
    2.  Apply filters (Budget, Kid Friendly) using Pandas boolean indexing.
    3.  Calculate a "Score" column using NumPy vector operations based on user preferences (e.g., "Nature", "Architecture").
    4.  Sort by `Score` (`df.sort_values`) and return the top results.

### 4.3. Email Notifications
*   **Trigger**: Trip creation.
*   **Implementation**: `backend/mailer.py`.
*   **Tech**: `smtplib` for transmission.
*   **Innovation**: Accepts a Pandas DataFrame of the itinerary/expenses and renders it as an HTML table using `df.to_html()`, ensuring emails are always beautifully formatted.

---

## 5. Project Structure & File Map

```text
voyago-lite/
├── backend/
│   ├── main.py                 # Core API application (FastAPI)
│   ├── mailer.py               # Email utility (SMTP + Pandas HTML)
│   ├── migrate_expenses.py     # DB Migration script (SQLite3)
│   ├── requirements.txt        # Python dependencies
│   ├── voyago_lite.db          # SQLite Database file
│   └── scripts/
│       ├── import_dataset.py   # ETL script (CSV -> SQLite)
│       └── ...
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx   # Main search & surprise me
│   │   │   ├── Expenses.jsx    # Expense tracking & charts
│   │   │   ├── TripPlanner.jsx # Map & list view of places
│   │   │   └── ...
│   │   ├── components/         # Reusable UI components
│   │   └── ...
│   └── package.json            # JS dependencies
└── README_FINAL.md             # This report
```

---

## 6. Conclusion
Voyago Lite is a testament to the power of combining a lightweight, file-based database (**SQLite3**) with powerful data analysis libraries (**Pandas/NumPy**) in a web context. This architecture minimizes complexity while maximizing capability, allowing for features like real-time recommendation scoring and complex expense analytics without the need for a heavy enterprise database server. The result is a fast, portable, and feature-rich travel planning platform.








## 1. Executive Summary
Voyago Lite is a modern, full-stack travel planning application designed to simplify trip organization. It combines a robust Python backend (FastAPI) with a dynamic React frontend to offer features like:
- **Smart Destination Recommendations**: Using a deterministic scoring algorithm powered by Pandas and NumPy.
- **Trip Management**: Creating, viewing, and deleting trips with custom dates and budgets.
- **Expense Tracking**: A detailed ledger for trip expenses, including payer tracking and settlement status, visualized with charts.
- **Interactive Maps**: Mapbox integration for exploring destinations.
- **Email Notifications**: Automated itinerary emails using SMTP.

The core philosophy of the backend is **"Lightweight Power"**: avoiding heavy ORMs (like SQLAlchemy) in favor of raw **SQLite3** for persistence, while leveraging **Pandas** and **NumPy** for data processing and analytics. This report details the technical implementation, with a specific focus on how these Python libraries are utilized.

---

## 2. Architecture Overview

### Backend (`backend/`)
- **Framework**: FastAPI (high-performance, async).
- **Database**: SQLite3 (file-based relational DB).
- **Data Engine**: Pandas & NumPy (ETL, filtering, scoring).
- **Authentication**: Authlib (Google OAuth) + Session Cookies.

### Frontend (`frontend/`)
- **Framework**: React + Vite.
- **Styling**: Vanilla CSS + Tailwind-like utility classes.
- **Visualization**: Recharts (Pie/Bar charts) + Framer Motion (animations).

---

## 3. Deep Dive: Core Python Libraries

This section provides an in-depth analysis of how `sqlite3`, `cursor`, `pandas`, and `numpy` are used across the codebase.

### 3.1. SQLite3 & Cursor (The Persistence Layer)
**Role**: Direct interaction with the database. We use the standard library `sqlite3` module to execute raw SQL queries. This provides maximum control and performance without the overhead of an ORM.

#### Key Functions & Usage:

| Function / Object | File Location | Detailed Functionality |
|-------------------|---------------|------------------------|
| **`sqlite3.connect(DB_PATH)`** | `backend/main.py` | Establishes a connection to the `voyago_lite.db` file. This is the entry point for all DB operations. |
| **`conn.row_factory = sqlite3.Row`** | `backend/main.py` | **Crucial Configuration**: This transforms retrieved rows from tuples (e.g., `(1, 'Paris')`) into dictionary-like objects (e.g., `row['city']`). This makes the data immediately compatible with Pydantic models and JSON responses. |
| **`conn.cursor()`** | `backend/main.py`, Scripts | Creates a **Cursor** object, which acts as the "handle" or "pointer" to execute SQL commands and traverse results. |
| **`cursor.execute(sql, params)`** | All Endpoints | Executes a single SQL statement. <br>**Security Note**: We *always* use parameterized queries (e.g., `WHERE id = ?`) to prevent SQL Injection. |
| **`cursor.fetchone()`** | `login`, `get_trip` | Retrieves a single row from the result set. Used when we expect a unique result (e.g., finding a user by email). |
| **`cursor.fetchall()`** | Scripts | Retrieves all remaining rows. Used in migration scripts to verify data. |
| **`cursor.lastrowid`** | `add_expense`, `create_trip` | Returns the primary key (`id`) of the row just inserted. This is essential for returning the new object's ID to the frontend immediately after creation. |
| **`cursor.rowcount`** | `delete_expense`, `update_expense` | Returns the number of rows affected by an `UPDATE` or `DELETE` operation. Used to verify if the operation actually changed anything (e.g., "Deleted 1 expense"). |
| **`conn.commit()`** | All Write Operations | Saves changes to the database file. Without this, `INSERT/UPDATE/DELETE` operations are lost when the connection closes. |

#### Code Example (`backend/main.py`):
```python
def add_expense(exp):
    conn = get_db_connection()
    cur = conn.cursor()  # Create Cursor
    # Execute Raw SQL with Parameters
    cur.execute("""
        INSERT INTO Expenses (trip_id, category, amount, payer)
        VALUES (?, ?, ?, ?)
    """, (exp.trip_id, exp.category, exp.amount, exp.payer))
    conn.commit()        # Save Changes
    new_id = cur.lastrowid # Get New ID
    conn.close()
    return {"id": new_id}
```

---

### 3.2. Pandas (The Data Engine)
**Role**: Handling tabular data. Pandas is used as a high-level interface for reading from the database, performing complex filtering/aggregations, and formatting data for the API.

#### Key Functions & Usage:

| Function / Method | File Location | Detailed Functionality |
|-------------------|---------------|------------------------|
| **`pd.read_sql_query(sql, conn)`** | `backend/main.py` | **The Workhorse**: Executes a SQL `SELECT` statement and loads the result directly into a Pandas **DataFrame**. This is significantly easier than iterating over a cursor for complex queries. |
| **`pd.read_csv(filepath)`** | `import_dataset.py` | Reads the raw travel dataset (CSV) into a DataFrame for cleaning before insertion into the DB. |
| **`df.to_dict(orient='records')`** | All GET Endpoints | Converts the DataFrame into a list of dictionaries (JSON-compatible). This is how we send data to the React frontend. |
| **`df.fillna(value)`** | `get_recommendations` | Replaces missing values (NaN) with defaults (e.g., 0 or empty string) to prevent API errors. |
| **`df.to_html()`** | `backend/mailer.py` | **New Feature**: Converts a DataFrame of expenses directly into an HTML table string, which is then embedded in email bodies. |
| **`df.groupby()`** | `get_recommendations` | Used in the scoring algorithm to aggregate data (though often implicit in our vector operations). |

#### Code Example (`backend/main.py`):
```python
@app.get("/api/trips/{trip_id}/expenses")
def get_trip_expenses(trip_id: int):
    conn = get_db_connection()
    # Load DB data directly into DataFrame
    df = pd.read_sql_query("SELECT * FROM Expenses WHERE trip_id = ?", conn, params=(trip_id,))
    conn.close()
    # Convert to JSON
    return df.to_dict(orient='records')
```

---

### 3.3. NumPy (The Calculation Engine)
**Role**: High-performance numeric operations. NumPy is used for vectorised calculations in the recommendation engine and for random selection.

#### Key Functions & Usage:

| Function | File Location | Detailed Functionality |
|----------|---------------|------------------------|
| **`np.random.choice(array)`** | `get_surprise_destination` | Efficiently selects a random element from a list/array. Used for the "Surprise Me" feature. |
| **`np.where(condition, x, y)`** | `get_recommendations` | **Vectorised Logic**: Acts like an Excel `IF` statement for entire columns. Used to assign scores based on conditions (e.g., `IF rating > 4.5 THEN score += 10 ELSE score += 0`). |
| **`np.mean()`** | `get_recommendations` | Calculates averages (e.g., average rating of filtered places) for meta-analysis. |
| **`np.array()`** | Implicit | Underlying structure for Pandas columns, enabling fast arithmetic operations. |

#### Code Example (`backend/main.py` - Recommendation Logic):
```python
# Vectorised Scoring with NumPy/Pandas
# If place is 'Nature', add 10 points. Else add 0.
df['score'] += np.where(df['Type'] == 'Nature', 10, 0)

# If rating > 4.5, add 5 points.
df['score'] += np.where(df['Google_review_rating'] > 4.5, 5, 0)
```

---

## 4. File-by-File Implementation Guide

### `backend/main.py`
The heart of the application.
- **Imports**: `sqlite3`, `pandas`, `numpy`.
- **Functionality**:
    - Defines API endpoints (`@app.get`, `@app.post`).
    - Manages DB connections (`get_db_connection`).
    - Implements the recommendation algorithm using Pandas/NumPy.
    - Handles expense tracking logic (CRUD).

### `backend/mailer.py`
Handles email delivery.
- **Imports**: `smtplib`, `pandas`.
- **Functionality**:
    - `send_itinerary_email`: Accepts a recipient, subject, and data.
    - Uses `pd.DataFrame.to_html()` to render expense tables beautifully in emails.

### `backend/scripts/import_dataset.py`
ETL (Extract, Transform, Load) script.
- **Imports**: `pandas`, `sqlite3`.
- **Functionality**:
    - Reads `expanded_travel_dataset.csv` using Pandas.
    - Cleans column names (stripping whitespace).
    - Inserts data into the `TravelDatasetImported` table using `sqlite3`.

### `backend/migrate_expenses.py`
Database migration utility.
- **Imports**: `sqlite3`.
- **Functionality**:
    - Adds new columns (`payer`, `cleared`) to the existing `Expenses` table using raw SQL `ALTER TABLE` commands.

---

## 5. Basic Python Concepts Used

Beyond the libraries, the project demonstrates solid Python fundamentals:

1.  **List Comprehensions**: Used for concise data transformation.
    *   *Example*: `[place['name'] for place in places]`
2.  **Context Managers (`with` statement)**: implicitly used in some file operations, though we explicitly manage DB connections with `try...finally` logic in dependencies (or manual close).
3.  **Type Hinting**: Used in Pydantic models (`class TripCreate(BaseModel)`) to enforce data validation (e.g., `amount: float`).
4.  **Exception Handling**: `try...except` blocks in `mailer.py` and DB operations to handle errors gracefully without crashing the server.
5.  **Environment Variables**: Using `os.getenv` and `dotenv` to securely manage secrets like API keys and DB passwords.

---

## 6. Conclusion
Voyago Lite demonstrates how a powerful, data-driven application can be built with a minimalist stack. By avoiding complex ORMs and leveraging the raw power of **SQLite3**, **Pandas**, and **NumPy**, the application achieves high performance, easy maintainability, and a transparent data flow. This "report-style" architecture ensures that every database interaction and data transformation is explicit and optimized.
