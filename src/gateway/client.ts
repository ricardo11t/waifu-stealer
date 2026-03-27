import WebSocket from "ws";
import { EventEmitter } from "events";
import { config } from "../config";
import { logger } from "../utils/logger";

// Discord Gateway opcodes
const enum GatewayOp {
  DISPATCH = 0,
  HEARTBEAT = 1,
  IDENTIFY = 2,
  RESUME = 6,
  RECONNECT = 7,
  INVALID_SESSION = 9,
  HELLO = 10,
  HEARTBEAT_ACK = 11,
}

interface GatewayPayload {
  op: number;
  d: any;
  s?: number;
  t?: string;
}

// Close codes that should NOT trigger reconnection
const FATAL_CLOSE_CODES = new Set([
  4004, // Authentication failed
  4010, // Invalid shard
  4011, // Sharding required
  4012, // Invalid API version
  4013, // Invalid intent(s)
  4014, // Disallowed intent(s)
]);

export class DiscordGateway extends EventEmitter {
  private ws: WebSocket | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private sequence: number | null = null;
  private sessionId: string | null = null;
  private resumeUrl: string | null = null;
  private heartbeatAcked = true;

  constructor() {
    super();
  }

  /**
   * Connect to the Discord Gateway.
   */
  connect(): void {
    const url = "wss://gateway.discord.gg/?v=9&encoding=json";
    logger.info(`🔌 Connecting to Discord Gateway...`);
    this.ws = new WebSocket(url);

    this.ws.on("open", () => {
      logger.debug("WebSocket connection opened");
    });

    this.ws.on("message", (data: WebSocket.Data) => {
      this.handleMessage(data.toString());
    });

    this.ws.on("close", (code, reason) => {
      logger.warn(`🔌 Gateway closed: ${code} - ${reason.toString()}`);
      this.cleanup();

      if (FATAL_CLOSE_CODES.has(code)) {
        const masked = config.discordToken.slice(0, 10) + "..." + config.discordToken.slice(-5);
        logger.error(`❌ Fatal error (code ${code}). Cannot reconnect.`);
        logger.error(`   Token used: ${masked} (length: ${config.discordToken.length})`);
        if (code === 4004) {
          logger.error(`   Token inválido! Verifique o DISCORD_TOKEN no .env`);
          logger.error(`   Pegue o token: Discord → Ctrl+Shift+I → Network → envie mensagem → Headers → authorization`);
        }
        process.exit(1);
      }

      this.reconnect();
    });

    this.ws.on("error", (error) => {
      logger.error(`WebSocket error: ${error.message}`);
    });
  }

  /**
   * Handle incoming Gateway messages.
   */
  private handleMessage(raw: string): void {
    const payload: GatewayPayload = JSON.parse(raw);

    if (payload.s !== null && payload.s !== undefined) {
      this.sequence = payload.s;
    }

    switch (payload.op) {
      case GatewayOp.HELLO:
        this.startHeartbeat(payload.d.heartbeat_interval);
        this.identify();
        break;

      case GatewayOp.HEARTBEAT_ACK:
        this.heartbeatAcked = true;
        break;

      case GatewayOp.DISPATCH:
        this.handleDispatch(payload);
        break;

      case GatewayOp.RECONNECT:
        logger.info("🔄 Gateway requested reconnect");
        this.ws?.close();
        break;

      case GatewayOp.INVALID_SESSION:
        logger.warn("❌ Invalid session, re-identifying...");
        this.sessionId = null;
        setTimeout(() => this.identify(), 3000);
        break;
    }
  }

  /**
   * Handle DISPATCH events (op 0).
   */
  private handleDispatch(payload: GatewayPayload): void {
    const { t, d } = payload;

    switch (t) {
      case "READY":
        this.sessionId = d.session_id;
        this.resumeUrl = d.resume_gateway_url;
        logger.info(`✅ Logged in as ${d.user.username}#${d.user.discriminator}`);
        this.emit("ready", d.user);
        break;

      case "MESSAGE_CREATE":
        this.emit("messageCreate", d);
        break;
    }
  }

  /**
   * Send IDENTIFY payload with user token.
   */
  private identify(): void {
    if (this.sessionId && this.sequence !== null) {
      // Resume existing session
      this.send({
        op: GatewayOp.RESUME,
        d: {
          token: config.discordToken,
          session_id: this.sessionId,
          seq: this.sequence,
        },
      });
      logger.info("🔄 Resuming session...");
      return;
    }

    // New session
    this.send({
      op: GatewayOp.IDENTIFY,
      d: {
        token: config.discordToken,
        capabilities: 30717,
        properties: {
          os: "Windows",
          browser: "Chrome",
          device: "",
          system_locale: "pt-BR",
          browser_user_agent:
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
          browser_version: "146.0.0.0",
          os_version: "10",
          referrer: "",
          referring_domain: "",
          referrer_current: "",
          referring_domain_current: "",
          release_channel: "stable",
          client_build_number: 517985,
          client_event_source: null,
        },
        presence: {
          status: "online",
          since: 0,
          activities: [],
          afk: false,
        },
        compress: false,
        client_state: {
          guild_versions: {},
        },
      },
    });
    logger.debug("Sent IDENTIFY");
  }

  /**
   * Start heartbeat loop.
   */
  private startHeartbeat(intervalMs: number): void {
    this.cleanup();
    this.heartbeatAcked = true;

    // Send first heartbeat after jitter
    const jitter = Math.random() * intervalMs;
    setTimeout(() => this.sendHeartbeat(), jitter);

    this.heartbeatInterval = setInterval(() => {
      if (!this.heartbeatAcked) {
        logger.warn("💓 Heartbeat not ACKed, reconnecting...");
        this.ws?.close();
        return;
      }
      this.sendHeartbeat();
    }, intervalMs);

    logger.debug(`Heartbeat interval: ${intervalMs}ms`);
  }

  private sendHeartbeat(): void {
    this.heartbeatAcked = false;
    this.send({ op: GatewayOp.HEARTBEAT, d: this.sequence });
  }

  /**
   * Send a payload to the Gateway.
   */
  private send(payload: GatewayPayload): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  /**
   * Clean up heartbeat interval.
   */
  private cleanup(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Reconnect with backoff.
   */
  private reconnect(): void {
    logger.info("🔄 Reconnecting in 5 seconds...");
    setTimeout(() => this.connect(), 5000);
  }

  /**
   * Graceful shutdown.
   */
  disconnect(): void {
    this.cleanup();
    this.ws?.close(1000, "Bot shutting down");
    this.ws = null;
  }
}
