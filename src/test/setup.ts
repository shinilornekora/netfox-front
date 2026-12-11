import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { pollDelay } from '@/features/checkout';
import { handlers, resetDb } from './gateway';

export const server = setupServer(...handlers);

beforeAll(() => {
  pollDelay.ms = 0;
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDb();
  localStorage.clear();
});
afterAll(() => server.close());
