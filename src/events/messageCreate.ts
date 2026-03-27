import { config } from "../config";
import { logger } from "../utils/logger";
import { parseMudaeRoll, DiscordMessage } from "../services/mudaeParser";
import { addReaction } from "../api/discord";

/**
 * Returns a random delay around the configured base delay.
 * Adds ±500ms variation to appear more organic.
 */
function getRandomDelay(): number {
  const variation = Math.floor(Math.random() * 1000) - 500;
  return Math.max(500, config.reactDelayMs + variation);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Handle MESSAGE_CREATE dispatch from the Gateway.
 */
export async function handleMessageCreate(message: DiscordMessage): Promise<void> {
  // Only monitor configured channels
  if (!config.channelIds.includes(message.channel_id)) return;

  // Only process Mudae messages
  if (message.author.id !== config.mudaeBotId) return;

  // Try to parse the roll
  const character = parseMudaeRoll(message);

  if (!character) {
    logger.debug(`Mudae message in #${message.channel_id} — not a parseable roll`);
    return;
  }

  logger.info(
    `🎲 Roll detected: ${character.characterName} (${character.series}) — ${character.kakeraValue} kakera` +
      (character.claimedBy ? ` [claimed by ${character.claimedBy}]` : "")
  );

  // Check if value meets threshold
  if (character.kakeraValue < config.minKakeraValue) {
    logger.debug(
      `   ↳ Skipped (${character.kakeraValue} < ${config.minKakeraValue} min)`
    );
    return;
  }

  // Delay to appear organic
  const delay = getRandomDelay();
  logger.info(
    `   ✨ HIGH VALUE! ${character.kakeraValue} kakera ≥ ${config.minKakeraValue} — reacting in ${delay}ms...`
  );

  await sleep(delay);

  try {
    const success = await addReaction(message.channel_id, message.id, config.reactEmoji);

    if (success) {
      logger.info(
        `   ✅ Reacted with ${config.reactEmoji} to ${character.characterName} (${character.kakeraValue} ka)`
      );
    } else {
      logger.error(`   ❌ Failed to react to ${character.characterName}`);
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error(`   ❌ Error reacting: ${msg}`);
  }
}
