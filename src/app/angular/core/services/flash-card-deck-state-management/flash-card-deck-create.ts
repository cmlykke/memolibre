import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import { FlashCard } from '../../../core/services/models/flashcard';
import { Result } from '../../../core/services/models/result';
import { FlashCardDeckPracticeSettings } from './flash-card-deck-practice-settings';
import { FlashCardDeckAppSettings } from './flash-card-deck-app-settings';

type ParseCard = {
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
  public static createNewDeck(newDeckContent: string): [FlashCardDeck | null, Result<string, string>] {
    const lines = newDeckContent.split('\n').map((l) => l.trimEnd());

    let deckName: string | null = null;
    const deckInfo = 'My Info';

    const cards: FlashCard[] = [];
    const deckTags: Record<string, string> = {};
    const usedFronts = new Set<string>();

    let cardNumber = 1;

    let current: ParseCard = this.newEmptyParseCard();

    const finalizeCurrentCard = (): Result<FlashCard, string> | null => {
      if (!current.started) return null;

      const front = current.frontLines.join('\n').trim();
      const back = current.backLines.join('\n').trim();

      if (front.length === 0 || back.length === 0) {
        return { ok: false, error: 'Each card MUST have a non-empty front side and back side.' };
      }

      if (usedFronts.has(front)) {
        return { ok: false, error: `All front sides must be unique. Duplicate front: "${front}"` };
      }
      usedFronts.add(front);

      const flashCard: FlashCard = {
        cardNumber: cardNumber++,
        cardName: '',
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
      const raw = lines[i];
      const line = raw.trim();

      if (line.length === 0) continue;

      const hashCount = this.countInitialHashes(line);

      // Non-marker content must belong to an active card side
      if (hashCount === 0) {
        if (!current.started || current.currentSide === null) {
          return [null, { ok: false, error: 'Text content found outside of a card side. Use "##" for front and "###" for back.' }];
        }
        if (current.currentSide === 'front') current.frontLines.push(line);
        if (current.currentSide === 'back') current.backLines.push(line);
        continue;
      }

      const payload = line.slice(hashCount).trimStart();

      // # or ## => new card boundary
      if (hashCount === 1 || hashCount === 2) {
        const finalized = finalizeCurrentCard();
        if (finalized && !finalized.ok) return [null, finalized];
        if (finalized && finalized.ok) cards.push(finalized.value);

        current = this.newEmptyParseCard();

        if (hashCount === 1) {
          // title is voluntary; only first # sets the deck title
          if (deckName === null && payload.trim().length > 0) deckName = payload.trim();
          // A "#" still starts a new card (as requested), but does not start a side.
          current.started = true;
          current.currentSide = null;
          continue;
        }

        // hashCount === 2 => start front side of new card
        current.started = true;
        current.currentSide = 'front';
        const once = this.markSeenMarkerOrError(current, 2);
        if (!once.ok) return [null, once];
        if (payload.length > 0) current.frontLines.push(payload);
        continue;
      }

      // For markers 3..6, we must be inside a card (card must have started)
      if (!current.started) {
        return [null, { ok: false, error: `Encountered "${'#'.repeat(hashCount)}" before starting a card. Use "##" (or "#") to begin a card.` }];
      }

      // Each marker count 2..6 must occur only once per card (stricter than "within each side")
      const seen = this.markSeenMarkerOrError(current, hashCount);
      if (!seen.ok) return [null, seen];

      if (hashCount === 3) {
        // back side marker
        current.currentSide = 'back';
        if (payload.length > 0) current.backLines.push(payload);
        continue;
      }

      if (hashCount === 4) {
        // tags (space separated)
        const tagList = payload
          .split(/\s+/g)
          .map((t) => t.trim())
          .filter(Boolean);
        current.tags = Array.from(new Set(tagList));
        continue;
      }

      if (hashCount === 5) {
        // primary info
        current.primaryInfo = payload;
        continue;
      }

      if (hashCount === 6) {
        // secondary info
        current.secondaryInfo = payload;
        continue;
      }

      // Any other number of hashes is not supported by the spec
      return [null, { ok: false, error: `Unsupported header level "${'#'.repeat(hashCount)}". Use #..###### only.` }];
    }

    // finalize last card
    const finalized = finalizeCurrentCard();
    if (finalized && !finalized.ok) return [null, finalized];
    if (finalized && finalized.ok) cards.push(finalized.value);

    const deck: FlashCardDeck = {
      deckName: (deckName ?? 'My Deck').trim().length > 0 ? (deckName ?? 'My Deck') : 'My Deck',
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

  private static markSeenMarkerOrError(card: ParseCard, hashCount: number): Result<true, string> {
    // We only track marker uniqueness for 2..6
    if (hashCount < 2 || hashCount > 6) return { ok: true, value: true };

    if (card.seenMarkers.has(hashCount)) {
      return {
        ok: false,
        error: `Within a card, the marker "${'#'.repeat(hashCount)}" may occur only once.`,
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
