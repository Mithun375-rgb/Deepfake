/**
 * main.js — Media Forensics Frontend Script
 * ==========================================
 * Keeps all client-side interactivity in one place.
 *
 * Current responsibilities:
 *   1. Attach a click listener to the "Start Analysis" button.
 *   2. Show a temporary placeholder message until the upload feature is built.
 *
 * Future additions (do NOT add logic here yet):
 *   - File-input handling and FormData upload to /analyze
 *   - Progress bar updates
 *   - Rendering prediction results returned by the backend
 */

// Wait until the entire DOM is parsed before looking for elements.
document.addEventListener("DOMContentLoaded", () => {

  // ── Element References ──────────────────────────────────────────────
  const startBtn   = document.getElementById("startBtn");
  const statusMsg  = document.getElementById("statusMsg");

  // Guard: if either element is missing, stop silently.
  if (!startBtn || !statusMsg) return;

  // ── Button Click Handler ────────────────────────────────────────────
  startBtn.addEventListener("click", () => {
    /*
     * Placeholder interaction.
     * Replace the contents of this handler in the next sprint when the
     * file-upload route (/analyze) is ready.
     */
    statusMsg.textContent = "⏳ Analysis module coming soon — stay tuned!";

    // Briefly disable the button to prevent repeated clicks.
    startBtn.disabled = true;
    startBtn.textContent = "Loading…";

    // Re-enable after 2 seconds so the user can try again.
    setTimeout(() => {
      startBtn.disabled = false;
      startBtn.textContent = "Start Analysis";
    }, 2000);
  });

});

