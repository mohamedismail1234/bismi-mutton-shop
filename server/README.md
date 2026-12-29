# BISMI MUTTON SHOP — Node.js Email Confirmation Backend

This backend sends **automatic order confirmation & status update emails** to customers who provide their optional email address during booking. It works with **Hostinger Email**, **Gmail (App Password)**, **Zoho Mail**, **Brevo**, or any standard SMTP server.

## 1. Choose Your SMTP Provider

### Option A: Hostinger Business Email *(Recommended if you have a domain)*
```env
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=orders@yourdomain.com
SMTP_PASS=your_email_account_password
```

### Option B: Gmail *(Free & Instant Testing)*
1. Enable **2-Step Verification** on your Google account.
2. Go to **Google Account → Security → App passwords** and create a new 16-character App Password.
3. Set in `server\.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=yourname@gmail.com
SMTP_PASS=your_16_char_app_password
```

## 2. Configure & Run Locally

Windows (`cmd.exe`):
```cmd
cd server
npm install
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
notepad .env
```

macOS / Linux:
```bash
cd server
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill in `SERVER_TOKEN_SECRET`, a strong `ADMIN_PASSWORD`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and `ALLOWED_ORIGINS`, then start:

```bash
npm start
```

Verify health: `http://localhost:5050/api/health` → should show `"emailConfigured": true`.

## 3. Connect the React Frontend

In the main project folder `.env` (copy from `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5050
```

*(In production, set this to your deployed HTTPS backend URL before running `npm run build`.)*

- **No SMTP passwords ever enter the frontend bundle.**
- When a customer submits a booking with an optional email address, `POST /api/email/booking-received` sends a **Booking Request Received** email.
- When an admin updates an order status in `/admin` to **`Confirmed`**, **`Ready for Pickup`**, **`Completed`**, or **`Cancelled`**, `POST /api/email/send-order-notification` sends the formatted HTML confirmation email automatically (with a `mailto:` fallback modal if SMTP isn't configured or fails).

## 4. Customer Dashboard API & Persistence

Set `MONGODB_URI` in `server/.env` to persist customers, orders, and support tickets in **MongoDB** (Mongoose models in `server/models.js`). If `MONGODB_URI` is left blank, the server automatically uses a local atomic JSON file at `server/data/db.json` (gitignored) so all endpoints work out of the box.

- **Auth** (password hashed with `crypto.scryptSync`, signed 7-day Bearer token):
  - `POST /api/customer/auth/register`
  - `POST /api/customer/auth/login`
  - `GET /api/customer/auth/me`
- **Protected Customer Endpoints** (identity always derived from verified Bearer token, never from frontend-supplied IDs):
  - `GET /api/customer/profile`
  - `PUT /api/customer/profile`
  - `GET /api/customer/orders` (optional `?status=pending|processing|delivered|cancelled` & `?search=`)
  - `POST /api/customer/orders`
  - `GET /api/customer/orders/:orderId`
  - `PUT /api/customer/orders/:orderId/cancel` (allowed in `Order Placed`, `Order Confirmed`, `Preparing Your Order`)
  - `GET /api/customer/support`
  - `POST /api/customer/support` (also sends an SMTP notification if SMTP is configured)

## Security Notes

- Never commit `server/.env`, `server/data/`, or paste `SMTP_PASS` in chat.
- Always use a strong `ADMIN_PASSWORD` and random `SERVER_TOKEN_SECRET` before deploying publicly.
