import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from sqlalchemy import text

from app.core.config import get_settings, resolve_secrets

# Fail fast, before anything else is imported: in production the app refuses to start
# without independent JWT_SECRET and NEWSLETTER_CONFIRMATION_SECRET values.
resolve_secrets(get_settings())

from app.routes.contact_routes import router as contact_router  # noqa: E402
from app.routes.project_routes import router as project_router
from app.routes.metrics_routes import router as metrics_router
from app.routes.playground_routes import router as playground_router
from app.routes.auth_routes import router as auth_router
from app.routes.newsletter_routes import router as newsletter_router
from app.routes.analytics_routes import router as analytics_router
from app.routes.notification_routes import router as notification_router
from app.routes.admin_newsletter_routes import router as admin_newsletter_router
from app.routes.case_study_routes import admin_router as case_study_admin_router
from app.routes.case_study_routes import public_router as case_study_public_router
from app.routes.webhook_routes import router as webhook_router

from app.database.connection import Base, engine, SessionLocal, DATABASE_URL, check_database
from app.models.contact_model import Contact  # noqa: F401
from app.models.project_model import Project  # noqa: F401
from app.models.user_model import User  # noqa: F401
from app.models.newsletter_model import (  # noqa: F401
    CaseStudy,
    MediaAsset,
    NewsletterCampaign,
    NewsletterEmailEvent,
    NewsletterSubscriber,
    NewsletterWebhookEvent,
)
from app.database.migrations import run_migrations
from app.models.admin_log_model import AdminLog  # noqa: F401
from app.models.trusted_device_model import TrustedDevice  # noqa: F401
from app.models.analytics_model import Analytics  # noqa: F401
from app.services.auth_service import hash_password

logging.basicConfig(level=logging.INFO)

settings = get_settings()

DB_STATE = {"ready": False, "error": None}


def init_database() -> bool:
    """
    Create tables, apply column patches and seed the admin user.
    Safe to call repeatedly: it runs at startup and again from /health/db
    until the database is reachable, so a database that comes back later
    (or a newly set DATABASE_URL) starts working without code changes.
    """
    status_check = check_database()
    if not status_check["ok"]:
        # check_database() already logged the full reason; never log DATABASE_URL.
        DB_STATE.update(ready=False, error=status_check["error"])
        return False

    try:
        Base.metadata.create_all(bind=engine)
        if not DATABASE_URL.startswith("sqlite"):
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45)"))
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'Unknown'"))
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'new'"))
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS notification_status VARCHAR(50) DEFAULT 'pending'"))
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS notification_error TEXT"))
                conn.execute(text("ALTER TABLE contacts ADD COLUMN IF NOT EXISTS inquiry_type VARCHAR(50)"))
                conn.commit()
        # Additive column patches for tables that already exist (never drops anything).
        run_migrations(engine)
    except Exception as e:
        DB_STATE.update(ready=False, error=f"Schema setup failed: {type(e).__name__}: {str(e)[:200]}")
        logging.exception("Database schema setup failed")
        return False

    db = SessionLocal()
    try:
        # Only seeds when there are no users at all; existing accounts and
        # passwords are never touched.
        if db.query(User).count() == 0:
            admin_password = settings.ADMIN_PASSWORD
            if not admin_password:
                logging.warning(
                    "No users exist and ADMIN_PASSWORD is not set; skipping initial admin creation."
                )
            else:
                admin_email = settings.ADMIN_EMAIL if settings.ADMIN_EMAIL != "admin@example.com" else "meetchetanpura9@gmail.com"
                db.add(User(
                    name=settings.ADMIN_NAME if settings.ADMIN_NAME != "Portfolio Admin" else "Meet Chetanpura",
                    email=admin_email.lower().strip(),
                    hashed_password=hash_password(admin_password),
                    role="admin",
                ))
                db.commit()
                logging.info("Initial admin account created.")
    except Exception as e:
        db.rollback()
        logging.error("Failed to create initial admin account (%s)", type(e).__name__)
    finally:
        db.close()

    DB_STATE.update(ready=True, error=None)
    logging.info("Database ready.")
    return True


init_database()

# 4. Instantiate FastAPI
app = FastAPI(
    title="AI Portfolio API",
    description="Backend for Chetanpura Meet — AI & Data Science portfolio",
    version="1.0.0",
)

# Store settings in app state for access across routes
app.state.settings = settings

allow_origins = settings.cors_origins
allow_credentials = bool(allow_origins and allow_origins != ["*"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routes
app.include_router(contact_router)
app.include_router(project_router)
app.include_router(metrics_router)
app.include_router(playground_router)
app.include_router(auth_router)
app.include_router(newsletter_router)
app.include_router(analytics_router)
app.include_router(notification_router)
app.include_router(admin_newsletter_router)
app.include_router(case_study_admin_router)
app.include_router(case_study_public_router)
app.include_router(webhook_router)

@app.get("/health")
def health():
    return {"status": "ok", "database": "connected" if DB_STATE["ready"] else "disconnected"}


@app.get("/health/db", summary="Database connection check")
def health_db():
    """
    Runs SELECT 1 on the shared engine. 200 when connected, 503 otherwise.
    If the database was down at startup and is reachable now, this also
    finishes the deferred schema setup. Failure details go to the server log only.
    """
    connected = check_database()["ok"]
    if connected and not DB_STATE["ready"]:
        connected = init_database()
    if not connected:
        DB_STATE["ready"] = False
        return JSONResponse(
            status_code=503,
            content={
                "status": "error",
                "database": "disconnected",
                "message": "Database temporarily unavailable",
            },
        )
    return {"status": "ok", "database": "connected"}


@app.get("/", response_class=HTMLResponse)
def home():
    """Browser-friendly landing page (API is JSON at /health, /docs)."""
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>AI Portfolio API</title>
      <style>
        body { font-family: system-ui, sans-serif; background: #0A0A0F; color: #e5e5e5;
               display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
        .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
                border-radius: 16px; padding: 2rem; max-width: 420px; backdrop-filter: blur(12px); }
        h1 { margin: 0 0 0.5rem; font-size: 1.5rem; color: #a78bfa; }
        p { color: #9ca3af; font-size: 0.95rem; line-height: 1.5; }
        a { color: #c4b5fd; text-decoration: none; }
        a:hover { text-decoration: underline; }
        ul { padding-left: 1.2rem; margin-top: 1rem; }
        li { margin: 0.5rem 0; }
        .ok { color: #34d399; font-weight: 600; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>AI Portfolio API</h1>
        <p class="ok">Server is running</p>
        <ul>
          <li><a href="/docs">Interactive API docs (/docs)</a></li>
          <li><a href="/health">Health check (/health)</a></li>
          <li><a href="/redoc">ReDoc (/redoc)</a></li>
        </ul>
        <p style="margin-top:1.5rem;font-size:0.85rem;">
          Your React app runs separately — usually
          <a href="http://localhost:5173">localhost:5173</a>
        </p>
      </div>
    </body>
    </html>
    """
