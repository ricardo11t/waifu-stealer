import { config } from "../config";

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 } as const;

const COLORS = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
} as const;

const LEVEL_COLORS: Record<string, string> = {
  debug: COLORS.dim,
  info: COLORS.cyan,
  warn: COLORS.yellow,
  error: COLORS.red,
};

const LEVEL_ICONS: Record<string, string> = {
  debug: "🔍",
  info: "ℹ️ ",
  warn: "⚠️ ",
  error: "❌",
};

function timestamp(): string {
  return new Date().toISOString().replace("T", " ").replace("Z", "");
}

function log(level: keyof typeof LOG_LEVELS, message: string, ...args: unknown[]): void {
  if (LOG_LEVELS[level] < LOG_LEVELS[config.logLevel]) return;

  const color = LEVEL_COLORS[level];
  const icon = LEVEL_ICONS[level];
  const ts = `${COLORS.dim}${timestamp()}${COLORS.reset}`;
  const lvl = `${color}${level.toUpperCase().padEnd(5)}${COLORS.reset}`;

  console.log(`${ts} ${icon} ${lvl} ${message}`, ...args);
}

export const logger = {
  debug: (msg: string, ...args: unknown[]) => log("debug", msg, ...args),
  info: (msg: string, ...args: unknown[]) => log("info", msg, ...args),
  warn: (msg: string, ...args: unknown[]) => log("warn", msg, ...args),
  error: (msg: string, ...args: unknown[]) => log("error", msg, ...args),
};
