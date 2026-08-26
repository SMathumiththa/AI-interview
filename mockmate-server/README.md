# MockMate email verification server

This local server sends a six-digit verification code during user registration.

## Configure real email delivery

1. Copy `.env.example` to `.env`.
2. Fill in SMTP values. For Gmail, enable 2-Step Verification and create a Google App Password. Use the App Password as `SMTP_PASS`, not your normal Gmail password.
3. Start the server:

```powershell
npm run dev
```

The API runs at `http://127.0.0.1:3001`. The user app proxies `/api` requests to it.

The user app must also be running:

```powershell
Set-Location ..\mockmate
npm run dev -- --host 127.0.0.1
```

Registration now sends a six-digit code to the submitted email, and the account is created only after the code is verified. Codes expire after 10 minutes and are kept in memory for this demo; production should store them in a database or cache.
