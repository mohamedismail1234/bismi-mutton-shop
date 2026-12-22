# BISMI MUTTON SHOP — Node.js WhatsApp Cloud API Backend

This backend sends **silent, automatic WhatsApp order notifications** (no clicking Send inside WhatsApp) using the official **Meta WhatsApp Cloud API**, while keeping your Meta access token strictly on the server.

## 1. Set Up Meta WhatsApp Cloud API (Free Test Tier Available)

1. Go to [Meta for Developers](https://developers.facebook.com/) and sign in with your Facebook / Business account.
2. Click **Create App** → choose **Business** → enter an app name (e.g., `BISMI Mutton Notifications`).
3. Inside the app dashboard, find **WhatsApp** and click **Set up**.
4. Open **WhatsApp → API Setup**:
   - Copy your **Phone Number ID** → `WHATSAPP_PHONE_NUMBER_ID`
   - Copy the **Temporary Access Token** for quick testing → `WHATSAPP_ACCESS_TOKEN`
   - Add your customer test phone number under **To → Manage phone number list** (verify via OTP) while using Meta's test number.
5. **For Production (Permanent Token + Your Own Number)**:
   - Open **Business Settings → Users → System Users** → add an Admin System User → **Generate New Token** with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.
   - Add and verify your shop's business WhatsApp number in **WhatsApp → API Setup**.

## 2. Create the Approved Message Template (`bismi_order_update`)

Outside the 24-hour customer-initiated service window, Meta requires a **Template Message**.

In **WhatsApp Manager → Message Templates → Create Template**:
- **Category**: `Utility`
- **Name**: `bismi_order_update`
- **Language**: `English (US)` (`en_US`)
- **Body**:
  ```text
  Hello {{1}},
  Your BISMI MUTTON SHOP booking *{{2}}* is now *{{3}}*.
  Pickup: {{4}}
  Amount: {{5}}
  For help, call 8012222008. Thank you!
  ```
- Add sample values for `{{1}}`–`{{5}}` (e.g. `Karthik`, `BMS-261222-1234`, `Confirmed`, `2026-12-23 (7:30 AM – 9:00 AM)`, `₹880 (Confirmed)`) and submit for approval (usually approved within minutes).

*(While testing immediately with a number that recently messaged your test number, you can set `WHATSAPP_MODE=text`.)*

## 3. Configure & Run Locally

```bash
cd server
npm install
cp .env.example .env
```

Generate a strong random `SERVER_TOKEN_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `server/.env` and fill in:
- `ADMIN_USERNAME` and a **strong** `ADMIN_PASSWORD`
- `SERVER_TOKEN_SECRET`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_ACCESS_TOKEN`
- `ALLOWED_ORIGINS` (your frontend domain(s), comma-separated, no trailing slash)

Start the server:

```bash
npm start
```

Verify health:

```bash
curl http://localhost:5050/api/health
```

## 4. Connect the React Frontend

Copy the root `.env.example` to `.env` in the **main project folder** and set:

```env
VITE_API_BASE_URL=http://localhost:5050
```

*(In production, set this to your deployed backend URL, e.g. `https://api.yourdomain.com`, in Hostinger **Environment variables** before rebuilding.)*

- **No Meta secrets ever go into the frontend.**
- When `VITE_API_BASE_URL` is set, `/admin` signs in via `POST /api/admin/login`, receives a 12-hour HMAC-signed Bearer token, and automatically sends silent WhatsApp notifications via `POST /api/whatsapp/send-order-notification` whenever an order is marked `Confirmed`, `Ready for Pickup`, `Completed`, or `Cancelled`.
- If the backend is unreachable or returns an error, the Admin Panel gracefully falls back to the one-click WhatsApp confirmation modal so you can still notify the customer immediately.

## 5. Deploy the Backend

Deploy the `server/` folder to any Node.js 20+ host:
- **Hostinger** (separate Node.js app subdomain like `api.yourdomain.com` with root directory `server`, start command `npm start`, and all `.env` keys added in **Environment variables**), **or**
- **Render** / **Railway** / **Fly.io** (pointing to `server/`, setting the same `.env` variables).

Then update `ALLOWED_ORIGINS` on the backend to include your live frontend URL (`https://decent-floralwhite-tiger-64.hostingersite.com`), and set `VITE_API_BASE_URL` on your frontend build.

## 6. Optional Delivery Status Webhook

In **Meta Developers → WhatsApp → Configuration → Webhook**:
- **Callback URL**: `https://<your-backend-domain>/api/whatsapp/webhook`
- **Verify Token**: the exact value you set in `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- Subscribe to the **`messages`** field to log `sent`, `delivered`, `read`, and `failed` statuses in your server logs.

## Security Notes

- Never commit `server/.env` or share `WHATSAPP_ACCESS_TOKEN`.
- Always replace the default `ADMIN_PASSWORD` before exposing the backend publicly.
- Never put `WHATSAPP_ACCESS_TOKEN` or `ADMIN_PASSWORD` in any `VITE_*` variable.
