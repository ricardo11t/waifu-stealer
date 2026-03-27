import { config } from "../config";

const BASE_URL = "https://discord.com/api/v9";

interface RequestOptions {
  method?: string;
  body?: unknown;
}

/**
 * Make an authenticated request to the Discord REST API.
 */
async function discordFetch(endpoint: string, options: RequestOptions = {}): Promise<Response> {
  const { method = "GET", body } = options;

  const headers: Record<string, string> = {
    Authorization: config.discordToken,
    "Content-Type": "application/json",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return res;
}

/**
 * React to a message with an emoji.
 * PUT /channels/{channel_id}/messages/{message_id}/reactions/{emoji}/@me
 */
export async function addReaction(
  channelId: string,
  messageId: string,
  emoji: string
): Promise<boolean> {
  // URL-encode the emoji (required for Unicode emoji)
  const encodedEmoji = encodeURIComponent(emoji);

  const res = await discordFetch(
    `/channels/${channelId}/messages/${messageId}/reactions/${encodedEmoji}/@me`,
    { method: "PUT" }
  );

  if (res.status === 204) {
    return true;
  }

  // Handle rate limits
  if (res.status === 429) {
    const data = await res.json() as { retry_after: number };
    return new Promise((resolve) => {
      setTimeout(async () => {
        const retry = await addReaction(channelId, messageId, emoji);
        resolve(retry);
      }, data.retry_after * 1000);
    });
  }

  return false;
}
