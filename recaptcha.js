// Google reCAPTCHA v3 — the site key is public; the secret stays in Formspree.
const RECAPTCHA_SITE_KEY = "6Le9KT0uAAAAAKRmMYxgBjcEmajeK9Q1yzbnRKB0";
const SCRIPT_TIMEOUT_MS = 12000;

let loader = null;

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error("reCAPTCHA timed out"));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function loadRecaptcha() {
  if (window.grecaptcha?.execute) {
    return Promise.resolve(window.grecaptcha);
  }
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(
      RECAPTCHA_SITE_KEY,
    )}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!window.grecaptcha) {
        reject(new Error("reCAPTCHA failed to load"));
        return;
      }
      window.grecaptcha.ready(() => resolve(window.grecaptcha));
    };
    script.onerror = () => reject(new Error("reCAPTCHA failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/**
 * Returns a v3 token, or "" when reCAPTCHA is unavailable (blocked, offline,
 * misconfigured). Callers still submit; Formspree decides whether to accept.
 */
export async function getRecaptchaToken(action = "submit") {
  if (!RECAPTCHA_SITE_KEY) return "";

  try {
    const grecaptcha = await withTimeout(loadRecaptcha(), SCRIPT_TIMEOUT_MS);
    const token = await withTimeout(
      grecaptcha.execute(RECAPTCHA_SITE_KEY, { action }),
      SCRIPT_TIMEOUT_MS,
    );
    return token || "";
  } catch (error) {
    console.warn("[recaptcha]", error);
    return "";
  }
}
