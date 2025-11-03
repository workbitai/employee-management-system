import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";
import ErrorBoundary from "@/components/ErrorBoundary";

// Initialize theme from localStorage on app load
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

// ============ COMPREHENSIVE RESIZEOBSERVER ERROR SUPPRESSION ============
// These errors are harmless and caused by Radix UI components resizing faster than browser can measure

// 1. Wrap ResizeObserver to catch errors at source
if (typeof window !== 'undefined' && window.ResizeObserver) {
  const OriginalResizeObserver = window.ResizeObserver;
  
  window.ResizeObserver = class extends OriginalResizeObserver {
    constructor(callback) {
      super((entries, observer) => {
        requestAnimationFrame(() => {
          try {
            callback(entries, observer);
          } catch (error) {
            // Silently catch ResizeObserver errors
            if (!error.message.includes('ResizeObserver loop')) {
              throw error;
            }
          }
        });
      });
    }
  };
}

// 2. Suppress console errors
const resizeObserverError = /ResizeObserver loop completed with undelivered notifications/;
const originalError = console.error;
console.error = (...args) => {
  if (args[0] && typeof args[0] === 'string' && resizeObserverError.test(args[0])) {
    return;
  }
  originalError.apply(console, args);
};

// 3. Suppress window error events
window.addEventListener('error', (event) => {
  if (event.message && resizeObserverError.test(event.message)) {
    event.stopImmediatePropagation();
    event.preventDefault();
    return true;
  }
}, true);

// 4. Suppress unhandled rejections
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && resizeObserverError.test(String(event.reason))) {
    event.stopImmediatePropagation();
    event.preventDefault();
    return true;
  }
}, true);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
