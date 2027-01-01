import '@testing-library/jest-dom/vitest';

// Testing Library ne reconnaît les fausses horloges que si le global « jest » existe : sans lui, waitFor et findBy restent figés avec celles de Vitest.
vi.stubGlobal("jest", { advanceTimersByTime: (milliseconds: number) => vi.advanceTimersByTime(milliseconds) });
