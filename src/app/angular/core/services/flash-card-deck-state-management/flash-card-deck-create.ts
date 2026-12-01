import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import { FlashCard } from '../../../core/services/models/flashcard';
import { Result } from '../../../core/services/models/result';
import { FlashCardDeckPracticeSettings } from './flash-card-deck-practice-settings';
import { FlashCardDeckAppSettings } from './flash-card-deck-app-settings';

export class FlashCardDeckCreate {


  private static splitIntoBlocks(content: string): string[] {
    return content
      .split(/\r?\n\r?\n/)
      .map(l => l.trimEnd());
  }


  public static verifyNewDeckContent(input: string): string[] {
    const blocks = this.splitIntoBlocks(input);
    const errors: string[] = [];
    const frontNorms: string[] = [];
    const backNorms: string[] = [];
    const blockPrefixLens: number[] = [];
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (!block.trim()) continue;
      // Check for lines with more than 6 leading hashes (invalid)
      for (const line of block.split(/\r?\n/)) {
        const trimmed = line.trimStart();
        const tooManyMatch = trimmed.match(/^(#{7,})/);
        if (tooManyMatch) {
          errors.push(`Block ${i + 1}: hash len not 1-6`);
          break;
        }
      }
      const parsed = this.parseHashString(block);
      for (const key of parsed.keys()) {
        const hlen = key.length - 1;
        if (hlen > 6 || hlen < 1) {
          errors.push(`Block ${i + 1}: hash len not 1-6`);
        }
      }
      if (parsed.size > 0) {
        const sortedKeys = Array.from(parsed.keys()).sort((a, b) => parseInt(a.slice(-1)) - parseInt(b.slice(-1)));
        const firstKey = sortedKeys[0];
        const prefixLen = firstKey.length - 1;
        blockPrefixLens.push(prefixLen);
      }
      let front = '';
      let back = '';
      for (const [key, value] of parsed) {
        const prefix = key.slice(0, -1);
        if (prefix === '##') {
          front = value.trim();
        } else if (prefix === '###') {
          back = value.trim();
        }
      }
      if (front) frontNorms.push(front);
      if (back) backNorms.push(back);
    }
    // dups front
    const frontCount = new Map();
    for (const f of frontNorms) {
      const c = frontCount.get(f) || 0;
      frontCount.set(f, c + 1);
    }
    for (const [f, c] of frontCount) {
      if (c > 1) errors.push(`Duplicate ## normalized content`);
    }
    // dups back
    const backCount = new Map();
    for (const b of backNorms) {
      const c = backCount.get(b) || 0;
      backCount.set(b, c + 1);
    }
    for (const [b, c] of backCount) {
      if (c > 1) errors.push(`Duplicate ### normalized content`);
    }
    // cross
    const frontSet = new Set(frontNorms);
    const backSet = new Set(backNorms);
    for (const f of frontSet) {
      if (backSet.has(f)) {
        errors.push(`Cross duplicate between ## and ###`);
        break;
      }
    }
    // order validation
    if (blockPrefixLens.length >= 2) {
      for (let j = 1; j < blockPrefixLens.length; j++) {
        if (blockPrefixLens[j] === 3 && blockPrefixLens[j - 1] === 1) {
          errors.push(`Block ${j + 1}: missing front side (##) after title`);
        }
        if (j >= 2 && blockPrefixLens[j] === 3 && blockPrefixLens[j - 1] === 3 && blockPrefixLens[j - 2] === 2) {
          errors.push(`Block ${j + 1}: invalid new subsection start (### after prev)`);
        }
      }
    }
    errors.push(...this.verifyTagGlossaryRules(input));
    return errors;
  }

  /**
   * Tag glossary rules for verifyNewDeckContent:
   * from the first //// line onward, no '#' character is allowed;
   * every unique lowercase-alphanumeric #### tag needs exactly one //// line.
   */
  private static verifyTagGlossaryRules(input: string): string[] {
    const lines = input.split(/\r?\n/);
    const errors: string[] = [];

    const firstSlash = lines.findIndex(line => line.startsWith('////'));
    if (firstSlash !== -1) {
      for (let i = firstSlash; i < lines.length; i++) {
        if (lines[i].includes('#')) {
          errors.push(`Line ${i + 1}: # character on or after a //// line`);
        }
      }
    }

    const tagLine = new Map<string, number>();
    const tagOrder: string[] = [];
    let collectingTags = false;

    const collectTags = (text: string, lineNo: number) => {
      for (const tag of text.trim().split(/\s+/).filter(part => part.length > 0)) {
        if (!/^[a-z0-9]+$/.test(tag)) {
          errors.push(`Line ${lineNo}: tag "${tag}" must contain only lowercase alphanumeric characters`);
          continue;
        }
        if (!tagLine.has(tag)) {
          tagLine.set(tag, lineNo);
          tagOrder.push(tag);
        }
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const tagHeading = line.match(/^####([^#].*)?$/);
      if (tagHeading) {
        collectingTags = true;
        collectTags(tagHeading[1] ?? '', i + 1);
        continue;
      }
      if (!collectingTags) continue;
      const endsSection = line.length === 0 || line.startsWith('////') || /^(#{1,6})/.test(line);
      if (endsSection) {
        collectingTags = false;
        continue;
      }
      collectTags(line, i + 1);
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

    const hasTagHeading = lines.some(line => /^####([^#]|$)/.test(line));
    if (hasTagHeading) {
      for (let i = 0; i < lines.length; i++) {
        if (!lines[i].startsWith('////')) continue;
        let hasContent = false;
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].length === 0) break;
          if (lines[j].trim().length > 0) hasContent = true;
        }
        if (!hasContent) {
          errors.push(`Line ${i + 1}: //// ref without following content`);
        }
      }
    }

    return errors;
  }

  public static createNewDeck(
    newDeckContent: string,
    newDeckName?: string,
    newDeckInfo?: string,
  ): [FlashCardDeck | null, string[]] {
    const normalizedDeckName = newDeckName?.trim();
    const normalizedDeckInfo = newDeckInfo?.trim();

    if (!normalizedDeckName) {
      return [null, []];
    }
    const deckContentErrors: string[] = this.verifyNewDeckContent(newDeckContent);
    if (deckContentErrors.length != 0) {
      return [null, deckContentErrors];
    }

    const cards: FlashCard[] = [];
    var allErrors: string[] = [];

    const eachBlock = this.splitIntoBlocks(newDeckContent);
    const allLines = newDeckContent.split(/\r?\n/);
    // Compute the starting line number (1-based) of each block
    const blockStartLines: number[] = [];
    {
      let lineIdx = 0;
      for (const block of eachBlock) {
        blockStartLines.push(lineIdx + 1);
        lineIdx += block.split(/\r?\n/).length + 1; // +1 for the blank separator
      }
    }
    const cardLineNumbers: number[] = [];
    let cardNumber = 1;
    for (let i = 0; i < eachBlock.length; i++) {
      const block = eachBlock[i];
      if (!block.trim() || block.trim().startsWith('////')) continue;
      const cardAndErrors: [FlashCard, string[]] = this.createCard(block, cardNumber++);
      cards.push(cardAndErrors[0]);
      cardLineNumbers.push(blockStartLines[i]);
      allErrors.push(...cardAndErrors[1]);
    }

    const duplicates: string[] = this.findDuplicateFlashcardContent(cards, cardLineNumbers);
    allErrors.push(...duplicates);

    const deckTags: Record<string, string> = {};
    cards.forEach(card => {
      card.tags.forEach(tag => {
        deckTags[tag] = tag;
      });
    });

    // Parse //// sections and override tag values with their descriptions
    for (const block of eachBlock) {
      const trimmed = block.trim();
      if (trimmed.startsWith('////')) {
        const lines = trimmed.split(/\r?\n/);
        const tagName = lines[0].slice(4).trim();
        const description = lines.slice(1).join('\n').trim();
        if (tagName) {
          deckTags[tagName] = description;
        }
      }
    }

    const deck: FlashCardDeck = {
      deckName: normalizedDeckName,
      deckInfo: normalizedDeckInfo || "",
      settings: {},
      tags: deckTags,
      cards: cards
    }

    return [deck, allErrors];
  }


  private static createCard(input: string, carnumber: number): [FlashCard, string[]]  {

    var cardNumber_local = carnumber;
    var cardName_local = "";
    var frontSide_local = "";
    var backSide_local = "";
    var primaryInfo_local = "";
    var secondaryInfo_local = "";
    var tags_local = "";

    const resultFromParsing: Map<string, string> = this.parseHashString(input);

    var errorString: string[] = [];
    var unimportantErrors: string[] = [];

    for (const key of resultFromParsing.keys()) {
      const keyTrimmed = key.slice(0, -1);
      const value = resultFromParsing.get(key);

      cardName_local = this.assignIfFirst(keyTrimmed, "#", value, cardName_local, unimportantErrors);
      frontSide_local = this.assignIfFirst(keyTrimmed, "##", value, frontSide_local, errorString);
      backSide_local = this.assignIfFirst(keyTrimmed, "###", value, backSide_local, errorString);
      tags_local = this.assignIfFirst(keyTrimmed, "####", value, tags_local, unimportantErrors);
      primaryInfo_local = this.assignIfFirst(keyTrimmed, "#####", value, primaryInfo_local, unimportantErrors);
      secondaryInfo_local = this.assignIfFirst(keyTrimmed, "######", value, secondaryInfo_local, unimportantErrors);
    }

    const card: FlashCard = {
      cardNumber: cardNumber_local,
      cardName: cardName_local,
      frontSide: frontSide_local,
      backSide: backSide_local,
      primaryInfo: primaryInfo_local,
      secondaryInfo: secondaryInfo_local,
      notableCards: [],
      dateOfLastReview: "2000-12-31",
      repetitionValue: 0,
      repetitionHistory: [0, 0, 0, 0, 0],
      tags: this.parseTags(tags_local)
    };
    return [card, errorString];
  }

  private static parseHashString(input: string): Map<string, string> {
    const result = new Map<string, string>();
    let index = 1;

    const lines = input.split('\n');
    let currentHashCount = 0;
    let currentContentLines: string[] = [];

    const flushSection = () => {
      if (currentHashCount > 0) {
        const content = currentContentLines.join('\n').trim();
        if (content.length > 0) {
          const key = '#'.repeat(currentHashCount) + index;
          result.set(key, content);
          index++;
        }
        currentHashCount = 0;
        currentContentLines = [];
      }
    };

    for (const line of lines) {
      // Check if line starts with 1-6 '#' (and is not more than 6)
      const hashMatch = line.match(/^(#{1,6})(.*)/);
      if (hashMatch) {
        flushSection();
        currentHashCount = hashMatch[1].length;
        const rest = hashMatch[2].trim();
        if (rest.length > 0) {
          currentContentLines.push(rest);
        }
      } else if (line.startsWith('////')) {
        // //// line signals end of card block
        flushSection();
      } else {
        if (currentHashCount > 0) {
          currentContentLines.push(line);
        }
      }
    }

    flushSection();

    return result;
  }

  private static parseTags(tagsStr: string): string[] {
    if (!tagsStr.trim()) return [];
    return tagsStr
      .trim()
      .split(/\s+/)
      .map(t => t.trim())
      .filter(t => t.length > 0)
      .filter((item, index, self) => self.indexOf(item) === index);
  }

  /**
   * Tries to assign a value to a local variable if it's still null.
   * If the variable is already set, adds the value to errorString instead.
   */
  private static assignIfFirst(
    keyTrimmed: string,
    expectedPrefix: string,
    value: string | undefined,
    target: string,
    errorString: string[]
  ): string {
    if (keyTrimmed === expectedPrefix && value) {
      return value.trim();
    }
    return target;
  }

  /**
   * Checks for duplicate (frontSide, backSide) combinations across all flashcards.
   * Returns an array of warning/error messages for each duplicate found.
   * If no duplicates → returns empty array.
   */
  private static findDuplicateFlashcardContent(cards: FlashCard[], cardLineNumbers?: number[]): string[] {
    const messages: string[] = [];

    // Map: "front|||back" → list of {cardNumber, lineNumber} for cards that have this exact pair
    const contentToCards = new Map<string, { cardNumber: number; lineNumber: number }[]>();

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      // Using a delimiter unlikely to appear in real content
      const key = `${card.frontSide}|||${card.backSide}`;

      if (!contentToCards.has(key)) {
        contentToCards.set(key, []);
      }

      contentToCards.get(key)!.push({
        cardNumber: card.cardNumber,
        lineNumber: cardLineNumbers ? cardLineNumbers[i] : 0
      });
    }

    // Now look for entries that appear more than once
    for (const [key, entries] of contentToCards.entries()) {
      if (entries.length > 1) {
        const [front, back] = key.split('|||');
        const sorted = entries.sort((a, b) => a.cardNumber - b.cardNumber);
        const nums = sorted.map(e => e.cardNumber).join(", ");
        const lines = sorted.map(e => e.lineNumber).join(", ");

        messages.push(
          `Duplicate content found in cards ${nums} (starting at lines ${lines}):\n` +
          `  Front: "${front}"\n` +
          `  Back:  "${back}"`
        );
      }
    }

    return messages;
  }

}
