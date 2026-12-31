import { createRequire } from "node:module";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const require = createRequire(import.meta.url);

function localPlayerSearchApi(): Plugin {
  let contractSchemaReady: Promise<void> | undefined;
  return {
    name: "local-player-search-api",
    configureServer(server) {
      const {
        searchPlayers: searchDatabasePlayers,
        ensurePlayerContractColumns,
      } = require(
        "../electron/db.cjs"
      ) as {
        ensurePlayerContractColumns: () => Promise<void>;
        searchPlayers: (filters: {
          query: string;
          careerStartDate?: string;
          clubId?: string;
          excludeClubId: string;
          position?: string;
          role?: string;
          nationality?: string;
          country?: string;
          league?: string;
          minimumAge?: number;
          minimumOvr?: number;
          maximumAge?: number;
          maximumOvr?: number;
          offset?: number;
        }) => Promise<unknown[]>;
      };
      server.middlewares.use("/__dev-api/players/search", (request, response) => {
        const host = request.headers.host?.toLowerCase().split(":")[0];
        const address = request.socket.remoteAddress;
        const isLoopback =
          address === "::1" ||
          address === "127.0.0.1" ||
          address === "::ffff:127.0.0.1";
        if (
          (host !== "localhost" && host !== "127.0.0.1") ||
          !isLoopback
        ) {
          response.statusCode = 403;
          response.end("Forbidden");
          return;
        }
        if (request.method !== "POST") {
          response.statusCode = 405;
          response.end("Method not allowed");
          return;
        }

        let body = "";
        let tooLarge = false;
        request.on("data", (chunk) => {
          if (tooLarge) return;
          body += chunk.toString();
          if (Buffer.byteLength(body) > 16_384) {
            tooLarge = true;
            body = "";
          }
        });
        request.on("end", async () => {
          response.setHeader("Content-Type", "application/json");
          if (tooLarge) {
            response.statusCode = 413;
            response.end(JSON.stringify({ error: "Search request is too large." }));
            return;
          }

          try {
            const filters = JSON.parse(body);
            if (!contractSchemaReady) {
              contractSchemaReady = ensurePlayerContractColumns().catch(
                (cause: unknown) => {
                  contractSchemaReady = undefined;
                  throw cause;
                }
              );
            }
            await contractSchemaReady;
            const rows = await searchDatabasePlayers(filters);
            response.end(JSON.stringify(rows));
          } catch (cause) {
            const message =
              cause instanceof Error ? cause.message : "Player search failed.";
            const isValidationError =
              cause instanceof SyntaxError ||
              (cause instanceof Error &&
                /^(Player search filters|Enter at least one player search filter)/.test(
                  cause.message
                ));
            response.statusCode = isValidationError ? 400 : 500;
            if (response.statusCode === 500) {
              console.error("Could not search the player database.", cause);
            }
            response.end(JSON.stringify({ error: message }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localPlayerSearchApi()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
  },
});
