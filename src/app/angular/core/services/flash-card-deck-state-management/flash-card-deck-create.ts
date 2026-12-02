import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import { FlashCard } from '../../../core/services/models/flashcard';

/**
 * A card section is a line that starts with 1–8 '#' characters.
 * Blank lines belong to the current section. A later '#' or '##' starts
 * another card. '////' starts the glossary and ends the cards.
 * '#######' is an optional card number after the back.
 * '########' is an optional notable-card list after that.
 */
export class FlashCardDeckCreate {

  public static verifyNewDeckContent(input: string): string[] {
    return this.parseDeck(input).errors;
  }

  public static createNewDeck(
    newDeckContent: string,
    newDeckName?: string,
    newDeckInfo?: string,
  ): [FlashCardDeck | null, string[]] {
    const normalizedDeckName = newDeckName?.trim();
    const normalizedDeckInfo = newDeckInfo?.trim();

    if (!normalizedDeckName) {
      return [null, ['Deck name is required.']];
    }
    if (!newDeckContent.trim()) {
      return [null, ['Please enter deck content.']];
    }

    const parsed = this.parseDeck(newDeckContent);
    if (parsed.errors.length !== 0) {
      return [null, parsed.errors];
    }

    const deckTags: Record<string, string> = {};
    parsed.cards.forEach(card => {
      card.tags.forEach(tag => {
        deckTags[tag] = tag;
      });
    });
    for (const entry of parsed.glossary) {
      deckTags[entry.name] = entry.description;
    }

    const deck: FlashCardDeck = {
      deckName: normalizedDeckName,
      deckInfo: normalizedDeckInfo || '',
      settings: {},
      tags: deckTags,
      cards: parsed.cards,
    };
    return [deck, []];
  }

  private static parseDeck(input: string): { cards: FlashCard[]; glossary: { name: string; description: string }[]; errors: string[] } {
    const lines = input.split(/\r?\n/);
    const errors: string[] = [];
    const cards: FlashCard[] = [];
    const sectionLines: { front: number; back: number }[] = [];
    const cardNumbers: { text: string | null; line: number }[] = [];
    const notableLists: { text: string | null; line: number }[] = [];
    const glossary: { name: string; description: string }[] = [];
    const tagSections: TagSourceLine[][] = [];

    let card: OpenCard | null = null;
    let skipSection = false;
    let inGlossary = false;
    let gloss: { lineNo: number; name: string; lines: string[]; validName: boolean } | null = null;
    const closeCard = () => {
      if (!card) return;
      this.finishSection(card);
      const frontMissing = !card.hasFront || card.front.trim() === '';
      const backMissing = !card.hasBack || card.back.trim() === '';
      if (frontMissing && !card.reportedMissingFront) {
        errors.push(`Line ${card.frontLine || card.startLine}: card must have a non-empty front side (##)`);
      }
      if (backMissing && !card.reportedMissingBack) {
        errors.push(`Line ${card.backLine || card.startLine}: card must have a non-empty back side (###)`);
      }
      if (!frontMissing && !backMissing) {
        sectionLines.push({ front: card.frontLine, back: card.backLine });
        cardNumbers.push({ text: card.numberText, line: card.numberLine });
        notableLists.push({ text: card.notableText, line: card.notableLine });
        cards.push(this.toFlashCard(card, 0));
      }
      card = null;
      skipSection = false;
    };

    const closeGloss = () => {
      if (!gloss || !gloss.validName) {
        gloss = null;
        return;
      }
      glossary.push({ name: gloss.name, description: gloss.lines.join('\n').trim() });
      gloss = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNo = i + 1;

      if (line.startsWith('////')) {
        closeCard();
        inGlossary = true;
        closeGloss();
        const rest = line.slice(4).trim();
        const words = rest.length === 0 ? [] : rest.split(/\s+/);
        const name = words.length === 1 ? words[0] : '';
        const validName = /^[a-z0-9]+$/.test(name);
        gloss = { lineNo, name: validName ? name : '', lines: [], validName };
        continue;
      }

      if (inGlossary) {
        if (/^(#{9,})/.test(line)) {
          errors.push(`Line ${lineNo}: hash len not 1-8`);
        } else if (/^(#+)/.test(line)) {
          errors.push(`Line ${lineNo}: card section after the glossary`);
        } else if (gloss) {
          gloss.lines.push(line);
        }
        continue;
      }

      if (/^(#{9,})/.test(line)) {
        errors.push(`Line ${lineNo}: hash len not 1-8`);
        continue;
      }

      const marker = line.match(/^(#{1,8})(.*)$/);
      if (!marker) {
        if (card && card.section && !skipSection) {
          card.buffer.push(line);
          if (card.section === 'tags') {
            tagSections[tagSections.length - 1].push({ lineNo, text: line });
          }
        } else if (!card && line.trim() !== '') {
          errors.push(`Line ${lineNo}: text before the first section`);
        }
        continue;
      }

      const level = marker[1].length;
      const rest = marker[2];
      skipSection = false;

      if (level === 1 || (level === 2 && (!card || card.hasFront))) {
        closeCard();
        card = this.startCard(level, lineNo, rest);
        continue;
      }

      if (!card) {
        errors.push(level === 3
          ? `Line ${lineNo}: back side (###) without a corresponding front side (##)`
          : `Line ${lineNo}: section out of order`);
        skipSection = true;
        continue;
      }

      if (!card.hasFront && level >= 3) {
        errors.push(`Line ${lineNo}: missing front side (##)`);
        card.reportedMissingFront = true;
        if (level === 3) this.openSection(card, level, lineNo, rest);
        else skipSection = true;
        continue;
      }

      if (level === 3 && card.hasBack) {
        errors.push(`Line ${lineNo}: back side (###) without a corresponding front side (##)`);
        skipSection = true;
        continue;
      }

      if (!card.hasBack && level > 3) {
        errors.push(`Line ${lineNo}: back side (###) must come before this section`);
        card.reportedMissingBack = true;
        skipSection = true;
        continue;
      }

      if (level <= card.level) {
        errors.push(`Line ${lineNo}: section out of order`);
        skipSection = true;
        continue;
      }

      this.openSection(card, level, lineNo, rest);
      if (level === 4) {
        const section: TagSourceLine[] = [];
        if (rest.length > 0) section.push({ lineNo, text: rest });
        tagSections.push(section);
      }
    }

    closeCard();
    closeGloss();

    const numbersOk = this.assignCardNumbers(cards, cardNumbers, sectionLines, errors);

    const presentNumbers = new Set(cards.map(card => card.cardNumber));
    for (let n = 0; n < cards.length; n++) {
      const source = notableLists[n];
      if (source.text === null) {
        continue;
      }
      const parsed = this.readNotableCards(source.text);
      if (parsed === null) {
        errors.push(`Line ${source.line}: notable cards must be integers.`);
        continue;
      }
      cards[n].notableCards = parsed;
      if (!numbersOk) {
        continue;
      }
      const reported = new Set<number>();
      for (const value of parsed) {
        if (presentNumbers.has(value) || reported.has(value)) {
          continue;
        }
        reported.add(value);
        errors.push(`Line ${source.line}: notable card ${value} is not a card in the deck.`);
      }
    }

    const frontSeen = new Set<string>();
    const frontLine = new Map<string, number>();
    const backSeen = new Set<string>();
    for (let n = 0; n < cards.length; n++) {
      const built = cards[n];
      if (frontSeen.has(built.frontSide)) {
        errors.push(`Line ${sectionLines[n].front}: Duplicate ## content`);
      } else {
        frontSeen.add(built.frontSide);
        frontLine.set(built.frontSide, sectionLines[n].front);
      }
      if (backSeen.has(built.backSide)) {
        errors.push(`Line ${sectionLines[n].back}: Duplicate ### content`);
      } else {
        backSeen.add(built.backSide);
      }
    }
    for (let n = 0; n < cards.length; n++) {
      const match = frontLine.get(cards[n].backSide);
      if (match !== undefined) {
        errors.push(`Line ${sectionLines[n].back}: Cross duplicate of the front on line ${match}`);
      }
    }

    errors.push(...this.verifyTagGlossaryRules(input, tagSections));
    if (cards.length === 0 && errors.length === 0 && input.trim() !== '') {
      errors.push('The deck must contain at least one card. Each card needs a ## front and a ### back.');
    }
    return { cards, glossary, errors };
  }

  private static startCard(level: number, lineNo: number, rest: string): OpenCard {
    const card = this.emptyCard(lineNo);
    this.openSection(card, level, lineNo, rest);
    return card;
  }

  private static emptyCard(startLine: number): OpenCard {
    return {
      startLine,
      level: 0,
      title: '',
      front: '',
      back: '',
      tags: '',
      primary: '',
      secondary: '',
      hasFront: false,
      hasBack: false,
      frontLine: 0,
      backLine: 0,
      reportedMissingFront: false,
      reportedMissingBack: false,
      numberText: null,
      numberLine: 0,
      notableText: null,
      notableLine: 0,
      section: null,
      buffer: [],
    };
  }

  private static openSection(card: OpenCard, level: number, lineNo: number, rest: string): void {
    this.finishSection(card);
    card.level = level;
    const sections = ['title', 'front', 'back', 'tags', 'primary', 'secondary', 'number', 'notable'] as const;
    card.section = sections[level - 1] ?? null;
    card.buffer = rest.length > 0 ? [rest] : [];
    if (level === 7) {
      card.numberLine = lineNo;
    }
    if (level === 8) {
      card.notableLine = lineNo;
    }
    if (level === 2) {
      card.hasFront = true;
      card.frontLine = lineNo;
    }
    if (level === 3) {
      card.hasBack = true;
      card.backLine = lineNo;
    }
  }

  private static finishSection(card: OpenCard): void {
    if (!card.section) return;
    const text = card.buffer.join('\n').trim();
    if (card.section === 'title') card.title = text;
    else if (card.section === 'front') card.front = text;
    else if (card.section === 'back') card.back = text;
    else if (card.section === 'tags') card.tags = text;
    else if (card.section === 'primary') card.primary = text;
    else if (card.section === 'secondary') card.secondary = text;
    else if (card.section === 'number') card.numberText = text;
    else if (card.section === 'notable') card.notableText = text;
    card.buffer = [];
    card.section = null;
  }

  private static toFlashCard(card: OpenCard, cardNumber: number): FlashCard {
    return {
      cardNumber,
      cardName: card.title,
      frontSide: card.front,
      backSide: card.back,
      primaryInfo: card.primary,
      secondaryInfo: card.secondary,
      notableCards: [],
      dateOfLastReview: '2000-12-31',
      repetitionValue: 0,
      repetitionHistory: [0, 0, 0, 0, 0],
      tags: this.parseTags(card.tags),
    };
  }

  /**
   * Tag glossary rules:
   * each #### section the card parser accepts holds zero or more
   * lowercase-alphanumeric tags, with no repeats inside that section.
   * Each unique accepted tag needs exactly one //// line. That line is
   * the tag alone. A description below it is optional. A #### line the
   * card parser rejects contributes no tags.
   */
  private static verifyTagGlossaryRules(input: string, tagSections: TagSourceLine[][]): string[] {
    const lines = input.split(/\r?\n/);
    const errors: string[] = [];

    const tagLine = new Map<string, number>();
    const tagOrder: string[] = [];

    const collectTags = (text: string, lineNo: number, sectionTags: Set<string>) => {
      for (const tag of text.trim().split(/\s+/).filter(part => part.length > 0)) {
        if (!/^[a-z0-9]+$/.test(tag)) {
          errors.push(`Line ${lineNo}: tag "${tag}" must contain only lowercase alphanumeric characters`);
          continue;
        }
        if (sectionTags.has(tag)) {
          errors.push(`Line ${lineNo}: duplicate tag "${tag}"`);
          continue;
        }
        sectionTags.add(tag);
        if (!tagLine.has(tag)) {
          tagLine.set(tag, lineNo);
          tagOrder.push(tag);
        }
      }
    };

    for (const section of tagSections) {
      const sectionTags = new Set<string>();
      for (const source of section) {
        collectTags(source.text, source.lineNo, sectionTags);
      }
    }

    const slashLines = new Map<string, number[]>();
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].startsWith('////')) continue;
      const rest = lines[i].slice(4).trim();
      const words = rest.length === 0 ? [] : rest.split(/\s+/);
      if (words.length !== 1) {
        errors.push(`Line ${i + 1}: //// line must be followed by exactly one word, the tag`);
        continue;
      }
      if (!/^[a-z0-9]+$/.test(words[0])) {
        errors.push(`Line ${i + 1}: tag "${words[0]}" must contain only lowercase alphanumeric characters`);
        continue;
      }
      const found = slashLines.get(words[0]) ?? [];
      found.push(i + 1);
      slashLines.set(words[0], found);
    }

    for (const tag of tagOrder) {
      const refs = slashLines.get(tag) ?? [];
      if (refs.length === 0) {
        errors.push(`Line ${tagLine.get(tag)}: tag "${tag}" must have exactly one //// line`);
      } else if (refs.length > 1) {
        for (let extra = 1; extra < refs.length; extra++) {
          errors.push(`Line ${refs[extra]}: duplicate //// line for tag "${tag}"`);
        }
      }
    }

    return errors;
  }

  /**
   * Sets every card number once the cards are known.
   * A file with no number section uses 1, 2, 3, ...
   * Otherwise every card must carry one integer, with no repeats
   * and each number greater than the ones before it.
   * Returns false when any of those checks fail.
   */
  private static assignCardNumbers(
    cards: FlashCard[],
    sources: { text: string | null; line: number }[],
    sectionLines: { front: number; back: number }[],
    errors: string[],
  ): boolean {
    const anyNumber = sources.some(source => source.text !== null);
    if (!anyNumber) {
      cards.forEach((card, index) => {
        card.cardNumber = index + 1;
      });
      return true;
    }

    const used = new Map<number, number>();
    let highest: { value: number; line: number } | null = null;
    let ok = true;
    for (let n = 0; n < cards.length; n++) {
      const source = sources[n];
      if (source.text === null) {
        ok = false;
        errors.push(`Line ${sectionLines[n].front}: every card needs a number (#######) once any card has one.`);
        continue;
      }
      const parsed = this.readCardNumber(source.text);
      if (parsed === null) {
        ok = false;
        errors.push(`Line ${source.line}: card number must be one integer.`);
        continue;
      }
      const earlier = used.get(parsed);
      if (earlier !== undefined) {
        ok = false;
        errors.push(`Line ${source.line}: card number ${parsed} is already used on line ${earlier}.`);
        continue;
      }
      if (highest !== null && parsed < highest.value) {
        ok = false;
        errors.push(`Line ${source.line}: card number ${parsed} is out of order after line ${highest.line}.`);
        used.set(parsed, source.line);
        continue;
      }
      used.set(parsed, source.line);
      highest = { value: parsed, line: source.line };
      cards[n].cardNumber = parsed;
    }
    return ok;
  }

  /**
   * One base-10 integer. No leading zero and no decimal point.
   * A leading minus is allowed.
   */
  private static readCardNumber(text: string): number | null {
    if (!/^(0|-?[1-9]\d*)$/.test(text)) {
      return null;
    }
    const value = Number(text);
    return Number.isSafeInteger(value) ? value : null;
  }

  /**
   * Notable cards are integers separated by whitespace.
   * An empty section is an empty list. One bad token rejects the list.
   */
  private static readNotableCards(text: string): number[] | null {
    if (text === '') {
      return [];
    }
    const values: number[] = [];
    for (const token of text.split(/\s+/)) {
      const parsed = this.readCardNumber(token);
      if (parsed === null) {
        return null;
      }
      values.push(parsed);
    }
    return values;
  }

  private static parseTags(tagsStr: string): string[] {
    if (!tagsStr.trim()) return [];
    return tagsStr
      .trim()
      .split(/\s+/)
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .filter((item, index, self) => self.indexOf(item) === index);
  }
}

interface TagSourceLine {
  lineNo: number;
  text: string;
}

interface OpenCard {
  startLine: number;
  level: number;
  title: string;
  front: string;
  back: string;
  tags: string;
  primary: string;
  secondary: string;
  hasFront: boolean;
  hasBack: boolean;
  frontLine: number;
  backLine: number;
  reportedMissingFront: boolean;
  reportedMissingBack: boolean;
  numberText: string | null;
  numberLine: number;
  notableText: string | null;
  notableLine: number;
  section: 'title' | 'front' | 'back' | 'tags' | 'primary' | 'secondary' | 'number' | 'notable' | null;
  buffer: string[];
}
