# Voyago Lite - Technical Overview

## Project Purpose
Voyago Lite is a **dataset-driven, non-AI travel planner**. Its core purpose is to demonstrate how deterministic algorithms, structured data processing, and interactive 3D elements can create a premium user experience without relying on "black box" AI models.

## Core Technologies

### 1. SQLite3 & Cursor (Persistent Storage)
Instead of a heavy ORM like SQLAlchemy, this project uses raw SQL via Python's `sqlite3` module.
*   **Why?** To demonstrate direct database control and lightweight efficiency.
*   **Usage**:
    *   `cursor.execute()`: Used for all `INSERT`, `SELECT`, and `UPDATE` operations.
    *   `cursor.executemany()`: Used for bulk importing the travel dataset efficiently.
    *   **Schema**: Relational tables for `Users`, `Trips`, `ItineraryItems`, and `Expenses`.

### 2. Pandas & NumPy (Data Engine)
The "brain" of the application is not a neural network, but the Pandas and NumPy libraries.
*   **Pandas**:
    *   Loads the CSV data (`pd.read_csv`).
    *   Filters destinations based on user input (City, Type, Budget).
    *   Generates HTML tables for emails (`df.to_html`).
*   **NumPy**:
    *   **Vectorized Calculations**: Computes `utility_score` and `estimated_cost` for hundreds of places instantly.
    *   **Formula**:
        ```python
        utility_score = (
            0.5 * (normalized_rating / 5.0) +
            0.3 * (min(1, budget / (estimated_cost + 1))) +
            0.2 * (1 / (1 + np.log1p(time_needed_to_visit_hrs)))
        )
        ```
    *   This deterministic scoring ensures transparent and reproducible recommendations.

### 3. Three.js (Interactive 3D)
*   Replaces static images with interactive GLTF models.
*   **React Three Fiber**: Bridges React state with the 3D canvas (e.g., triggering animations on form events).

## Data Flow
1.  **Import**: `scripts/import_dataset.py` reads CSV -> Cleans with Pandas -> Saves to SQLite.
2.  **Recommend**: API reads SQLite -> Pandas DataFrame -> NumPy Scoring -> JSON Response.
3.  **Plan**: User selects places -> Greedy Algorithm allocates time slots -> Itinerary saved to DB.
