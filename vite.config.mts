import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The Supabase functions import "jsr:" packages that only Deno can load: their tests replace them with vi.mock.
const keepDenoImports = { name: "keep-deno-imports", resolveId: (id: string) => (id.startsWith("jsr:") ? id : null) };

export default defineConfig({
  plugins: [react(), keepDenoImports],
  envPrefix: "REACT_APP_",
  // The Supabase sign-in comes back to localhost:3000: the dev server keeps that port.
  server: { port: 3000, strictPort: true, open: true },
  preview: { port: 3000 },
  build: { outDir: "build", sourcemap: true },
  test: {
    globals: true,
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost" } },
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: "./src/setupTests.ts",
    mockReset: true,
  },
});
