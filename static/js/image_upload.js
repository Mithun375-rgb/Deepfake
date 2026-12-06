/**
 * image_upload.js — Media Forensics Image Upload & Validation
 * ============================================================
 * Handles client-side file selection, drag-and-drop, PNG/JPEG validation,
 * image preview (with object URL cleanup), and upload submission to Flask.
 *
 * Pure vanilla JS — no external dependencies.
 */

document.addEventListener("DOMContentLoaded", () => {
  const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
  const ALLOWED_EXTENSIONS = new Set(["png", "jpg", "jpeg"]);
  const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg"]);

  // ── Element References ──────────────────────────────────────────────
  const form = document.getElementById("imageUploadForm");
  const fileInput = document.getElementById("imageFileInput");
  const dropzone = document.getElementById("imageDropzone");
  const selectBtn = document.getElementById("selectImageBtn");
  const uploadBtn = document.getElementById("uploadImageBtn");
  const clearBtn = document.getElementById("clearImageBtn");

  const uploadAlert = document.getElementById("uploadAlert");
  const uploadAlertText = document.getElementById("uploadAlertText");

  const previewStatusBadge = document.getElementById("previewStatusBadge");
  const previewEmptyState = document.getElementById("previewEmptyState");
  const previewStage = document.getElementById("previewStage");
  const previewImg = document.getElementById("imagePreviewImg");

  const metaFileName = document.getElementById("metaFileName");
  const metaFileFormat = document.getElementById("metaFileFormat");
  const metaDimensions = document.getElementById("metaDimensions");
  const metaFileSize = document.getElementById("metaFileSize");

  const uploadReceipt = document.getElementById("uploadReceipt");
  const receiptSavedName = document.getElementById("receiptSavedName");

  if (!form || !fileInput || !dropzone || !previewImg) return;

  const DEFAULT_UPLOAD_BTN_HTML = uploadBtn.innerHTML;

  // ── State ───────────────────────────────────────────────────────────
  let selectedFile = null;
  let activeObjectUrl = null;
  let dragDepth = 0;
  let isUploaded = false;

  // ── Helpers ─────────────────────────────────────────────────────────

  /** Revoke the active object URL if one exists so memory is freed. */
  function revokePreviewUrl() {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  }

  /** Format byte count into human-readable KB / MB string. */
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  /** Extract lowercase extension without leading dot. */
  function getExtension(filename) {
    if (!filename || !filename.includes(".")) return "";
    return filename.split(".").pop().toLowerCase();
  }

  /** Show an inline validation or upload status alert. */
  function showAlert(type, message) {
    uploadAlert.classList.remove("db-alert--error", "db-alert--success", "db-alert--info");
    uploadAlert.classList.add(`db-alert--${type}`);
    uploadAlertText.textContent = message;
    uploadAlert.hidden = false;
  }

  /** Hide the inline alert banner. */
  function clearAlert() {
    uploadAlert.hidden = true;
    uploadAlertText.textContent = "";
    uploadAlert.classList.remove("db-alert--error", "db-alert--success", "db-alert--info");
  }

  /** Reset preview, metadata, receipt, and file state cleanly. */
  function resetSelection({ keepAlert = false } = {}) {
    revokePreviewUrl();
    selectedFile = null;
    isUploaded = false;
    fileInput.value = "";

    previewImg.removeAttribute("src");
    previewStage.hidden = true;
    previewEmptyState.hidden = false;
    uploadReceipt.hidden = true;
    receiptSavedName.textContent = "";

    metaFileName.textContent = "—";
    metaFileName.removeAttribute("title");
    metaFileFormat.textContent = "—";
    metaDimensions.textContent = "—";
    metaFileSize.textContent = "—";

    previewStatusBadge.textContent = "No file";
    uploadBtn.innerHTML = DEFAULT_UPLOAD_BTN_HTML;
    uploadBtn.disabled = true;
    clearBtn.disabled = true;
    dropzone.classList.remove("db-dropzone--error");

    if (!keepAlert) {
      clearAlert();
    }
  }

  /** Validate file on the client before rendering a preview. */
  function validateClientFile(file) {
    if (!file) {
      return "No file selected.";
    }
    if (file.size === 0) {
      return "The selected file is empty (0 bytes).";
    }
    if (file.size > MAX_SIZE_BYTES) {
      return "File exceeds the 10 MB size limit.";
    }

    const ext = getExtension(file.name);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return "Unsupported file type. Only PNG, JPG, and JPEG images are allowed.";
    }

    // If browser supplies a MIME type, verify it matches PNG or JPEG.
    if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      return "Invalid image MIME type. Only PNG and JPEG images are allowed.";
    }

    return null;
  }

  /** Load a selected/dropped file into preview and update controls. */
  function handleFileSelection(file) {
    clearAlert();
    isUploaded = false;
    uploadBtn.innerHTML = DEFAULT_UPLOAD_BTN_HTML;
    uploadReceipt.hidden = true;
    receiptSavedName.textContent = "";

    const errorMessage = validateClientFile(file);
    if (errorMessage) {
      resetSelection({ keepAlert: true });
      dropzone.classList.add("db-dropzone--error");
      showAlert("error", errorMessage);
      return;
    }

    // Revoke any previous preview URL before creating a new one.
    revokePreviewUrl();
    const objectUrl = URL.createObjectURL(file);
    activeObjectUrl = objectUrl;
    selectedFile = file;

    const extLabel = getExtension(file.name).toUpperCase();
    metaFileName.textContent = file.name;
    metaFileName.title = file.name;
    metaFileFormat.textContent = file.type ? `${extLabel} (${file.type})` : extLabel;
    metaDimensions.textContent = "Reading…";
    metaFileSize.textContent = formatFileSize(file.size);

    previewImg.onload = () => {
      // Guard against stale callbacks if selection changed.
      if (activeObjectUrl !== objectUrl) return;
      metaDimensions.textContent = `${previewImg.naturalWidth} × ${previewImg.naturalHeight} px`;
      previewStatusBadge.textContent = "Ready";
      previewEmptyState.hidden = true;
      previewStage.hidden = false;
      uploadBtn.disabled = false;
      clearBtn.disabled = false;
      dropzone.classList.remove("db-dropzone--error");
    };

    previewImg.onerror = () => {
      if (activeObjectUrl !== objectUrl) return;
      resetSelection({ keepAlert: true });
      dropzone.classList.add("db-dropzone--error");
      showAlert(
        "error",
        "Could not decode this file as a valid PNG or JPEG image. It may be corrupted or renamed."
      );
    };

    previewImg.src = objectUrl;
  }

  // ── File Picker Triggers ────────────────────────────────────────────

  selectBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    fileInput.click();
  });

  dropzone.addEventListener("click", () => {
    fileInput.click();
  });

  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files.length > 0) {
      handleFileSelection(fileInput.files[0]);
    }
  });

  clearBtn.addEventListener("click", () => {
    resetSelection();
  });

  // ── Drag-and-Drop Handlers ──────────────────────────────────────────

  dropzone.addEventListener("dragenter", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth += 1;
    dropzone.classList.add("db-dropzone--dragover");
  });

  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    dropzone.classList.add("db-dropzone--dragover");
  });

  dropzone.addEventListener("dragleave", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      dropzone.classList.remove("db-dropzone--dragover");
    }
  });

  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth = 0;
    dropzone.classList.remove("db-dropzone--dragover");

    const files = event.dataTransfer && event.dataTransfer.files;
    if (!files || files.length === 0) {
      showAlert("error", "No file detected in drop action.");
      return;
    }

    handleFileSelection(files[0]);
  });

  // Prevent accidental browser navigation when dropping outside the dropzone.
  window.addEventListener("dragover", (event) => event.preventDefault());
  window.addEventListener("drop", (event) => event.preventDefault());

  // ── Upload Form Submission ──────────────────────────────────────────

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!selectedFile || isUploaded) {
      if (!selectedFile) {
        showAlert("error", "Please select a PNG or JPEG image first.");
      }
      return;
    }

    clearAlert();
    uploadReceipt.hidden = true;
    uploadBtn.disabled = true;
    clearBtn.disabled = true;
    previewStatusBadge.textContent = "Validating…";
    uploadBtn.textContent = "Uploading…";

    const formData = new FormData();
    formData.append("image", selectedFile);

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: formData,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || payload.status !== "success") {
        const message =
          (payload && payload.message) ||
          "Upload failed during server validation. Please check the file and try again.";
        previewStatusBadge.textContent = "Rejected";
        showAlert("error", message);
        return;
      }

      const fileInfo = payload.file || {};
      if (fileInfo.format) {
        metaFileFormat.textContent = fileInfo.format;
      }
      if (fileInfo.width && fileInfo.height) {
        metaDimensions.textContent = `${fileInfo.width} × ${fileInfo.height} px`;
      }
      if (typeof fileInfo.size_bytes === "number") {
        metaFileSize.textContent = formatFileSize(fileInfo.size_bytes);
      }

      receiptSavedName.textContent = fileInfo.saved_filename || "—";
      uploadReceipt.hidden = false;
      previewStatusBadge.textContent = "Validated";
      isUploaded = true;
      showAlert("success", payload.message);
    } catch {
      previewStatusBadge.textContent = "Error";
      showAlert("error", "Network error while uploading image. Please verify the server is running.");
    } finally {
      if (isUploaded) {
        uploadBtn.textContent = "Uploaded";
        uploadBtn.disabled = true;
      } else {
        uploadBtn.innerHTML = DEFAULT_UPLOAD_BTN_HTML;
        uploadBtn.disabled = !selectedFile;
      }
      clearBtn.disabled = !selectedFile;
    }
  });

  // Ensure any active object URL is released when leaving the page.
  window.addEventListener("beforeunload", revokePreviewUrl);
});
