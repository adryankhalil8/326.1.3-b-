/**
 * Cookie Monster Eye Tracking Application
 * Features: Eye tracking, blinking animation, color copying, toast notifications
 */

(() => {
  'use strict';

  // Configuration
  const CONFIG = {
    MAX_OFFSET: 42,
    BLINK_DURATION: 300,
    TOAST_DURATION: 2000,
    SMOOTH_FACTOR: 0.2, // For smoother eye movement
    IDLE_TIMEOUT: 3000, // Time before auto-blink
  };

  // State management
  const state = {
    lastX: 0,
    lastY: 0,
    isBlinking: false,
    idleTimer: null,
    rafId: null,
  };

  // DOM elements
  const elements = {
    eyes: [...document.querySelectorAll('[data-eye]')],
    copyBtn: document.querySelector('[data-copy-btn]'),
    blinkBtn: document.querySelector('[data-blink-btn]'),
    toast: document.querySelector('[data-toast]'),
    toastMessage: document.querySelector('[data-toast-message]'),
    colorElement: document.querySelector('[data-color]'),
  };

  /**
   * Utility Functions
   */

  /**
   * Clamps a number between min and max values
   */
  const clamp = (num, min, max) => Math.max(min, Math.min(max, num));

  /**
   * Linear interpolation for smooth transitions
   */
  const lerp = (start, end, factor) => start + (end - start) * factor;

  /**
   * Checks if user prefers reduced motion
   */
  const prefersReducedMotion = () => 
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Eye Tracking Functions
   */

  /**
   * Calculates and applies pupil position based on cursor coordinates
   */
  function updatePupils(clientX, clientY) {
    if (state.isBlinking || prefersReducedMotion()) return;

    // Smooth interpolation for more natural movement
    state.lastX = lerp(state.lastX, clientX, CONFIG.SMOOTH_FACTOR);
    state.lastY = lerp(state.lastY, clientY, CONFIG.SMOOTH_FACTOR);

    elements.eyes.forEach(eye => {
      const pupil = eye.querySelector('[data-pupil]');
      if (!pupil) return;

      const rect = eye.getBoundingClientRect();
      
      // Calculate center of eye
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // Calculate direction vector from eye to cursor
      const deltaX = state.lastX - centerX;
      const deltaY = state.lastY - centerY;

      // Calculate distance and normalize
      const distance = Math.hypot(deltaX, deltaY) || 1;
      const normalizedX = deltaX / distance;
      const normalizedY = deltaY / distance;

      // Apply constraints to movement
      const offsetX = clamp(
        normalizedX * CONFIG.MAX_OFFSET, 
        -CONFIG.MAX_OFFSET, 
        CONFIG.MAX_OFFSET
      );
      const offsetY = clamp(
        normalizedY * CONFIG.MAX_OFFSET, 
        -CONFIG.MAX_OFFSET, 
        CONFIG.MAX_OFFSET
      );

      // Apply transform with GPU acceleration
      pupil.style.transform = 
        `translate(-50%, -50%) translate3d(${offsetX}px, ${offsetY}px, 0)`;
    });

    resetIdleTimer();
  }

  /**
   * Smooth animation loop for eye tracking
   */
  function animateEyes(clientX, clientY) {
    updatePupils(clientX, clientY);
    state.rafId = requestAnimationFrame(() => animateEyes(clientX, clientY));
  }

  /**
   * Blink Animation
   */

  /**
   * Triggers blink animation on eyes
   */
  function triggerBlink() {
    if (state.isBlinking) return;

    state.isBlinking = true;
    
    elements.eyes.forEach(eye => {
      eye.classList.add('blinking');
    });

    setTimeout(() => {
      elements.eyes.forEach(eye => {
        eye.classList.remove('blinking');
      });
      state.isBlinking = false;
    }, CONFIG.BLINK_DURATION);
  }

  /**
   * Automatic blink when idle
   */
  function autoBlink() {
    if (Math.random() > 0.3) { // 70% chance to blink
      triggerBlink();
    }
    resetIdleTimer();
  }

  /**
   * Resets the idle timer for auto-blinking
   */
  function resetIdleTimer() {
    clearTimeout(state.idleTimer);
    state.idleTimer = setTimeout(autoBlink, CONFIG.IDLE_TIMEOUT);
  }

  /**
   * Toast Notification System
   */

  /**
   * Shows a toast notification with a message
   */
  function showToast(message) {
    if (!elements.toast || !elements.toastMessage) return;

    elements.toastMessage.textContent = message;
    elements.toast.hidden = false;
    elements.toast.classList.add('show');

    setTimeout(() => {
      elements.toast.classList.remove('show');
      setTimeout(() => {
        elements.toast.hidden = true;
      }, 300);
    }, CONFIG.TOAST_DURATION);
  }

  /**
   * Color Copying Feature
   */

  /**
   * Copies color code to clipboard
   */
  async function copyColorToClipboard() {
    const colorCode = elements.colorElement?.dataset.color || '#0062AD';

    try {
      // Modern clipboard API
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(colorCode);
        showToast(`Copied ${colorCode} to clipboard!`);
        
        // Visual feedback
        elements.copyBtn?.classList.add('copied');
        setTimeout(() => {
          elements.copyBtn?.classList.remove('copied');
        }, 300);
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = colorCode;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast(`Copied ${colorCode} to clipboard!`);
      }
    } catch (error) {
      console.error('Failed to copy color:', error);
      showToast('Failed to copy color code');
    }
  }

  /**
   * Event Listeners
   */

  /**
   * Initialize event listeners
   */
  function initEventListeners() {
    // Mouse movement tracking
    let mouseMoveHandler;
    if (prefersReducedMotion()) {
      // Simplified tracking for reduced motion preference
      mouseMoveHandler = (e) => {
        updatePupils(e.clientX, e.clientY);
      };
    } else {
      mouseMoveHandler = (e) => {
        if (!state.rafId) {
          state.rafId = requestAnimationFrame(() => {
            updatePupils(e.clientX, e.clientY);
            state.rafId = null;
          });
        }
      };
    }

    window.addEventListener('mousemove', mouseMoveHandler, { passive: true });

    // Touch support for mobile
    window.addEventListener('touchmove', (e) => {
      const touch = e.touches[0];
      if (!touch) return;
      updatePupils(touch.clientX, touch.clientY);
    }, { passive: true });

    // Handle mouse leaving window
    window.addEventListener('mouseleave', () => {
      // Return pupils to center
      elements.eyes.forEach(eye => {
        const pupil = eye.querySelector('[data-pupil]');
        if (pupil) {
          pupil.style.transform = 'translate(-50%, -50%)';
        }
      });
    });

    // Button event listeners
    elements.copyBtn?.addEventListener('click', copyColorToClipboard);
    elements.blinkBtn?.addEventListener('click', triggerBlink);

    // Keyboard accessibility
    elements.colorElement?.addEventListener('click', copyColorToClipboard);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Press 'B' to blink
      if (e.key === 'b' || e.key === 'B') {
        triggerBlink();
      }
      // Press 'C' to copy color
      if (e.key === 'c' || e.key === 'C') {
        if (!e.ctrlKey && !e.metaKey) { // Don't interfere with Ctrl+C
          copyColorToClipboard();
        }
      }
    });

    // Visibility change - pause animations when tab is not active
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearTimeout(state.idleTimer);
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = null;
        }
      } else {
        resetIdleTimer();
      }
    });
  }

  /**
   * Initialization
   */

  /**
   * Initialize the application
   */
  function init() {
    // Verify required elements exist
    if (elements.eyes.length === 0) {
      console.error('No eye elements found');
      return;
    }

    // Set initial state
    state.lastX = window.innerWidth / 2;
    state.lastY = window.innerHeight / 2;

    // Initialize event listeners
    initEventListeners();

    // Start idle timer for auto-blink
    resetIdleTimer();

    // Log initialization
    console.log('👀 Cookie Monster is watching you!');
    console.log('Keyboard shortcuts: B = Blink, C = Copy color');
  }

  // Start application when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /**
   * Cleanup on page unload
   */
  window.addEventListener('beforeunload', () => {
    clearTimeout(state.idleTimer);
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
    }
  });

})();