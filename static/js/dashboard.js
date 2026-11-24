/**
 * dashboard.js — Media Forensics Dashboard Script
 * =================================================
 * Handles all client-side interactivity for dashboard pages.
 *
 * Responsibilities:
 *   1. Mobile sidebar toggle (open / close via hamburger button)
 *   2. Overlay click → close sidebar
 *   3. Close sidebar when a nav link is clicked on mobile (for instant feedback)
 *   4. Keyboard accessibility — Escape key closes the sidebar
 *
 * No external libraries. Pure vanilla JS.
 *
 * Future additions (do NOT add logic here yet):
 *   - File drag-and-drop zone handling
 *   - Analysis progress polling (fetch → /api/status)
 *   - Real-time stats refresh
 */

document.addEventListener("DOMContentLoaded", () => {

  // ── Element References ──────────────────────────────────────────────────
  const sidebar    = document.getElementById("dbSidebar");
  const hamburger  = document.getElementById("dbHamburger");
  const overlay    = document.getElementById("dbOverlay");

  // Guard — if any element is missing this script stops silently.
  // (Prevents errors on non-dashboard pages that also load this file.)
  if (!sidebar || !hamburger || !overlay) return;


  // ── Helpers ─────────────────────────────────────────────────────────────

  /**
   * Open the sidebar.
   * Adds the CSS class that slides it into view, shows the overlay,
   * and updates the ARIA attribute on the hamburger button.
   */
  function openSidebar() {
    sidebar.classList.add("db-sidebar--open");
    overlay.style.display = "block";
    // Allow display:block to take effect before triggering the opacity transition.
    requestAnimationFrame(() => {
      overlay.classList.add("db-overlay--visible");
    });
    hamburger.setAttribute("aria-expanded", "true");
    // Trap focus announcement for screen readers
    sidebar.removeAttribute("aria-hidden");
  }

  /**
   * Close the sidebar.
   * Reverses openSidebar() — hides the overlay after the CSS transition ends.
   */
  function closeSidebar() {
    sidebar.classList.remove("db-sidebar--open");
    overlay.classList.remove("db-overlay--visible");
    hamburger.setAttribute("aria-expanded", "false");
    sidebar.setAttribute("aria-hidden", "true");

    // Wait for the opacity transition to finish before hiding the overlay.
    overlay.addEventListener(
      "transitionend",
      () => { overlay.style.display = "none"; },
      { once: true }
    );
  }

  /**
   * Check whether the sidebar is currently open.
   * @returns {boolean}
   */
  function isSidebarOpen() {
    return sidebar.classList.contains("db-sidebar--open");
  }


  // ── Event Listeners ──────────────────────────────────────────────────────

  // Hamburger button — toggle open/close
  hamburger.addEventListener("click", () => {
    if (isSidebarOpen()) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  // Overlay click — close the sidebar
  overlay.addEventListener("click", closeSidebar);

  // Escape key — close the sidebar for keyboard users
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isSidebarOpen()) {
      closeSidebar();
      hamburger.focus();   // return focus to the button
    }
  });

  // Nav link click — on mobile, close sidebar after navigation link tap
  // so the page content is immediately visible.
  const navLinks = sidebar.querySelectorAll(".db-nav__item");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      // Only close if we're in mobile layout (hamburger is visible).
      const hamburgerVisible =
        window.getComputedStyle(hamburger).display !== "none";
      if (hamburgerVisible && isSidebarOpen()) {
        closeSidebar();
      }
    });
  });


  // ── Responsive: reset sidebar state on window resize ────────────────────
  // If the user resizes from mobile → desktop while the sidebar is open,
  // remove the open class (desktop sidebar is always visible via CSS).
  window.addEventListener("resize", () => {
    const hamburgerVisible =
      window.getComputedStyle(hamburger).display !== "none";
    if (!hamburgerVisible) {
      // Desktop breakpoint: ensure sidebar is always visible
      sidebar.classList.remove("db-sidebar--open");
      overlay.classList.remove("db-overlay--visible");
      overlay.style.display = "none";
      hamburger.setAttribute("aria-expanded", "false");
      sidebar.removeAttribute("aria-hidden");
    }
  });

});

