# 📧 EMAIL SETUP GUIDE - Fix "No Email Received" Issue

## ⚠️ **PROBLEM: Emails Not Being Sent**

The email functionality is **NOT configured**. You need to set up SMTP credentials.

---

## 🔧 **HOW TO FIX**

### **Option 1: Use Gmail (Recommended)**

1. **Go to your Gmail account**
2. **Enable 2-Factor Authentication** (if not already enabled)
   - Go to: https://myaccount.google.com/security
   - Enable "2-Step Verification"

3. **Create an App Password**
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Click "Generate"
   - **Copy the 16-character password** (e.g., `abcd efgh ijkl mnop`)

4. **Update `backend/.env` file:**
   ```env
   SMTP_SERVER=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_actual_email@gmail.com
   SMTP_PASSWORD=abcdefghijklmnop
   ```
   *(Replace with your actual email and the app password)*

5. **Restart the backend server:**
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart:
   python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

---

### **Option 2: Use Other Email Providers**

#### **Outlook/Hotmail:**
```env
SMTP_SERVER=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your_email@outlook.com
SMTP_PASSWORD=your_password
```

#### **Yahoo:**
```env
SMTP_SERVER=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_USER=your_email@yahoo.com
SMTP_PASSWORD=your_app_password
```

---

## 🧪 **TEST IF IT'S WORKING**

1. Create a trip in the app
2. Check the **backend terminal** for:
   ```
   Email sent to your_email@gmail.com
   ```
   OR
   ```
   Failed to send email: [error message]
   ```

3. Check your **spam folder** if you don't see the email in inbox

---

## 🚨 **COMMON ERRORS**

### Error: "Username and Password not accepted"
- **Solution:** Use an **App Password**, not your regular password
- Gmail requires App Passwords when 2FA is enabled

### Error: "SMTPAuthenticationError"
- **Solution:** 
  - Enable "Less secure app access" (not recommended)
  - OR use App Password (recommended)

### Error: "Connection refused"
- **Solution:** Check if SMTP_PORT is correct (587 for TLS, 465 for SSL)

---

## 📝 **CURRENT STATUS**

- ❌ Email is **NOT configured** (using placeholder values)
- ❌ Trips will be created but **NO emails will be sent**
- ✅ Once you add real credentials, emails will work automatically

---

## 🎯 **QUICK FIX (5 minutes)**

1. Open `backend/.env`
2. Replace these lines:
   ```env
   SMTP_USER=your_email@gmail.com
   SMTP_PASSWORD=your_app_password_here
   ```
   With your actual Gmail and App Password

3. Restart backend server

4. Test by creating a trip!

---

**That's it! Your emails will start working.** 📧✨
