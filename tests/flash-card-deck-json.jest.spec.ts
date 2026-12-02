import { FlashCardDeckJson } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-json';

const minimalDeck = {
  deckName: 'Biology',
  deckInfo: 'notes',
  settings: {},
  tags: {},
  cards: [{ cardNumber: 1, frontSide: 'front', backSide: 'back' }],
};

describe('FlashCardDeckJson.read', () => {
  it('returns the deck when the five fields are present', () => {
    const [deck, error] = FlashCardDeckJson.read(JSON.stringify(minimalDeck));

    expect(error).toBeNull();
    expect(deck).toEqual(minimalDeck);
  });

  it('returns no deck when cards is missing', () => {
    const withoutCards = {
      deckName: minimalDeck.deckName,
      deckInfo: minimalDeck.deckInfo,
      settings: minimalDeck.settings,
      tags: minimalDeck.tags,
    };
    const [deck, error] = FlashCardDeckJson.read(JSON.stringify(withoutCards));

    expect(deck).toBeNull();
    expect(error).toBe(FlashCardDeckJson.shapeError);
  });

  it('returns no deck when deckName is not a string', () => {
    const [deck, error] = FlashCardDeckJson.read(JSON.stringify({
      ...minimalDeck,
      deckName: 4,
    }));

    expect(deck).toBeNull();
    expect(error).toBe(FlashCardDeckJson.shapeError);
  });

  it('returns no deck when tags is an array', () => {
    const [deck, error] = FlashCardDeckJson.read(JSON.stringify({
      ...minimalDeck,
      tags: ['pets'],
    }));

    expect(deck).toBeNull();
    expect(error).toBe(FlashCardDeckJson.shapeError);
  });

  it('returns no deck and the syntax message for broken JSON', () => {
    const [deck, error] = FlashCardDeckJson.read('{');

    expect(deck).toBeNull();
    expect(error).toBe(FlashCardDeckJson.syntaxError);
    expect(error).not.toBe(FlashCardDeckJson.shapeError);
  });

  it('returns the deck when cards is empty', () => {
    const [deck, error] = FlashCardDeckJson.read(JSON.stringify({
      ...minimalDeck,
      cards: [],
    }));

    expect(error).toBeNull();
    expect(deck?.cards).toEqual([]);
    expect(deck?.deckName).toBe('Biology');
  });
});
