import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [
      {
        name: "remove-vite-tsconfig-paths",
        enforce: "pre",
        configResolved(config) {
          // Remove o plugin vite-tsconfig-paths duplicado em favor da resolução nativa do Vite
          const plugins = (config as any).plugins;
          if (Array.isArray(plugins)) {
            const index = plugins.findIndex(
              (p: any) => p && (p.name === "vite-tsconfig-paths" || p.name === "tsconfig-paths")
            );
            if (index !== -1) {
              plugins.splice(index, 1);
            }
          }
        },
      },
    ],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});