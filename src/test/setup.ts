import '@testing-library/jest-dom/vitest';

// Persisted state and the hash route must not leak between tests.
afterEach(() => {
  localStorage.clear();
  window.location.hash = '';
});
