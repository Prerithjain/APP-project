# Email Setup Guide (Free)

Voyago Lite uses SMTP to send itinerary emails. You can use a standard Gmail account for free "spamming" (sending automated emails) by using an **App Password**.

## Step 1: Create a Google App Password

1.  Go to your [Google Account Security Settings](https://myaccount.google.com/security).
2.  Enable **2-Step Verification** if it isn't already.
3.  Search for "App passwords" in the search bar at the top or find it under the 2-Step Verification section.
4.  Create a new App Password:
    *   **App name**: `Voyago Lite`
5.  Copy the 16-character password generated (e.g., `abcd efgh ijkl mnop`).

## Step 2: Configure Environment Variables

1.  Open the `.env` file in the `voyago-lite` root directory (create it if it doesn't exist, using `.env.example` as a template).
2.  Update the SMTP settings:

```env
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_16_char_app_password
```

## Step 3: Test

1.  Run the backend: `uvicorn main:app --reload`
2.  Create a trip in the frontend.
3.  Check your email (and spam folder) for the itinerary.

**Note**: Google has daily sending limits (approx. 500 emails/day for free accounts), which is sufficient for testing and lite usage.
