import { loadConfig } from "./types";
import { Scanner } from "./scanner";
import { broadcastToken, startWsServer, startHttpServer } from "./server";

const config = loadConfig();

if (!config.bscApiKey) {
  console.error("BSC_API_KEY is required. Set it in .env or environment variables.");
  process.exit(1);
}

console.log("=== FourMeme Token Launch Monitor ===");
console.log(`Pool address: ${config.fourmemePool}`);
console.log(`Migration threshold: ${config.migrationThreshold / 10n ** 18n}M tokens`);
console.log(`Scan interval: ${config.scanIntervalMs}ms`);

startWsServer(config.wsPort);
startHttpServer(config.httpPort);

const scanner = new Scanner(config, (token) => {
  broadcastToken(token);
});

scanner.start();

process.on("SIGINT", () => {
  console.log("\nShutting down...");
  scanner.stop();
  process.exit(0);
});
