import express, { type Express } from "express";
import fs from "fs";
import path from "path";

/**
 * Configura o Vite dev server com HMR (apenas em desenvolvimento).
 * Usa import dinâmico para evitar que o Node.js tente resolver
 * os módulos 'vite', '@builder.io/vite-plugin-jsx-loc', '@tailwindcss/vite',
 * '@vitejs/plugin-react', e 'vite-plugin-manus-runtime' em produção.
 */
export async function setupVite(app: Express, server: import("http").Server) {
  // Imports dinâmicos — só executados em modo development
  const { createServer: createViteServer, defineConfig } = await import("vite");
  const { nanoid } = await import("nanoid");
  const reactPlugin = (await import("@vitejs/plugin-react")).default;
  const tailwindcssPlugin = (await import("@tailwindcss/vite")).default;
  const { jsxLocPlugin } = await import("@builder.io/vite-plugin-jsx-loc");
  const { vitePluginManusRuntime } = await import("vite-plugin-manus-runtime");

  const plugins = [reactPlugin(), tailwindcssPlugin(), jsxLocPlugin(), vitePluginManusRuntime()];

  const viteConfig = defineConfig({
    plugins,
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "../..", "client", "src"),
        "@shared": path.resolve(import.meta.dirname, "../..", "shared"),
        "@assets": path.resolve(import.meta.dirname, "../..", "attached_assets"),
      },
    },
    envDir: path.resolve(import.meta.dirname, "../.."),
    root: path.resolve(import.meta.dirname, "../..", "client"),
    publicDir: path.resolve(import.meta.dirname, "../..", "client", "public"),
    build: {
      outDir: path.resolve(import.meta.dirname, "../..", "dist/public"),
      emptyOutDir: true,
    },
    server: {
      host: true,
      allowedHosts: [
        ".manuspre.computer",
        ".manus.computer",
        ".manus-asia.computer",
        ".manuscomputer.ai",
        ".manusvm.computer",
        "localhost",
        "127.0.0.1",
      ],
      fs: {
        strict: true,
        deny: ["**/.*"],
      },
    },
  });

  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
