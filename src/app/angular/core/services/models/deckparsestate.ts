
// Add this right after ParseCard (before the class)
import {FlashCard} from './flashcard';
import {ParseCard} from './parsecard';

export type DeckParseState = {
  cards: FlashCard[];
  deckTags: Record<string, string>;
  usedFronts: Set<string>;
  cardNumber: number;
  current: ParseCard;
};
