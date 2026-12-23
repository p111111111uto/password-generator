import { cpSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serve the Python runtime from this site instead of someone else's CDN.
for (const file of ["pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  cpSync(`node_modules/pyodide/${file}`, `public/pyodide/${file}`);
}

export default defineConfig({
  base: "./", // GitHub Pages serves the site from /password-generator/
  plugins: [react()],
  optimizeDeps: { exclude: ["pyodide"] },
});
