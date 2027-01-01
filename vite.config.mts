import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Les fonctions Supabase importent des paquets « jsr: » que seul Deno sait charger : leurs tests les remplacent avec vi.mock.
const keepDenoImports = { name: "keep-deno-imports", resolveId: (id: string) => (id.startsWith("jsr:") ? id : null) };

export default defineConfig({
  plugins: [react(), keepDenoImports],
  envPrefix: "REACT_APP_",
  // La connexion Supabase revient sur localhost:3000 : le serveur de développement garde ce port.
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
