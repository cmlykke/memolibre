import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';

/**
 * Reads one deck from JSON text.
 * A syntax failure and a shape failure are different messages.
 * This does not read files and does not touch application state.
 */
export class FlashCardDeckJson {
  public static readonly syntaxError = 'Error: Could not parse the file as JSON.';
  public static readonly shapeError = 'Error: File is not of type FlashCardDeck';

  public static read(text: string): [FlashCardDeck | null, string | null] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return [null, FlashCardDeckJson.syntaxError];
    }
    if (!FlashCardDeckJson.isDeck(parsed)) {
      return [null, FlashCardDeckJson.shapeError];
    }
    return [parsed, null];
  }

  private static isDeck(data: unknown): data is FlashCardDeck {
    if (!FlashCardDeckJson.isRecord(data)) {
      return false;
    }
    return (
      typeof data['deckName'] === 'string' &&
      typeof data['deckInfo'] === 'string' &&
      FlashCardDeckJson.isRecord(data['settings']) &&
      FlashCardDeckJson.isRecord(data['tags']) &&
      Array.isArray(data['cards'])
    );
  }

  /** A JSON object, not null and not an array. */
  private static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
