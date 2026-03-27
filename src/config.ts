import "dotenv/config";

export interface Config {
  discordToken: string;
  mudaeBotId: string;
  channelIds: string[];
  minKakeraValue: number;
  reactEmoji: string;
  reactDelayMs: number;
  logLevel: "debug" | "info" | "warn" | "error";
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    console.error(`❌ Missing required environment variable: ${key}`);
    console.error(`   Copy .env.example to .env and fill in the values.`);
    process.exit(1);
  }
  return value;
}

export const config: Config = {
  discordToken: requireEnv("DISCORD_TOKEN"),
  mudaeBotId: process.env.MUDAE_BOT_ID || "432610292342587392",
  channelIds: requireEnv("CHANNEL_IDS")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
  minKakeraValue: parseInt(process.env.MIN_KAKERA_VALUE || "500", 10),
  reactEmoji: process.env.REACT_EMOJI || "❤️",
  reactDelayMs: parseInt(process.env.REACT_DELAY_MS || "1500", 10),
  logLevel: (process.env.LOG_LEVEL as Config["logLevel"]) || "info",
};

if (config.channelIds.length === 0) {
  console.error("❌ CHANNEL_IDS must contain at least one channel ID.");
  process.exit(1);
}

if (isNaN(config.minKakeraValue) || config.minKakeraValue < 1) {
  console.error("❌ MIN_KAKERA_VALUE must be a positive number.");
  process.exit(1);
}
