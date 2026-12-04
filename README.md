# Gunje Thrinaadh Varma — AI/ML Portfolio

Full-stack personal portfolio built with **FastAPI**, **PostgreSQL**, **SQLAlchemy**, and a modern responsive UI.

## Features

- **PostgreSQL-Backed Projects Showcase**: All existing projects are preserved and seeded automatically into PostgreSQL on startup (including the Movie Recommendation System Behance link, while other legacy projects stay without links).
- **Add New Upcoming Projects**: Unlock **Admin Mode** (`+ Add New Project` or `Admin` in the navbar) to add new projects with:
  - Title, category, tools/technologies, and description
  - Uploaded cover image (persisted in PostgreSQL so images survive cloud redeploys) or external image URL
  - **Deployed Project Prototype Link** (`live_url`) — projects with a live link display a **Live Prototype** badge, and clicking their project image opens the deployed prototype in a new tab
  - Optional GitHub source repository link
- **Edit & Delete Projects**: Manage existing and upcoming projects directly from the UI when signed in as Admin.
- **Database-Backed Contact Form, Inbox & Instant Alerts**: Visitor messages submitted in the **Get In Touch** section are saved in PostgreSQL (`contact_messages`) and automatically notify the admin via **Email (SMTP)**, **Phone SMS/WhatsApp (Twilio)**, and/or **Mobile Push (`ntfy.sh`)**, with live delivery tracking in the Admin **Inbox** modal.

## Enabling Email & Phone Notifications (Optional)

In your local `.env` or Render Dashboard (**Environment** tab), add any of these:

1. **Email Alerts (Gmail SMTP)**:
   - Turn on 2-Step Verification on your Google Account and create an **App Password**.
   - Set `ADMIN_NOTIFY_EMAIL=gunjethrinaadhvarma999@gmail.com`, `SMTP_USER=gunjethrinaadhvarma999@gmail.com`, `SMTP_PASSWORD=<16-char-app-password>`.
2. **Phone SMS / WhatsApp Alerts (Twilio)**:
   - Set `ADMIN_NOTIFY_PHONE=+917660900899`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER`.
3. **Free Phone Push Alerts (`ntfy.sh`)**:
   - Install the `ntfy` app on your phone, subscribe to a secret topic name, and set `NTFY_TOPIC=<your-secret-topic>`.
- **Local Resume Download**: Serves `THRINAADH_VARMA_GUNJE_RESUME.pdf` directly from `/resume` (or any updated PDF uploaded in Admin mode).

## One-Click Deploy on Render (FastAPI + PostgreSQL)

This repository includes a [`render.yaml`](render.yaml) Blueprint that provisions both the **FastAPI Web Service** and a managed **PostgreSQL** database automatically.

1. Open the Render Blueprint deploy link:
   **[Deploy to Render](https://render.com/deploy?repo=https://github.com/thrinaadhvarmagunje/portfolio)**
2. Sign in with GitHub and authorize the `portfolio` repository.
3. Enter your chosen **`ADMIN_PASSWORD`** when prompted and click **Apply**.
4. Once live, Render automatically connects `DATABASE_URL`, creates the PostgreSQL tables, and seeds your existing projects on first boot.

## Running Locally

1. **Ensure PostgreSQL is running** and create the database:
   ```bash
   createdb portfolio_db
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env`:
   ```env
   DATABASE_URL=postgresql+psycopg://localhost:5432/portfolio_db
   ADMIN_PASSWORD=portfolio2026
   SECRET_KEY=change-this-to-a-long-random-secret-key
   ```

3. **Create virtual environment & install dependencies**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

4. **Start the FastAPI server**:
   ```bash
   uvicorn backend.main:app --reload
   ```
   Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.
