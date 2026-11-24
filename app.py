"""
app.py — Media Forensics Flask Application Entry Point
=======================================================
This is the main application file. It:
  - Creates and configures the Flask app instance
  - Defines URL routes for every page of the application
  - Configures the uploads folder for user-submitted media
  - Runs the development server when executed directly

Run with:  python app.py

Route map
---------
  GET  /                   → Landing page (index.html)
  GET  /health             → JSON health-check response
  GET  /dashboard          → Main dashboard overview
  GET  /image-analysis     → Image analysis page  [not yet implemented]
  GET  /video-analysis     → Video analysis page  [not yet implemented]
  GET  /forensic-evidence  → Forensic evidence page  [not yet implemented]
  GET  /authentication     → Media authentication page  [not yet implemented]
  GET  /reports            → Reports & history page  [not yet implemented]
  GET  /settings           → Settings page  [not yet implemented]
"""

import os
from flask import Flask, render_template, jsonify

# ---------------------------------------------------------------------------
# App Configuration
# ---------------------------------------------------------------------------

app = Flask(__name__)

# Directory where uploaded media files will be temporarily stored.
# os.path.join ensures the path is correct on every operating system.
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# Ensure the uploads directory exists when the app starts.
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    """
    Homepage / landing page.
    Renders the main marketing page (templates/index.html).
    """
    return render_template("index.html")


@app.route("/health")
def health():
    """
    Health-check route.
    Returns a simple JSON response so external tools (or the frontend)
    can confirm the backend server is reachable and running.

    Example response:
        { "status": "ok", "message": "Media Forensics backend is running." }
    """
    return jsonify({
        "status": "ok",
        "message": "Media Forensics backend is running."
    })


@app.route("/dashboard")
def dashboard():
    """
    Main application dashboard.
    Shows an overview of analyses, stats, and quick-access actions.
    All statistics are zero-valued until the analysis engine is integrated.
    """
    # Stats dict — all zeros until real data is available from a database.
    # In a future sprint these values will be queried from SQLite.
    stats = {
        "total_analyses":   0,
        "images_analyzed":  0,
        "videos_analyzed":  0,
        "pending_analyses": 0,
    }
    # Empty list — will be populated from the database in a future sprint.
    recent_analyses = []

    return render_template(
        "dashboard.html",
        stats=stats,
        recent_analyses=recent_analyses,
        active_page="dashboard",
    )


# ---------------------------------------------------------------------------
# Stub routes — sidebar navigation targets
# Each renders a minimal "coming soon" message via dashboard.html with a
# different active_page value. Full pages will be built in later sprints.
# ---------------------------------------------------------------------------

@app.route("/image-analysis")
def image_analysis():
    """Image Analysis page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="image-analysis",
    )


@app.route("/video-analysis")
def video_analysis():
    """Video Analysis page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="video-analysis",
    )


@app.route("/forensic-evidence")
def forensic_evidence():
    """Forensic Evidence page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="forensic-evidence",
    )


@app.route("/authentication")
def authentication():
    """Media Authentication page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="authentication",
    )


@app.route("/reports")
def reports():
    """Reports & History page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="reports",
    )


@app.route("/settings")
def settings():
    """Settings page — not yet implemented."""
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="settings",
    )


# ---------------------------------------------------------------------------
# Entry Point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    # debug=True enables auto-reload on code changes and detailed error pages.
    # NEVER use debug=True in a production deployment.
    app.run(debug=True)

