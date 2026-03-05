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
  public static createNewDeck(newDeckContent: string,
                              newDeckName?: string):
                              [FlashCardDeck | null, Result<string, string>] {
    const normalizedDeckName = newDeckName?.trim();
    if (!normalizedDeckName) {
      return [null, { ok: false, error: 'Deck name is required.' }];
    }

    const lines = newDeckContent.split('\n\n').map((l) => l.trimEnd());

    // NOTE: deckName is now provided by the caller, not parsed from "#"
    const deckInfo = 'My Info';

    const cards: FlashCard[] = [];
    const deckTags: Record<string, string> = {};
    const usedFronts = new Set<string>();

    let cardNumber = 1;

    let current: ParseCard = this.newEmptyParseCard();

    const lineError = (lineNumber: number, message: string): Result<string, string> => {
      return { ok: false, error: `Line ${lineNumber}: ${message}` };
    };

    const finalizeCurrentCard = (lineNumberContext: number): Result<FlashCard, string> | null => {
      if (!current.started) return null;

      const front = current.frontLines.join('\n').trim();
      const back = current.backLines.join('\n').trim();
      const cardStartLine = current.startLine ?? lineNumberContext;

      if (front.length === 0 || back.length === 0) {
        return { ok: false, error: `Line ${cardStartLine}: Each card MUST have a non-empty front side and back side.` };
      }

      if (usedFronts.has(front)) {
        return { ok: false, error: `Line ${cardStartLine}: All front sides must be unique. Duplicate front: "${front}"` };
      }
      usedFronts.add(front);

      const flashCard: FlashCard = {
        cardNumber: cardNumber++,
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
    };

    for (let i = 0; i < lines.length; i++) {
      const lineNumber = i + 1;
      const raw = lines[i];
      const line = raw.trim();

      if (line.length === 0) continue;

      const hashCount = this.countInitialHashes(line);

      // Non-marker content must belong to an active card side
      if (hashCount === 0) {
        if (!current.started || current.currentSide === null) {
          return [null, lineError(lineNumber, 'Text content found outside of a card side. Use "##" for front and "###" for back.')];
        }
        if (current.currentSide === 'front') current.frontLines.push(line);
        if (current.currentSide === 'back') current.backLines.push(line);
        continue;
      }

      const payload = line.slice(hashCount).trimStart();

      if (hashCount === 1) {
        // "#" => start a new card and set the card title (NOT deck title)
        const finalized = finalizeCurrentCard(lineNumber);
        if (finalized && !finalized.ok) return [null, finalized];
        if (finalized && finalized.ok) cards.push(finalized.value);

        current = this.newEmptyParseCard();
        current.started = true;
        current.startLine = lineNumber;
        current.currentSide = null;
        current.cardTitle = payload.trim();
        continue;
      }

      if (hashCount === 2) {
        // "##" => marks the front side of a new card
        // Special case: if we already started a card via "#" and haven't begun front/back yet,
        // treat this as starting the front of THAT SAME card.
        const isTitleOnlyCard =
          current.started &&
          current.currentSide === null &&
          current.frontLines.length === 0 &&
          current.backLines.length === 0 &&
          current.seenMarkers.size === 0;

        if (!isTitleOnlyCard) {
          const finalized = finalizeCurrentCard(lineNumber);
          if (finalized && !finalized.ok) return [null, finalized];
          if (finalized && finalized.ok) cards.push(finalized.value);

          current = this.newEmptyParseCard();
          current.started = true;
          current.startLine = lineNumber;
        }

        current.currentSide = 'front';
        const once = this.markSeenMarkerOrError(current, 2, lineNumber);
        if (!once.ok) return [null, once];
        if (payload.length > 0) current.frontLines.push(payload);
        continue;
      }

      // For markers 3..6, we must be inside a card (card must have started)
      if (!current.started) {
        return [null, lineError(lineNumber, `Encountered "${'#'.repeat(hashCount)}" before starting a card. Use "##" (or "#") to begin a card.`)];
      }

      const seen = this.markSeenMarkerOrError(current, hashCount, lineNumber);
      if (!seen.ok) return [null, seen];

      if (hashCount === 3) {
        current.currentSide = 'back';
        if (payload.length > 0) current.backLines.push(payload);
        continue;
      }

      if (hashCount === 4) {
        const tagList = payload
          .split(/\s+/g)
          .map((t) => t.trim())
          .filter(Boolean);
        current.tags = Array.from(new Set(tagList));
        continue;
      }

      if (hashCount === 5) {
        current.primaryInfo = payload;
        continue;
      }

      if (hashCount === 6) {
        current.secondaryInfo = payload;
        continue;
      }

      return [null, lineError(lineNumber, `Unsupported header level "${'#'.repeat(hashCount)}". Use #..###### only.`)];
    }

    const finalized = finalizeCurrentCard(lines.length);
    if (finalized && !finalized.ok) return [null, finalized];
    if (finalized && finalized.ok) cards.push(finalized.value);

    const deck: FlashCardDeck = {
      deckName: normalizedDeckName,
      deckInfo,
      settings: {
        'practice-settings': FlashCardDeckPracticeSettings.defaultSettings(),
        'app-settings': FlashCardDeckAppSettings.defaultSettings(),
      },
      tags: deckTags,
      cards,
    };

    return [deck, { ok: true, value: 'createNewDeck successful' }];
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
