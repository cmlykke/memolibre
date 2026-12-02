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
    const text = this.textFor(deck);
    const name = deck.deckName.trim() || 'deck';
    const [parsed, errors] = FlashCardDeckCreate.createNewDeck(text, name);
    if (!parsed) {
      return [null, errors];
    }

    const differences: string[] = [];
    if (deck.cards.length !== parsed.cards.length) {
      differences.push('The card list does not read back.');
    }
    const count = Math.min(deck.cards.length, parsed.cards.length);
    for (let i = 0; i < count; i++) {
      const card = deck.cards[i];
      const back = parsed.cards[i];
      const position = i + 1;
      if (card.cardNumber !== back.cardNumber) {
        differences.push(`Card at position ${position} cardNumber does not read back.`);
      }
      if (!this.sameSequence(card.notableCards, back.notableCards)) {
        differences.push(`Card at position ${position} notableCards does not read back.`);
      }
      if (card.cardName !== back.cardName) {
        differences.push(`Card at position ${position} cardName does not read back.`);
      }
      if (card.frontSide !== back.frontSide) {
        differences.push(`Card at position ${position} frontSide does not read back.`);
      }
      if (card.backSide !== back.backSide) {
        differences.push(`Card at position ${position} backSide does not read back.`);
      }
      if (card.primaryInfo !== back.primaryInfo) {
        differences.push(`Card at position ${position} primaryInfo does not read back.`);
      }
      if (card.secondaryInfo !== back.secondaryInfo) {
        differences.push(`Card at position ${position} secondaryInfo does not read back.`);
      }
      if (!this.sameSequence(card.tags, back.tags)) {
        differences.push(`Card at position ${position} tags do not read back.`);
      }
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
    if (differences.length > 0) {
      return [null, differences];
    }
    return [text, []];
  }

  /**
   * Marker alone on a line, text on the following lines.
   * Empty optional sections are left out. The card number is always written.
   * One blank line separates cards. The glossary follows the last card
   * after one blank line.
   */
  private static textFor(deck: FlashCardDeck): string {
    const lines: string[] = [];
    deck.cards.forEach((card, index) => {
      if (index > 0) {
        lines.push('');
      }
      lines.push(...this.cardLines(card));
    });
    const glossary = this.glossaryLines(deck.tags);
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
