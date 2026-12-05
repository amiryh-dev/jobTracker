import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => cleanup());

// jsdom does not ship these browser APIs; the landing page uses them for animations.
if (typeof window !== 'undefined') {
  window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.IntersectionObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.scrollTo ||= () => {};
}
