import { FlashCard } from '../../../core/services/models/flashcard';
import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import { FlashCardDeckCreate } from './flash-card-deck-create';

/**
 * Writes a deck as Create Deck text.
 * The text is returned only when Create Deck reads the same cards,
 * card numbers, notable cards, and tag glossary back from it.
 * This does not read files, does not touch the DOM, and does not
 * call GlobalStateService.
 */
export class FlashCardDeckTxt {

  public static write(deck: FlashCardDeck): [string | null, string[]] {
    const reasons = this.refusalReasons(deck);
    if (reasons.length > 0) {
      return [null, reasons];
    }

    const writtenTags = this.glossaryForWrite(deck);
    const text = this.textFor(deck, writtenTags);
    const name = deck.deckName.trim() || 'deck';
    const [parsed, errors] = FlashCardDeckCreate.createNewDeck(text, name);
    if (!parsed) {
      return [null, errors];
    }
    const differences = this.roundTripDifferences({ ...deck, tags: writtenTags }, parsed);
    if (differences.length > 0) {
      return [null, differences];
    }
    return [text, []];
  }

  /**
   * Backstop after Create Deck accepts the text.
   * Compares card order, card numbers, notable cards, card text, the tags
   * on each card, and the glossary. A difference names the card position
   * and the field, or the tag key.
   */
  private static roundTripDifferences(deck: FlashCardDeck, parsed: FlashCardDeck): string[] {
    const differences: string[] = [];
    if (deck.cards.length !== parsed.cards.length) {
      differences.push('The card list does not read back.');
    }
    const count = Math.min(deck.cards.length, parsed.cards.length);
    for (let i = 0; i < count; i++) {
      const card = deck.cards[i];
      const back = parsed.cards[i];
      const position = i + 1;
      this.differ(differences, position, 'cardNumber', card.cardNumber, back.cardNumber);
      this.differ(differences, position, 'notableCards', card.notableCards, back.notableCards);
      this.differ(differences, position, 'cardName', card.cardName, back.cardName);
      this.differ(differences, position, 'frontSide', card.frontSide, back.frontSide);
      this.differ(differences, position, 'backSide', card.backSide, back.backSide);
      this.differ(differences, position, 'primaryInfo', card.primaryInfo, back.primaryInfo);
      this.differ(differences, position, 'secondaryInfo', card.secondaryInfo, back.secondaryInfo);
      this.differ(differences, position, 'tags', card.tags, back.tags);
    }
    for (const key of Object.keys(deck.tags)) {
      if (!Object.prototype.hasOwnProperty.call(parsed.tags, key)) {
        differences.push(`Tag "${key}" is missing when read back.`);
      } else if (deck.tags[key] !== parsed.tags[key]) {
        differences.push(`Tag "${key}" description does not read back.`);
      }
    }
    for (const key of Object.keys(parsed.tags)) {
      if (!Object.prototype.hasOwnProperty.call(deck.tags, key)) {
        differences.push(`Tag "${key}" was not in the deck.`);
      }
    }
    return differences;
  }

  private static differ(
    differences: string[],
    position: number,
    field: string,
    left: unknown,
    right: unknown,
  ): void {
    const same = Array.isArray(left) && Array.isArray(right)
      ? this.sameSequence(left, right)
      : left === right;
    if (!same) {
      differences.push(`Card at position ${position} ${field} does not read back.`);
    }
  }

  /**
   * Reasons a deck cannot be read back. The sentences are locked by tests.
   * Cards are reported in array order, then glossary keys, then duplicate sides.
   */
  private static refusalReasons(deck: FlashCardDeck): string[] {
    if (!Array.isArray(deck.cards) || deck.cards.length === 0) {
      return ['The deck has no cards. Text for Create Deck needs at least one.'];
    }

    const reasons: string[] = [];
    const glossary = this.glossaryRecord(deck.tags);
    const present = new Set<number>();
    for (const card of deck.cards) {
      if (this.isHoldableInteger(card.cardNumber)) {
        present.add(card.cardNumber);
      }
    }

    const seen = new Set<number>();
    const reportedDuplicate = new Set<number>();
    let previous: number | null = null;
    deck.cards.forEach((card, index) => {
      const position = index + 1;
      const start = this.cardStart(card, position);
      if (!this.isHoldableInteger(card.cardNumber)) {
        reasons.push(`Card at position ${position} has a card number that is not an integer.`);
      } else if (seen.has(card.cardNumber)) {
        if (!reportedDuplicate.has(card.cardNumber)) {
          reportedDuplicate.add(card.cardNumber);
          reasons.push(`Card number ${card.cardNumber} is used more than once.`);
        }
      } else if (previous !== null && card.cardNumber < previous) {
        reasons.push(`Card number ${card.cardNumber} is out of order.`);
        seen.add(card.cardNumber);
      } else {
        seen.add(card.cardNumber);
        previous = card.cardNumber;
      }

      this.notableReasons(reasons, start, card.notableCards, present);
      this.textReasons(reasons, start, 'card name', card.cardName, false);
      this.textReasons(reasons, start, 'front', card.frontSide, true);
      this.textReasons(reasons, start, 'back', card.backSide, true);
      this.textReasons(reasons, start, 'primary info', card.primaryInfo, false);
      this.textReasons(reasons, start, 'secondary info', card.secondaryInfo, false);
      this.tagReasons(reasons, start, card.tags, glossary);
    });

    this.glossaryReasons(reasons, glossary);
    this.duplicateSideReasons(reasons, deck.cards);
    return reasons;
  }

  private static notableReasons(
    reasons: string[],
    start: string,
    notable: unknown,
    present: Set<number>,
  ): void {
    if (!Array.isArray(notable)) {
      reasons.push(`${start} notable cards are not a list.`);
      return;
    }
    let bad = false;
    const missing: number[] = [];
    const reportedMissing = new Set<number>();
    for (const entry of notable) {
      if (!this.isHoldableInteger(entry)) {
        bad = true;
        continue;
      }
      if (present.has(entry) || reportedMissing.has(entry)) {
        continue;
      }
      reportedMissing.add(entry);
      missing.push(entry);
    }
    if (bad) {
      reasons.push(`${start} has a notable card that is not an integer.`);
    }
    for (const value of missing) {
      reasons.push(`${start} has notable card ${value}, which is not a card in the deck.`);
    }
  }

  private static textReasons(
    reasons: string[],
    start: string,
    field: string,
    value: unknown,
    required: boolean,
  ): void {
    if (typeof value !== 'string') {
      reasons.push(required
        ? `${start} has an empty ${field}.`
        : `${start} ${field} would change when read back.`);
      return;
    }
    if (required && value.trim() === '') {
      reasons.push(`${start} has an empty ${field}.`);
      return;
    }
    if (value.trim() !== value) {
      reasons.push(`${start} ${field} would change when read back.`);
    }
    if (this.hasMarkerLine(value)) {
      reasons.push(`${start} ${field} contains a line the Create Deck parser would treat as a marker.`);
    }
    if (value.includes('\r')) {
      reasons.push(`${start} ${field} contains a carriage return.`);
    }
  }

  private static tagReasons(
    reasons: string[],
    start: string,
    tags: unknown,
    glossary: Record<string, unknown>,
  ): void {
    if (!Array.isArray(tags)) {
      reasons.push(`${start} tags are not a list.`);
      return;
    }

    const seenInvalid = new Set<string>();
    for (const tag of tags) {
      if (typeof tag === 'string' && /^[a-z0-9]+$/.test(tag)) {
        continue;
      }
      const shown = typeof tag === 'string' ? tag : String(tag);
      if (seenInvalid.has(shown)) {
        continue;
      }
      seenInvalid.add(shown);
      reasons.push(`${start} has tag "${shown}", which Create Deck cannot read.`);
    }

    const counts = new Map<string, number>();
    for (const tag of tags) {
      if (typeof tag !== 'string' || !/^[a-z0-9]+$/.test(tag)) {
        continue;
      }
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    for (const [tag, count] of counts) {
      if (count > 1) {
        reasons.push(`${start} lists tag "${tag}" more than once.`);
      }
    }

    const seen = new Set<string>();
    for (const tag of tags) {
      if (typeof tag !== 'string' || seen.has(tag)) {
        continue;
      }
      seen.add(tag);
      if (/^[a-z0-9]+$/.test(tag)) {
        continue;
      }
      if (!Object.prototype.hasOwnProperty.call(glossary, tag)) {
        reasons.push(`${start} uses tag "${tag}", which has no glossary entry.`);
      }
    }
  }

  private static glossaryReasons(reasons: string[], glossary: Record<string, unknown>): void {
    for (const key of Object.keys(glossary)) {
      if (!/^[a-z0-9]+$/.test(key)) {
        reasons.push(`Tag "${key}" in the glossary is not a Create Deck tag.`);
      }
      const description = glossary[key];
      if (typeof description !== 'string') {
        reasons.push(`Tag "${key}" description is not text.`);
        continue;
      }
      if (description.trim() !== description) {
        reasons.push(`Tag "${key}" description would change when read back.`);
      }
      if (this.hasMarkerLine(description)) {
        reasons.push(`Tag "${key}" description contains a line the Create Deck parser would treat as a marker.`);
      }
      if (description.includes('\r')) {
        reasons.push(`Tag "${key}" description contains a carriage return.`);
      }
    }
  }

  private static duplicateSideReasons(reasons: string[], cards: FlashCard[]): void {
    const frontRefs = new Map<string, string>();
    const backRefs = new Map<string, string>();
    cards.forEach((card, index) => {
      const position = index + 1;
      const start = this.cardStart(card, position);
      const ref = this.cardRef(card, position);
      const front = this.trimmedText(card.frontSide);
      const back = this.trimmedText(card.backSide);
      if (front !== null) {
        const earlier = frontRefs.get(front);
        if (earlier !== undefined) {
          reasons.push(`${start} front matches ${earlier}.`);
        } else {
          frontRefs.set(front, ref);
        }
      }
      if (back === null) {
        return;
      }
      const earlierBack = backRefs.get(back);
      if (earlierBack !== undefined) {
        reasons.push(`${start} back matches ${earlierBack}.`);
      } else {
        backRefs.set(back, ref);
      }
      const earlierFront = frontRefs.get(back);
      if (earlierFront !== undefined) {
        reasons.push(`${start} back matches the front of ${earlierFront}.`);
      }
    });
  }

  private static trimmedText(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }

  private static hasMarkerLine(text: string): boolean {
    return text.split(/\r\n|\n|\r/).some(line => line.startsWith('#') || line.startsWith('////'));
  }

  private static isHoldableInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value);
  }

  private static cardStart(card: FlashCard, position: number): string {
    if (typeof card.cardNumber === 'number' && Number.isInteger(card.cardNumber)) {
      return `Card number ${card.cardNumber}`;
    }
    return `Card at position ${position}`;
  }

  private static cardRef(card: FlashCard, position: number): string {
    if (typeof card.cardNumber === 'number' && Number.isInteger(card.cardNumber)) {
      return `card number ${card.cardNumber}`;
    }
    return `card at position ${position}`;
  }

  private static glossaryRecord(tags: FlashCardDeck['tags']): Record<string, unknown> {
    if (typeof tags === 'object' && tags !== null && !Array.isArray(tags)) {
      return tags as Record<string, unknown>;
    }
    return {};
  }

  /**
   * Existing glossary keys stay in their current order. A legal tag on a
   * card that is missing from the glossary is appended once, the first
   * time it is seen, with an empty description. The deck is not changed.
   */
  private static glossaryForWrite(deck: FlashCardDeck): Record<string, string> {
    const source = this.glossaryRecord(deck.tags);
    const tags: Record<string, string> = {};
    for (const key of Object.keys(source)) {
      const value = source[key];
      tags[key] = typeof value === 'string' ? value : '';
    }
    for (const card of deck.cards ?? []) {
      if (!Array.isArray(card?.tags)) {
        continue;
      }
      for (const tag of card.tags) {
        if (typeof tag !== 'string' || !/^[a-z0-9]+$/.test(tag)) {
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(tags, tag)) {
          continue;
        }
        tags[tag] = '';
      }
    }
    return tags;
  }

  /**
   * Marker alone on a line, text on the following lines.
   * Empty optional sections are left out. The card number is always written.
   * One blank line separates cards. The glossary follows the last card
   * after one blank line.
   */
  private static textFor(deck: FlashCardDeck, tags: Record<string, string>): string {
    const lines: string[] = [];
    deck.cards.forEach((card, index) => {
      if (index > 0) {
        lines.push('');
      }
      lines.push(...this.cardLines(card));
    });
    const glossary = this.glossaryLines(tags);
    if (glossary.length > 0 && lines.length > 0) {
      lines.push('');
    }
    lines.push(...glossary);
    return lines.join('\n');
  }

  private static cardLines(card: FlashCard): string[] {
    const lines: string[] = [];
    this.addSection(lines, '#', card.cardName);
    this.addSection(lines, '##', card.frontSide);
    this.addSection(lines, '###', card.backSide);
    if (card.tags.length > 0) {
      this.addSection(lines, '####', card.tags.join(' '));
    }
    this.addSection(lines, '#####', card.primaryInfo);
    this.addSection(lines, '######', card.secondaryInfo);
    this.addSection(lines, '#######', String(card.cardNumber));
    if (card.notableCards.length > 0) {
      this.addSection(lines, '########', card.notableCards.join(' '));
    }
    return lines;
  }

  private static glossaryLines(tags: Record<string, string>): string[] {
    const lines: string[] = [];
    for (const key of Object.keys(tags)) {
      lines.push(`//// ${key}`);
      if (tags[key] !== '') {
        lines.push(...tags[key].split('\n'));
      }
    }
    return lines;
  }

  private static addSection(lines: string[], marker: string, text: string): void {
    if (text === '') {
      return;
    }
    lines.push(marker);
    lines.push(...text.split('\n'));
  }

  private static sameSequence<T>(left: readonly T[], right: readonly T[]): boolean {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }
}
