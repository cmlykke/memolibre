jest.mock('@angular/core', () => ({
  Injectable: () => (target: any) => target,
}));

import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';
import { FlashCard } from '../src/app/angular/core/services/models/flashcard';
import { FlashCardDeck } from '../src/app/angular/core/services/models/flashcarddeck';
import { DeckMergeSource } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-merge';
import { FlashCardDeckPracticeSettings } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-practice-settings';
import { FlashCardDeckAppSettings } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-app-settings';

const minimalContent = '## Front one\n### Back one\n\n## Front two\n### Back two';

describe('GlobalStateService.createNewDeckState', () => {
  let service: GlobalStateService;

  beforeEach(() => {
    service = new GlobalStateService();
  });

  it('returns ok:true and sets deck when valid name and content are provided', () => {
    // Regression: previously the success branch returned { ok: false, error: "error: No Deck name" }
    // even when the deck was created successfully.
    const result = service.createNewDeckState(minimalContent, 'My Deck', '');
    expect(result.ok).toBe(true);
    expect((result as any).value).toBe('Deck created successfully');
    expect(service.getState().practiceSession.deck).not.toBeNull();
    expect(service.getState().practiceSession.deck!.deckName).toBe('My Deck');
  });

  it('returns ok:false with "Deck name is required." when name is empty', () => {
    const result = service.createNewDeckState(minimalContent, '', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Deck name is required." when name is whitespace', () => {
    const result = service.createNewDeckState(minimalContent, '   ', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Please enter deck content." when content is empty', () => {
    const result = service.createNewDeckState('', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Please enter deck content." when content is whitespace', () => {
    const result = service.createNewDeckState('  \n\t', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows the no-card message and does not store a deck', () => {
    const result = service.createNewDeckState('//// math\nabout math', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe(
      'The deck must contain at least one card. Each card needs a ## front and a ### back.',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows text before the first section and does not store a deck', () => {
    const result = service.createNewDeckState('hello there', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Line 1: text before the first section');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows each parser error on its own line and does not store a deck', () => {
    const invalidContent = '## Dup Front\n### Dup Back\n\n## Dup Front\n### Dup Back';
    const result = service.createNewDeckState(invalidContent, 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe(
      'Line 4: Duplicate ## content\nLine 5: Duplicate ### content',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });
});

function mergeCard(cardNumber: number, frontSide: string): FlashCard {
  return {
    cardNumber,
    cardName: '',
    frontSide,
    backSide: `back ${cardNumber} of ${frontSide}`,
    primaryInfo: '',
    secondaryInfo: '',
    notableCards: [],
    dateOfLastReview: '2000-12-31',
    repetitionValue: 1,
    repetitionHistory: [0, 0, 0, 0, 0],
    tags: [],
  };
}

function mergeSource(fileName: string, fronts: string[]): DeckMergeSource {
  const deck: FlashCardDeck = {
    deckName: 'old name',
    deckInfo: 'old info',
    settings: {
      'practice-settings': { skipBackSide: 'true' },
      practiceHistory: { undoStack: 'keep-me', redoStack: 'keep-me' },
    },
    tags: {},
    cards: fronts.map((frontSide, index) => mergeCard(index + 1, frontSide)),
  };
  return { fileName, deck };
}

describe('GlobalStateService.mergeDecksState', () => {
  let service: GlobalStateService;
  const animals = mergeSource('animals.json', ['cat', 'dog']);
  const plants = mergeSource('plants.json', ['oak']);

  beforeEach(() => {
    service = new GlobalStateService();
  });

  it('stores two files under the form name with new numbers and file tags', () => {
    const result = service.mergeDecksState('Biology', 'notes', [animals, plants]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: true, value: 'Merged 2 files, 3 cards.' });
    expect(deck?.deckName).toBe('Biology');
    expect(deck?.cards.map(card => card.cardNumber)).toEqual([1, 2, 3]);
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['cat', 'dog', 'oak']);
    expect(deck?.cards.map(card => card.tags)).toEqual([
      ['animals'],
      ['animals'],
      ['plants'],
    ]);
  });

  it('stores default settings and drops the source practice history', () => {
    service.mergeDecksState('Biology', '', [animals, plants]);
    const deck = service.getFlashCardDeck();

    expect(deck?.settings['practice-settings']).toEqual(FlashCardDeckPracticeSettings.defaultSettings());
    expect(deck?.settings['app-settings']).toEqual(FlashCardDeckAppSettings.defaultSettings());
    expect(deck?.settings['practiceHistory']).toEqual({ undoStack: '', redoStack: '' });
    expect(service.getState().practiceHistory).toEqual({ undoStack: '', redoStack: '' });
  });

  it('leaves the previous deck in place when the name is missing', () => {
    service.createNewDeckState(minimalContent, 'My Deck', '');

    const result = service.mergeDecksState('   ', 'notes', [animals, plants]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: false, error: 'Deck name is required.' });
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
  });

  it('leaves the previous deck in place when file titles clash', () => {
    service.createNewDeckState(minimalContent, 'My Deck', '');

    const result = service.mergeDecksState('Biology', '', [
      mergeSource('a b.json', ['one']),
      mergeSource('ab.json', ['two']),
    ]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({
      ok: false,
      error: 'Files "a b.json" and "ab.json" both produce the tag "ab".',
    });
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
  });

  it('leaves the previous deck in place when a file name is not a tag', () => {
    service.createNewDeckState(minimalContent, 'My Deck', '');

    const result = service.mergeDecksState('Biology', '', [
      mergeSource('My Deck.json', ['one']),
    ]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({
      ok: false,
      error: 'File name "My Deck.json" produces the tag "MyDeck", which must contain only lowercase alphanumeric characters.',
    });
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
  });

  it('returns an error and leaves the previous deck when notable cards are not a list', () => {
    service.createNewDeckState(minimalContent, 'My Deck', '');
    const broken = mergeSource('animals.json', ['cat']);
    (broken.deck.cards[0] as { notableCards: unknown }).notableCards = 'cat';

    const result = service.mergeDecksState('Biology', '', [broken]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({
      ok: false,
      error: 'File "animals.json" has notable cards that are not a list on card 1.',
    });
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
  });

  it('leaves the previous deck in place when two files share a front', () => {
    service.createNewDeckState(minimalContent, 'My Deck', '');
    const animals = mergeSource('animals.json', ['cat']);
    const plants = mergeSource('plants.json', ['cat']);
    animals.deck.cards[0].backSide = 'meow';
    plants.deck.cards[0].backSide = 'purr';

    const result = service.mergeDecksState('Biology', '', [animals, plants]);
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({
      ok: false,
      error: 'Files "animals.json" and "plants.json" both have the front "cat".',
    });
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
  });
});

function startedCard(overrides: Partial<FlashCard> = {}): FlashCard {
  return {
    cardNumber: 5,
    cardName: 'Capital',
    frontSide: 'Capital of Australia',
    backSide: 'Canberra',
    primaryInfo: '1908',
    secondaryInfo: 'DMS',
    notableCards: [],
    dateOfLastReview: '2000-01-01',
    repetitionValue: 0,
    repetitionHistory: [0, 0, 0, 0, 0],
    tags: ['geography', 'countries'],
    ...overrides,
  };
}

describe('GlobalStateService.startDeckWithCard', () => {
  let service: GlobalStateService;

  beforeEach(() => {
    service = new GlobalStateService();
  });

  it('stores a deck with the given name, info, and one card', () => {
    const result = service.startDeckWithCard('Geography', 'Places', startedCard());
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: true, value: 'Deck created successfully' });
    expect(deck?.deckName).toBe('Geography');
    expect(deck?.deckInfo).toBe('Places');
    expect(deck?.cards).toHaveLength(1);
    expect(deck?.tags).toEqual({ geography: '', countries: '' });
    expect(deck?.settings['practice-settings']).toEqual(FlashCardDeckPracticeSettings.defaultSettings());
    expect(deck?.settings['app-settings']).toEqual(FlashCardDeckAppSettings.defaultSettings());
  });

  it('stores a blank name as Untitled deck', () => {
    const result = service.startDeckWithCard('   ', '', startedCard());
    const deck = service.getFlashCardDeck();

    expect(result.ok).toBe(true);
    expect(deck?.deckName).toBe('Untitled deck');
    expect(deck?.deckInfo).toBe('');
  });

  it('refuses a card the add-card function rejects and stores nothing', () => {
    const result = service.startDeckWithCard('Geography', 'Places', startedCard({ frontSide: '   ' }));

    expect(result).toEqual({ ok: false, error: 'Front side must be unique and non-empty' });
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('stores the card fields that were passed in, numbered 1', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());
    const card = service.getFlashCardDeck()?.cards[0];

    expect(card?.frontSide).toBe('Capital of Australia');
    expect(card?.backSide).toBe('Canberra');
    expect(card?.cardName).toBe('Capital');
    expect(card?.tags).toEqual(['geography', 'countries']);
    expect(card?.primaryInfo).toBe('1908');
    expect(card?.secondaryInfo).toBe('DMS');
    expect(card?.cardNumber).toBe(1);
  });

  it('refuses to start again when a deck is already open', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());

    const result = service.startDeckWithCard(
      'History',
      'Dates',
      startedCard({ frontSide: 'Capital of France', backSide: 'Paris' }),
    );
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: false, error: 'A deck is already open.' });
    expect(deck?.deckName).toBe('Geography');
    expect(deck?.deckInfo).toBe('Places');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Capital of Australia']);
  });

  it('appends a card through addCard and leaves the open deck name and info', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());

    const result = service.addCard(startedCard({
      cardNumber: 2,
      frontSide: 'Capital of France',
      backSide: 'Paris',
      cardName: 'France',
    }));
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: true, value: 'Card added successfully' });
    expect(deck?.deckName).toBe('Geography');
    expect(deck?.deckInfo).toBe('Places');
    expect(deck?.cards.map(card => card.frontSide)).toEqual([
      'Capital of Australia',
      'Capital of France',
    ]);
  });

  it('refuses a duplicate front, including when the new card uses an existing number', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());

    const result = service.addCard(startedCard({
      cardNumber: 1,
      frontSide: '  Capital of Australia  ',
      backSide: 'Sydney',
    }));
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: false, error: 'Front side already exists on another card.' });
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Capital of Australia']);
    expect(deck?.cards.map(card => card.backSide)).toEqual(['Canberra']);
  });

  it('refuses a duplicate back, including when the new card uses an existing number', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());

    const result = service.addCard(startedCard({
      cardNumber: 1,
      frontSide: 'Capital of France',
      backSide: '  Canberra  ',
    }));
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: false, error: 'Back side already exists on another card.' });
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Capital of Australia']);
    expect(deck?.cards.map(card => card.backSide)).toEqual(['Canberra']);
  });

  it('reports a duplicate front and a duplicate back together', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());

    const result = service.addCard(startedCard({
      cardNumber: 2,
      frontSide: 'Capital of Australia',
      backSide: 'Canberra',
    }));
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({
      ok: false,
      error: 'Front side already exists on another card.\nBack side already exists on another card.',
    });
    expect(deck?.cards).toHaveLength(1);
  });

  it('registers a new legal tag, keeps an existing description, and skips a tag the text format cannot read', () => {
    service.startDeckWithCard('Geography', 'Places', startedCard());
    const open = service.getFlashCardDeck()!;
    service.setFlashCardDeck({
      ...open,
      tags: { ...open.tags, geography: 'About places' },
    }, false);

    const result = service.addCard(startedCard({
      cardNumber: 2,
      frontSide: 'Capital of France',
      backSide: 'Paris',
      tags: ['geography', 'cities', 'MyDeck', 'cities'],
    }));
    const deck = service.getFlashCardDeck();

    expect(result).toEqual({ ok: true, value: 'Card added successfully' });
    expect(deck?.tags).toEqual({
      geography: 'About places',
      countries: '',
      cities: '',
    });
    expect(deck?.cards[1].tags).toEqual(['geography', 'cities', 'MyDeck', 'cities']);
  });
});
