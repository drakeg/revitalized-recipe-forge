import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// Serves /api from the same dev server, so `npm run dev` is the whole app.
const api = (mode: string): Plugin => ({
  name: "app-api",
  async configureServer(server) {
    for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ""))) process.env[k] ??= v;
    const load = (file: string) => import(path.resolve(import.meta.dirname, file));
    const [{ createApp }, { nodeHandler }] = await Promise.all([load("server/app.js"), load("server/node.js")]);
    const handler = nodeHandler(createApp());
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith("/api/")) handler(req, res).catch(next);
      else next();
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    api(mode),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
}));
