import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // nginx sends a strict CSP, so keep fonts as files instead of data: URLs.
  build: { assetsInlineLimit: 0 },
  // The browser tests run against `vite preview`: a script or font that the
  // real policy would block fails there too.
  preview: { headers: { "Content-Security-Policy": "script-src 'self'; font-src 'self'" } },
  test: { environment: "jsdom", include: ["src/**/*.test.{js,jsx}"] },
});
