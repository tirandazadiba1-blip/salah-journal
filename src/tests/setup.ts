import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock virtual:pwa-register for unit tests
vi.mock('virtual:pwa-register', () => ({
  registerSW: () => async () => {},
}));

// ResizeObserver polyfill for Recharts in JSDOM
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock;
