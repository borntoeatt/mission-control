import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // nginx sends a strict CSP, so keep fonts as files instead of data: URLs.
  build: { assetsInlineLimit: 0 },
  // The browser tests run against `vite preview`: a script or font that the
  // real policy would block fails there too.
  // `npm run dev` has no nginx: take /api from a running container.
  server: { proxy: { "/api": process.env.API_CACHE ?? "http://localhost:8080" } },
  preview: { headers: { "Content-Security-Policy": "script-src 'self'; font-src 'self'" } },
  test: { environment: "jsdom", include: ["src/**/*.test.{js,jsx}"] },
});
