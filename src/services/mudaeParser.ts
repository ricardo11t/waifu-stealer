import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * Raw Discord embed object from the API.
 */
export interface DiscordEmbed {
  title?: string;
  type?: string;
  description?: string;
  url?: string;
  color?: number;
  footer?: { text: string; icon_url?: string };
  image?: { url: string; width?: number; height?: number };
  thumbnail?: { url: string; width?: number; height?: number };
  author?: { name: string; url?: string; icon_url?: string };
  fields?: { name: string; value: string; inline?: boolean }[];
}

/**
 * Raw Discord message object from the Gateway.
 */
export interface DiscordMessage {
  id: string;
  channel_id: string;
  author: { id: string; username: string; bot?: boolean };
  content: string;
  embeds: DiscordEmbed[];
  timestamp: string;
}

export interface MudaeCharacter {
  characterName: string;
  series: string;
  kakeraValue: number;
  claimedBy?: string;
}

/**
 * Patterns to extract kakera values from Mudae embeds.
 *
 * Mudae displays kakera in multiple formats depending on server settings:
 * 1. In the embed description: "**635** <:kakera:...>" or "635 kakera"
 * 2. In the embed footer: "635 ka" or "Kakera value: 635"
 * 3. With $togglekakerarolls: value shown in description with kakera emoji
 */
const KAKERA_PATTERNS = [
  // **number** followed by kakera emoji <:kakera:ID> or <:kakeraX:ID>
  /\*\*(\d+)\*\*\s*<:kakera[a-z]*:\d+>/i,
  // number followed by kakera emoji
  /(\d+)\s*<:kakera[a-z]*:\d+>/i,
  // "number ka" in footer
  /(\d+)\s*ka\b/i,
  // "Kakera value: number" or "kakera: number"
  /kakera\s*(?:value)?[:\s]+(\d+)/i,
  // Standalone bold number (common in Mudae descriptions for kakera)
  /\*\*(\d+)\*\*/,
];

/**
 * Check if a message is a Mudae character roll embed.
 */
function isMudaeRollEmbed(message: DiscordMessage): boolean {
  if (message.author.id !== config.mudaeBotId) return false;
  if (!message.embeds || message.embeds.length === 0) return false;

  const embed = message.embeds[0];

  // Must have an image (character portrait)
  if (!embed.image && !embed.thumbnail) return false;

  // Must have author (character name) or a description (series)
  if (!embed.author?.name && !embed.description) return false;

  return true;
}

/**
 * Extract kakera value from a string using multiple patterns.
 */
function extractValueFromText(text: string): number | null {
  for (const pattern of KAKERA_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const value = parseInt(match[1], 10);
      if (!isNaN(value) && value > 0) {
        return value;
      }
    }
  }
  return null;
}

/**
 * Parse a Mudae roll message and extract character info + kakera value.
 */
export function parseMudaeRoll(message: DiscordMessage): MudaeCharacter | null {
  if (!isMudaeRollEmbed(message)) return null;

  const embed = message.embeds[0];

  const characterName = embed.author?.name || embed.title || "Unknown";
  const description = embed.description || "";
  const series = description.split("\n")[0]?.trim() || "Unknown";

  let kakeraValue: number | null = null;

  // 1. Check embed description
  if (description) {
    kakeraValue = extractValueFromText(description);
  }

  // 2. Check embed footer
  if (kakeraValue === null && embed.footer?.text) {
    kakeraValue = extractValueFromText(embed.footer.text);
  }

  // 3. Check embed fields
  if (kakeraValue === null && embed.fields) {
    for (const field of embed.fields) {
      kakeraValue = extractValueFromText(field.value);
      if (kakeraValue !== null) break;
      kakeraValue = extractValueFromText(field.name);
      if (kakeraValue !== null) break;
    }
  }

  if (kakeraValue === null) {
    logger.debug(
      `Could not extract kakera from embed: ${characterName} - ${series}`
    );
    return null;
  }

  const claimedBy = extractClaimInfo(description);

  return { characterName, series, kakeraValue, claimedBy };
}

/**
 * Check if the character embed indicates it's already claimed.
 */
function extractClaimInfo(description: string): string | undefined {
  const claimPatterns = [
    /Belongs to (.+)/i,
    /Pertence a (.+)/i,
    /Claimed by (.+)/i,
  ];

  for (const pattern of claimPatterns) {
    const match = description.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return undefined;
}
