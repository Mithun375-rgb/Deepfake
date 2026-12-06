"""
app.py — Media Forensics Flask Application Entry Point
=======================================================
This is the main application file. It:
  - Creates and configures the Flask app instance
  - Defines URL routes for every page of the application
  - Configures secure image upload and validation using Pillow
  - Runs the development server when executed directly

Run with:  python app.py

Route map
---------
  GET  /                   → Landing page (index.html)
  GET  /health             → JSON health-check response
  GET  /dashboard          → Main dashboard overview
  GET  /image-analysis     → Image upload & validation interface
  POST /upload-image       → Validate and save uploaded PNG/JPEG image
  GET  /video-analysis     → Video analysis page  [not yet implemented]
  GET  /forensic-evidence  → Forensic evidence page  [not yet implemented]
  GET  /authentication     → Media authentication page  [not yet implemented]
  GET  /reports            → Reports & history page  [not yet implemented]
  GET  /settings           → Settings page  [not yet implemented]
"""

import io
import os
import uuid
import warnings
from flask import Flask, render_template, jsonify, request
from PIL import Image, UnidentifiedImageError
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.utils import secure_filename

# ---------------------------------------------------------------------------
# App Configuration
# ---------------------------------------------------------------------------

app = Flask(__name__)

# Directory where uploaded media files will be temporarily stored.
# os.path.join ensures the path is correct on every operating system.
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_PIL_FORMATS = {"PNG", "JPEG"}

# Dimension & pixel safeguards against decompression bombs.
MAX_IMAGE_PIXELS = 25_000_000   # 25 megapixels
MAX_IMAGE_DIMENSION = 10_000    # max width or height in pixels

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = MAX_IMAGE_SIZE_BYTES

# Configure Pillow's global decompression bomb limit as an extra safety layer.
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

# Ensure the uploads directory exists when the app starts.
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ---------------------------------------------------------------------------
# Upload Validation Helpers
# ---------------------------------------------------------------------------

def _build_safe_filename(original_filename, pil_format):
    """
    Create a collision-free, sanitized filename with a UUID prefix and
    an extension matching the Pillow-verified image format.
    """
    stem = os.path.splitext(original_filename or "")[0]
    safe_stem = secure_filename(stem) or "image"
    # Keep stem reasonably short so combined filename never hits OS path limits.
    safe_stem = safe_stem[:60]
    verified_ext = "png" if pil_format == "PNG" else "jpg"
    return f"{uuid.uuid4().hex}_{safe_stem}.{verified_ext}"


def validate_image_bytes(raw_bytes):
    """
    Validate raw image bytes with Pillow before writing anything to disk.

    Checks:
      1. Non-empty payload within the 10 MB limit.
      2. Actual format is PNG or JPEG (not a renamed non-image or other format).
      3. Dimensions and total pixels are within safe limits (anti-bomb).
      4. Full structural verify() and pixel decode load() succeed.

    Returns:
      tuple: (pil_format, width, height)

    Raises:
      ValueError: With a safe, user-facing message (no internal paths/details).
    """
    if not raw_bytes:
        raise ValueError("The uploaded file is empty.")

    if len(raw_bytes) > MAX_IMAGE_SIZE_BYTES:
        raise ValueError("File exceeds the maximum allowed size of 10 MB.")

    # Treat Pillow's DecompressionBombWarning as an error during validation.
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)

        try:
            # First pass: read headers, check dimensions & format, run verify().
            with Image.open(io.BytesIO(raw_bytes)) as img:
                pil_format = img.format
                width, height = img.size

                if pil_format not in ALLOWED_PIL_FORMATS:
                    raise ValueError(
                        "Unsupported image format. Only valid PNG and JPEG images are accepted."
                    )

                if width <= 0 or height <= 0:
                    raise ValueError("Invalid image dimensions.")

                if (
                    width > MAX_IMAGE_DIMENSION
                    or height > MAX_IMAGE_DIMENSION
                    or (width * height) > MAX_IMAGE_PIXELS
                ):
                    raise ValueError(
                        f"Image dimensions ({width}x{height}) exceed the maximum allowed limit."
                    )

                img.verify()

            # Second pass: verify() invalidates the image object; reopen and load()
            # to decode pixel data and catch truncated or corrupted bodies.
            with Image.open(io.BytesIO(raw_bytes)) as img_decoded:
                img_decoded.load()

        except ValueError:
            raise
        except (Image.DecompressionBombError, Image.DecompressionBombWarning):
            raise ValueError(
                "Image exceeds safe pixel limits and was rejected for security reasons."
            )
        except UnidentifiedImageError:
            raise ValueError(
                "File content is not a valid image. Only PNG and JPEG images are accepted."
            )
        except (OSError, SyntaxError, EOFError):
            raise ValueError(
                "The image file appears to be corrupted or unreadable."
            )

    return pil_format, width, height


# ---------------------------------------------------------------------------
# Error Handlers
# ---------------------------------------------------------------------------

@app.errorhandler(413)
@app.errorhandler(RequestEntityTooLarge)
def handle_file_too_large(_error):
    """Return a clean JSON error when an upload exceeds MAX_CONTENT_LENGTH."""
    return jsonify({
        "status": "error",
        "message": "File is too large. Maximum allowed upload size is 10 MB."
    }), 413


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
# Image Analysis & Upload Routes
# ---------------------------------------------------------------------------

@app.route("/image-analysis")
def image_analysis():
    """
    Image Analysis page.
    Renders the image upload and validation interface inside the dashboard shell.
    """
    return render_template(
        "dashboard.html",
        stats={"total_analyses": 0, "images_analyzed": 0,
               "videos_analyzed": 0, "pending_analyses": 0},
        recent_analyses=[],
        active_page="image-analysis",
        max_upload_mb=MAX_IMAGE_SIZE_BYTES // (1024 * 1024),
    )


@app.route("/upload-image", methods=["POST"])
def upload_image():
    """
    Validate and securely store an uploaded PNG or JPEG image.
    Returns structured JSON with HTTP 201 on success or 4xx/5xx on failure.
    Failed uploads never leave partial or invalid files in uploads/.
    """
    if "image" not in request.files:
        return jsonify({
            "status": "error",
            "message": "No image file was provided in the request."
        }), 400

    uploaded_file = request.files["image"]
    if not uploaded_file or not uploaded_file.filename or not uploaded_file.filename.strip():
        return jsonify({
            "status": "error",
            "message": "No file selected. Please choose a PNG or JPEG image."
        }), 400

    # Read up to MAX_IMAGE_SIZE_BYTES + 1 bytes so oversized payloads fail cleanly.
    uploaded_file.stream.seek(0)
    raw_bytes = uploaded_file.read(MAX_IMAGE_SIZE_BYTES + 1)

    if len(raw_bytes) > MAX_IMAGE_SIZE_BYTES:
        return jsonify({
            "status": "error",
            "message": "File is too large. Maximum allowed upload size is 10 MB."
        }), 413

    try:
        pil_format, width, height = validate_image_bytes(raw_bytes)
    except ValueError as err:
        message = str(err)
        if (
            "Unsupported image format" in message
            or "File content is not a valid image" in message
        ):
            status_code = 415
        else:
            status_code = 400
        return jsonify({
            "status": "error",
            "message": message
        }), status_code

    safe_filename = _build_safe_filename(uploaded_file.filename, pil_format)
    destination = os.path.join(app.config["UPLOAD_FOLDER"], safe_filename)

    try:
        with open(destination, "wb") as out_file:
            out_file.write(raw_bytes)
    except OSError:
        if os.path.exists(destination):
            try:
                os.remove(destination)
            except OSError:
                pass
        return jsonify({
            "status": "error",
            "message": "Unable to save the uploaded image. Please try again."
        }), 500

    return jsonify({
        "status": "success",
        "message": (
            "Image uploaded and validated successfully. "
            "AI deepfake detection is not yet integrated."
        ),
        "file": {
            "saved_filename": safe_filename,
            "original_filename": secure_filename(uploaded_file.filename) or safe_filename,
            "format": pil_format,
            "width": width,
            "height": height,
            "size_bytes": len(raw_bytes),
        },
    }), 201


# ---------------------------------------------------------------------------
# Stub routes — sidebar navigation targets
# Each renders a minimal "coming soon" message via dashboard.html with a
# different active_page value. Full pages will be built in later sprints.
# ---------------------------------------------------------------------------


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

