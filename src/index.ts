import { config } from "./config";
import { logger } from "./utils/logger";
import { DiscordGateway } from "./gateway/client";
import { handleMessageCreate } from "./events/messageCreate";

const gateway = new DiscordGateway();

// ─── Ready ──────────────────────────────────────────────
gateway.on("ready", (user: { username: string; discriminator: string }) => {
  logger.info(`📡 Monitoring ${config.channelIds.length} channel(s)`);
  logger.info(`🎯 Min kakera threshold: ${config.minKakeraValue}`);
  logger.info(`💎 React emoji: ${config.reactEmoji}`);
  logger.info(`⏱️  React delay: ${config.reactDelayMs}ms (±500ms)`);
  logger.info(`🔎 Mudae Bot ID: ${config.mudaeBotId}`);
  logger.info("─".repeat(50));
  logger.info("✅ Ready and listening for Mudae rolls!");
});

// ─── Message Create ─────────────────────────────────────
gateway.on("messageCreate", handleMessageCreate);

// ─── Graceful Shutdown ──────────────────────────────────
process.on("SIGINT", () => {
  logger.info("🛑 Shutting down...");
  gateway.disconnect();
  process.exit(0);
});

process.on("SIGTERM", () => {
  logger.info("🛑 Received SIGTERM, shutting down...");
  gateway.disconnect();
  process.exit(0);
});

process.on("unhandledRejection", (error) => {
  logger.error("Unhandled promise rejection:", error);
});

// ─── Connect ────────────────────────────────────────────
logger.info("🚀 Starting Mudae Kakera Bot...");
gateway.connect();
