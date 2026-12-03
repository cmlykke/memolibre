import { FlashCard } from '../../../core/services/models/flashcard';
import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';

export interface DeckMergeSource {
  fileName: string;
  deck: FlashCardDeck;
}

/**
 * Merges JSON decks into one deck.
 * File-title tags are derived from the file name alone.
 */
export class FlashCardDeckMerge {
  /**
   * Turns a file name into a tag key.
   * A final ".json" suffix is removed in any letter case, then whitespace
   * is removed. The key must be a Create Deck tag: lowercase letters and digits.
   */
  public static tagForFileName(fileName: string): [string | null, string | null] {
    const withoutSuffix = fileName.replace(/\.json$/i, '');
    const key = withoutSuffix.replace(/\s+/g, '');
    if (!key) {
      return [null, `File name "${fileName}" does not produce a tag.`];
    }
    if (!/^[a-z0-9]+$/.test(key)) {
      return [null, `File name "${fileName}" produces the tag "${key}", which must contain only lowercase alphanumeric characters.`];
    }
    return [key, null];
  }

  /**
   * Concatenates source decks in array order and renumbers cards from 1.
   * Each card gains the tag for its file name. Notable numbers are remapped
   * within the file they came from.
   */
  public static merge(
    newDeckName: string,
    newDeckInfo: string,
    sources: DeckMergeSource[],
  ): [FlashCardDeck | null, string[]] {
    const deckName = newDeckName.trim();
    if (!deckName) {
      return [null, ['Deck name is required.']];
    }
    if (sources.length === 0) {
      return [null, ['Select at least one JSON deck.']];
    }

    const tagOwners = this.tagOwners(sources);

    const errors: string[] = [];
    const fileTags: { source: DeckMergeSource; key: string }[] = [];
    const seenFileKeys = new Map<string, string>();
    for (const source of sources) {
      errors.push(...this.cardNumberErrors(source.fileName, source.deck.cards));
      errors.push(...this.notableCardsErrors(source.fileName, source.deck.cards));
      const [key, titleError] = this.tagForFileName(source.fileName);
      if (!key) {
        errors.push(titleError ?? `File name "${source.fileName}" does not produce a tag.`);
        continue;
      }
      for (const owner of tagOwners.get(key) ?? []) {
        if (owner === source) {
          errors.push(`File "${source.fileName}" already uses the tag "${key}".`);
        } else {
          errors.push(
            `File "${source.fileName}" produces the tag "${key}", which is already a tag in "${owner.fileName}".`,
          );
        }
      }
      const earlier = seenFileKeys.get(key);
      if (earlier !== undefined) {
        errors.push(`Files "${earlier}" and "${source.fileName}" both produce the tag "${key}".`);
      } else {
        seenFileKeys.set(key, source.fileName);
      }
      fileTags.push({ source, key });
    }
    errors.push(...this.sharedSideErrors(sources));
    if (errors.length !== 0) {
      return [null, errors];
    }

    const tags: Record<string, string> = {};
    for (const source of sources) {
      for (const [key, value] of Object.entries(source.deck.tags ?? {})) {
        if (!Object.prototype.hasOwnProperty.call(tags, key)) {
          tags[key] = typeof value === 'string' ? value.trim() : value;
          continue;
        }
        if (typeof tags[key] === 'string' && typeof value === 'string') {
          tags[key] = this.mergeTagNote(tags[key], value);
        }
      }
    }
    for (const { source, key } of fileTags) {
      tags[key] = source.fileName;
    }

    const cards: FlashCard[] = [];
    let cardNumber = 1;
    for (const { source, key } of fileTags) {
      const newNumbers = new Map<number, number>();
      let next = cardNumber;
      for (const card of source.deck.cards) {
        newNumbers.set(card.cardNumber, next++);
      }
      for (const card of source.deck.cards) {
        cards.push(this.placeCard(card, cardNumber++, key, newNumbers));
      }
    }

    return [{
      deckName,
      deckInfo: newDeckInfo.trim(),
      settings: {},
      tags,
      cards,
    }, []];
  }

  /**
   * Files that already use a tag, as a glossary key or on a card.
   * A file is named once for each tag. The deck objects are the same
   * objects passed to merge, so a file can be told from another file
   * with the same name.
   */
  private static tagOwners(sources: DeckMergeSource[]): Map<string, DeckMergeSource[]> {
    const owners = new Map<string, DeckMergeSource[]>();
    const add = (source: DeckMergeSource, key: string) => {
      const files = owners.get(key) ?? [];
      if (!files.includes(source)) {
        files.push(source);
        owners.set(key, files);
      }
    };
    for (const source of sources) {
      for (const key of Object.keys(source.deck.tags ?? {})) {
        add(source, key);
      }
      for (const card of source.deck.cards ?? []) {
        for (const tag of card?.tags ?? []) {
          if (typeof tag === 'string') {
            add(source, tag);
          }
        }
      }
    }
    return owners;
  }

  /**
   * Joins two //// descriptions for the same tag.
   * The earlier file's text stays first. A blank line separates them.
   * An empty description adds nothing.
   */
  private static mergeTagNote(existing: string, incoming: string): string {
    const next = incoming.trim();
    if (!next) {
      return existing;
    }
    const previous = existing.trim();
    if (!previous) {
      return next;
    }
    return `${previous}\n\n${next}`;
  }

  private static placeCard(
    card: FlashCard,
    cardNumber: number,
    fileTag: string,
    newNumbers: Map<number, number>,
  ): FlashCard {
    const tags = [...(card.tags ?? [])];
    if (!tags.includes(fileTag)) {
      tags.push(fileTag);
    }
    const notableCards = (card.notableCards ?? []).flatMap(old => {
      const remapped = newNumbers.get(old);
      return remapped === undefined ? [] : [remapped];
    });
    return {
      ...card,
      cardNumber,
      tags,
      notableCards,
    };
  }

  private static notableCardsErrors(fileName: string, cards: FlashCard[]): string[] {
    const present = new Set<number>();
    for (const card of cards ?? []) {
      const number = card?.cardNumber as unknown;
      if (typeof number === 'number' && Number.isFinite(number)) {
        present.add(number);
      }
    }

    const errors: string[] = [];
    for (const card of cards ?? []) {
      const notable = card?.notableCards as unknown;
      const number = card?.cardNumber as unknown;
      const onCard = typeof number === 'number' && Number.isFinite(number)
        ? ` on card ${number}`
        : '';
      if (notable === undefined) {
        continue;
      }
      if (!Array.isArray(notable)) {
        errors.push(`File "${fileName}" has notable cards that are not a list${onCard}.`);
        continue;
      }
      const reported = new Set<number>();
      for (const entry of notable) {
        if (!this.isSafeInteger(entry)) {
          errors.push(
            `File "${fileName}"${onCard} has notable card ${this.notableEntryLabel(entry)}, which is not an integer.`,
          );
          continue;
        }
        if (present.has(entry) || reported.has(entry)) {
          continue;
        }
        reported.add(entry);
        errors.push(`File "${fileName}"${onCard} has notable card ${entry}, which is not a card in this file.`);
      }
    }
    return errors;
  }

  /**
   * A trimmed front is compared only with other fronts, and a trimmed back
   * only with other backs. An empty side is not a shared value. Cat and cat
   * are different. Each shared value is reported, and the deck is not stored.
   */
  private static sharedSideErrors(sources: DeckMergeSource[]): string[] {
    return [
      ...this.sharedTextErrors(sources, 'front'),
      ...this.sharedTextErrors(sources, 'back'),
    ];
  }

  private static sharedTextErrors(
    sources: DeckMergeSource[],
    side: 'front' | 'back',
  ): string[] {
    const filesForText = new Map<string, string[]>();
    const repeatedIn = new Map<string, string[]>();

    for (const source of sources) {
      const counts = new Map<string, number>();
      for (const card of source.deck.cards ?? []) {
        const text = this.sideText(card, side);
        if (!text) {
          continue;
        }
        counts.set(text, (counts.get(text) ?? 0) + 1);
      }
      for (const [text, count] of counts) {
        const files = filesForText.get(text) ?? [];
        files.push(source.fileName);
        filesForText.set(text, files);
        if (count > 1) {
          const repeated = repeatedIn.get(text) ?? [];
          repeated.push(source.fileName);
          repeatedIn.set(text, repeated);
        }
      }
    }

    const errors: string[] = [];
    for (const [text, files] of filesForText) {
      for (const fileName of repeatedIn.get(text) ?? []) {
        errors.push(`File "${fileName}" has the ${side} "${text}" on more than one card.`);
      }
      for (let index = 1; index < files.length; index++) {
        errors.push(`Files "${files[0]}" and "${files[index]}" both have the ${side} "${text}".`);
      }
    }
    return errors;
  }

  private static sideText(card: FlashCard, side: 'front' | 'back'): string {
    const value = side === 'front' ? card?.frontSide : card?.backSide;
    if (typeof value !== 'string') {
      return '';
    }
    return value.trim();
  }

  private static isSafeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value);
  }

  private static notableEntryLabel(entry: unknown): string {
    if (typeof entry === 'string') {
      return `"${entry}"`;
    }
    return String(entry);
  }

  private static cardNumberErrors(fileName: string, cards: FlashCard[]): string[] {
    const errors: string[] = [];
    const seen = new Set<number>();
    const reportedRepeats = new Set<number>();
    for (const card of cards) {
      const value = card?.cardNumber as unknown;
      if (value === undefined || value === null) {
        errors.push(`File "${fileName}" has a card with no card number.`);
        continue;
      }
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        errors.push(`File "${fileName}" has a card number that is not a number.`);
        continue;
      }
      if (seen.has(value)) {
        if (!reportedRepeats.has(value)) {
          reportedRepeats.add(value);
          errors.push(`File "${fileName}" has repeated card number ${value}.`);
        }
        continue;
      }
      seen.add(value);
    }
    return errors;
  }
}
