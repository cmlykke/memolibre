import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import { FlashCard } from '../../../core/services/models/flashcard';
import { Result } from '../../../core/services/models/result';
import { FlashCardDeckPracticeSettings } from './flash-card-deck-practice-settings';
import { FlashCardDeckAppSettings } from './flash-card-deck-app-settings';

type ParseCard = {
  startLine: number | null;
  cardTitle: string;
  frontLines: string[];
  backLines: string[];
  tags: string[];
  primaryInfo: string;
  secondaryInfo: string;
  seenMarkers: Set<number>; // counts 2..6
  currentSide: 'front' | 'back' | null;
  started: boolean;
};



export class FlashCardDeckCreate {
  public static createNewDeck(
    newDeckContent: string,
    newDeckName?: string,
    newDeckInfo?: string,
  ): [FlashCardDeck | null, Result<string, string>] {
    const normalizedDeckName = newDeckName?.trim();
    if (!normalizedDeckName) {
      return [null, { ok: false, error: 'Deck name is required.' }];
    }

    const normalizedDeckInfo = (newDeckInfo ?? '').trim();
    const eachBlock = this.splitIntoBlocks(newDeckContent);

    const cards: FlashCard[] = [];
    const deckTags: Record<string, string> = {};
    const usedFronts = new Set<string>();
    let cardNumber = 1;

    let current: ParseCard = this.newEmptyParseCard();

    for (let i = 0; i < eachBlock.length; i++) {
      const lineNumber = i + 1;
      const raw = eachBlock[i];
      const line = raw.trim();

      if (line.length === 0) continue;

      const hashCount = this.countInitialHashes(line);

      const handled = this.handleLine({
        line,
        lineNumber,
        hashCount,
        current,
        cards,
        deckTags,
        usedFronts,
        nextCardNumber: () => cardNumber++,
      });

      if (!handled.ok) {
        const innerError = handled.error as { ok: false; error: string };
        return [null, { ok: false, error: innerError.error }];
      }

      current = handled.value.current;
      // cards/deckTags/usedFronts are mutated in-place; cardNumber is updated via nextCardNumber()
    }

    const finalized = this.finalizeCurrentCard({
      current,
      deckTags,
      usedFronts,
      nextCardNumber: () => cardNumber++,
      lineNumberContext: eachBlock.length,
    });
    if (finalized && !finalized.ok) return [null, { ok: false, error: finalized.error }];
    if (finalized && finalized.ok) cards.push(finalized.value);

    const deck: FlashCardDeck = {
      deckName: normalizedDeckName,
      deckInfo: normalizedDeckInfo, // NOTE: deckName is provided by the caller, not parsed from "#"
      settings: {
        'practice-settings': FlashCardDeckPracticeSettings.defaultSettings(),
        'app-settings': FlashCardDeckAppSettings.defaultSettings(),
      },
      tags: deckTags,
      cards,
    };

    return [deck, { ok: true, value: 'createNewDeck successful' }];
  }

  private static splitIntoBlocks(content: string): string[] {
    return content.split('\n\n').map((l) => l.trimEnd());
  }

  private static lineError(lineNumber: number, message: string): Result<string, string> {
    return { ok: false, error: `Line ${lineNumber}: ${message}` };
  }

  private static handleLine(args: {
    line: string;
    lineNumber: number;
    hashCount: number;
    current: ParseCard;
    cards: FlashCard[];
    deckTags: Record<string, string>;
    usedFronts: Set<string>;
    nextCardNumber: () => number;
  }): Result<{ current: ParseCard }, Result<string, string> | Result<FlashCard, string>> {
    const { line, lineNumber, hashCount } = args;

    // Non-marker content must belong to an active card side
    if (hashCount === 0) {
      const r = this.handleNonMarkerContent(args);
      if (!r.ok) return r;
      return { ok: true, value: { current: r.value.current } };
    }

    const payload = line.slice(hashCount).trimStart();

    if (hashCount === 1) {
      const r = this.handleMarker1_StartCardTitle({ ...args, payload });
      if (!r.ok) return r;
      return { ok: true, value: { current: r.value.current } };
    }

    if (hashCount === 2) {
      const r = this.handleMarker2_Front({ ...args, payload });
      if (!r.ok) return r;
      return { ok: true, value: { current: r.value.current } };
    }

    const r = this.handleMarkers3to6_AndValidate({ ...args, payload });
    if (!r.ok) return r;
    return { ok: true, value: { current: r.value.current } };
  }

  private static handleNonMarkerContent(args: {
    line: string;
    lineNumber: number;
    current: ParseCard;
  }): Result<{ current: ParseCard }, Result<string, string>> {
    const { line, lineNumber, current } = args;

    if (!current.started || current.currentSide === null) {
      return {
        ok: false,
        error: this.lineError(
          lineNumber,
          'Text content found outside of a card side. Use "##" for front and "###" for back.',
        ),
      };
    }

    if (current.currentSide === 'front') current.frontLines.push(line);
    if (current.currentSide === 'back') current.backLines.push(line);

    return { ok: true, value: { current } };
  }

  private static handleMarker1_StartCardTitle(args: {
    payload: string;
    lineNumber: number;
    current: ParseCard;
    cards: FlashCard[];
    deckTags: Record<string, string>;
    usedFronts: Set<string>;
    nextCardNumber: () => number;
  }): Result<{ current: ParseCard }, Result<FlashCard, string>> {
    const { payload, lineNumber, cards, deckTags, usedFronts, nextCardNumber } = args;
    let { current } = args;

    const finalized = this.finalizeCurrentCard({
      current,
      deckTags,
      usedFronts,
      nextCardNumber,
      lineNumberContext: lineNumber,
    });
    if (finalized && !finalized.ok) return { ok: false, error: finalized };
    if (finalized && finalized.ok) cards.push(finalized.value);

    current = this.newEmptyParseCard();
    current.started = true;
    current.startLine = lineNumber;
    current.currentSide = null;
    current.cardTitle = payload.trim();

    return { ok: true, value: { current } };
  }

  private static handleMarker2_Front(args: {
    payload: string;
    lineNumber: number;
    current: ParseCard;
    cards: FlashCard[];
    deckTags: Record<string, string>;
    usedFronts: Set<string>;
    nextCardNumber: () => number;
  }): Result<{ current: ParseCard }, Result<string, string> | Result<FlashCard, string>> {
    const { payload, lineNumber, cards, deckTags, usedFronts, nextCardNumber } = args;
    let { current } = args;

    // Special case: if we already started a card via "#" and haven't begun front/back yet,
    // treat this as starting the front of THAT SAME card.
    const isTitleOnlyCard =
      current.started &&
      current.currentSide === null &&
      current.frontLines.length === 0 &&
      current.backLines.length === 0 &&
      current.seenMarkers.size === 0;

    if (!isTitleOnlyCard) {
      const finalized = this.finalizeCurrentCard({
        current,
        deckTags,
        usedFronts,
        nextCardNumber,
        lineNumberContext: lineNumber,
      });
      if (finalized && !finalized.ok) return { ok: false, error: finalized };
      if (finalized && finalized.ok) cards.push(finalized.value);

      current = this.newEmptyParseCard();
      current.started = true;
      current.startLine = lineNumber;
    }

    current.currentSide = 'front';

    const once = this.markSeenMarkerOrError(current, 2, lineNumber);
    if (!once.ok) return { ok: false, error: once };

    if (payload.length > 0) current.frontLines.push(payload);

    return { ok: true, value: { current } };
  }

  private static handleMarkers3to6_AndValidate(args: {
    payload: string;
    line: string;
    lineNumber: number;
    hashCount: number;
    current: ParseCard;
  }): Result<{ current: ParseCard }, Result<string, string>> {
    const { payload, line, lineNumber, hashCount, current } = args;

    // For markers 3..6, we must be inside a card (card must have started)
    if (!current.started) {
      return {
        ok: false,
        error: this.lineError(
          lineNumber,
          `Encountered "${'#'.repeat(hashCount)}" before starting a card. Use "##" (or "#") to begin a card.`,
        ),
      };
    }

    const seen = this.markSeenMarkerOrError(current, hashCount, lineNumber);
    if (!seen.ok) return { ok: false, error: seen };

    if (hashCount === 3) {
      current.currentSide = 'back';
      if (payload.length > 0) current.backLines.push(payload);
      return { ok: true, value: { current } };
    }

    if (hashCount === 4) {
      const tagList = payload
        .split(/\s+/g)
        .map((t) => t.trim())
        .filter(Boolean);
      current.tags = Array.from(new Set(tagList));
      return { ok: true, value: { current } };
    }

    if (hashCount === 5) {
      current.primaryInfo = payload;
      return { ok: true, value: { current } };
    }

    if (hashCount === 6) {
      current.secondaryInfo = payload;
      return { ok: true, value: { current } };
    }

    return {
      ok: false,
      error: this.lineError(lineNumber, `Unsupported header level "${'#'.repeat(hashCount)}". Use #..###### only.`),
    };
  }

  private static finalizeCurrentCard(args: {
    current: ParseCard;
    deckTags: Record<string, string>;
    usedFronts: Set<string>;
    nextCardNumber: () => number;
    lineNumberContext: number;
  }): Result<FlashCard, string> | null {
    const { current, deckTags, usedFronts, nextCardNumber, lineNumberContext } = args;

    if (!current.started) return null;

    const front = current.frontLines.join('\n').trim();
    const back = current.backLines.join('\n').trim();
    const cardStartLine = current.startLine ?? lineNumberContext;

    if (front.length === 0 || back.length === 0) {
      return {
        ok: false,
        error: `Line ${cardStartLine}: Each card MUST have a non-empty front side and back side.`,
      };
    }

    if (usedFronts.has(front)) {
      return {
        ok: false,
        error: `Line ${cardStartLine}: All front sides must be unique. Duplicate front: "${front}"`,
      };
    }
    usedFronts.add(front);

    const flashCard: FlashCard = {
      cardNumber: nextCardNumber(),
      cardName: current.cardTitle,
      frontSide: front,
      backSide: back,
      primaryInfo: current.primaryInfo,
      secondaryInfo: current.secondaryInfo,
      notableCards: [],
      dateOfLastReview: '2000-12-31',
      repetitionValue: 0,
      repetitionHistory: [0, 0, 0, 0, 0],
      tags: [...current.tags],
    };

    current.tags.forEach((t) => {
      if (!deckTags[t]) deckTags[t] = t;
    });

    return { ok: true, value: flashCard };
  }

  private static newEmptyParseCard(): ParseCard {
    return {
      startLine: null,
      cardTitle: '',
      frontLines: [],
      backLines: [],
      tags: [],
      primaryInfo: '',
      secondaryInfo: '',
      seenMarkers: new Set<number>(),
      currentSide: null,
      started: false,
    };
  }

  private static markSeenMarkerOrError(card: ParseCard, hashCount: number, lineNumber: number): Result<true, string> {
    // We only track marker uniqueness for 2..6
    if (hashCount < 2 || hashCount > 6) return { ok: true, value: true };

    if (card.seenMarkers.has(hashCount)) {
      return {
        ok: false,
        error: `Line ${lineNumber}: Within a card, the marker "${'#'.repeat(hashCount)}" may occur only once.`,
      };
    }
    card.seenMarkers.add(hashCount);
    return { ok: true, value: true };
  }

  private static countInitialHashes(str: string): number {
    const match = str.match(/^#+/);
    return match ? match[0].length : 0;
  }
}
