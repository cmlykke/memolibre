import { FlashCardDeckMerge } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-merge';
import { FlashCard } from '../src/app/angular/core/services/models/flashcard';
import { FlashCardDeck } from '../src/app/angular/core/services/models/flashcarddeck';

describe('FlashCardDeckMerge.tagForFileName', () => {
  it('removes a .json suffix and the spaces in a lowercase title', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('my deck.json');

    expect(error).toBeNull();
    expect(key).toBe('mydeck');
  });

  it('removes a .JSON suffix in any letter case', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('my deck.JSON');

    expect(error).toBeNull();
    expect(key).toBe('mydeck');
  });

  it('keeps digits in the tag', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('chapter2.json');

    expect(error).toBeNull();
    expect(key).toBe('chapter2');
  });

  it('rejects an uppercase letter in the tag', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('My Deck.json');

    expect(key).toBeNull();
    expect(error).toBe(
      'File name "My Deck.json" produces the tag "MyDeck", which must contain only lowercase alphanumeric characters.',
    );
  });

  it('rejects a download name that is not a tag', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('2026-02-09_15:24_Spanish.json');

    expect(key).toBeNull();
    expect(error).toBe(
      'File name "2026-02-09_15:24_Spanish.json" produces the tag "2026-02-09_15:24_Spanish", which must contain only lowercase alphanumeric characters.',
    );
  });

  it('does not strip .json when it is not the final suffix, then rejects that key', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('notes.json.bak');

    expect(key).toBeNull();
    expect(error).toBe(
      'File name "notes.json.bak" produces the tag "notes.json.bak", which must contain only lowercase alphanumeric characters.',
    );
  });

  it('rejects a name that is only the suffix', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('.json');

    expect(key).toBeNull();
    expect(error).toBe('File name ".json" does not produce a tag.');
  });

  it('rejects a name that is only whitespace and the suffix', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('   .json');

    expect(key).toBeNull();
    expect(error).toBe('File name "   .json" does not produce a tag.');
  });

  it('rejects a name that contains a character outside lowercase letters and digits', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('café.json');

    expect(key).toBeNull();
    expect(error).toBe(
      'File name "café.json" produces the tag "café", which must contain only lowercase alphanumeric characters.',
    );
  });

  it('uses only the file name', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('animals.json');

    expect(error).toBeNull();
    expect(key).toBe('animals');
  });
});

function card(fields: Partial<FlashCard>): FlashCard {
  return {
    cardNumber: 0,
    cardName: '',
    frontSide: '',
    backSide: '',
    primaryInfo: '',
    secondaryInfo: '',
    notableCards: [],
    dateOfLastReview: '2000-12-31',
    repetitionValue: 0,
    repetitionHistory: [0, 0, 0, 0, 0],
    tags: [],
    ...fields,
  };
}

function source(
  fileName: string,
  cards: FlashCard[],
  tags: Record<string, string> = {},
): { fileName: string; deck: FlashCardDeck } {
  return {
    fileName,
    deck: {
      deckName: 'source name',
      deckInfo: 'source info',
      settings: { 'practice-settings': { skipBackSide: 'true' } },
      tags,
      cards,
    },
  };
}

describe('FlashCardDeckMerge.merge', () => {
  const animals = source('animals.json', [
    card({
      cardNumber: 2,
      frontSide: 'cat',
      tags: ['pets'],
      notableCards: [5],
      repetitionValue: 3,
    }),
    card({
      cardNumber: 5,
      frontSide: 'dog',
      tags: [],
      notableCards: [],
    }),
  ], { pets: 'about pets' });

  const plants = source('plants.json', [
    card({
      cardNumber: 1,
      frontSide: 'oak',
      tags: [],
      notableCards: [],
    }),
  ], { pets: 'garden notes', leaf: 'green' });

  it('concatenates the worked example in file order and renumbers from 1', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('  Biology  ', '  notes  ', [animals, plants]);

    expect(errors).toEqual([]);
    expect(deck?.deckName).toBe('Biology');
    expect(deck?.deckInfo).toBe('notes');
    expect(deck?.settings).toEqual({});
    expect(deck?.tags).toEqual({
      pets: 'about pets\n\ngarden notes',
      leaf: 'green',
      animals: 'animals.json',
      plants: 'plants.json',
    });
    expect(deck?.cards.map(entry => entry.cardNumber)).toEqual([1, 2, 3]);
    expect(deck?.cards.map(entry => entry.frontSide)).toEqual(['cat', 'dog', 'oak']);
    expect(deck?.cards.map(entry => entry.notableCards)).toEqual([[2], [], []]);
    expect(deck?.cards.map(entry => entry.tags)).toEqual([
      ['pets', 'animals'],
      ['animals'],
      ['plants'],
    ]);
    expect(deck?.cards[0].repetitionValue).toBe(3);

    animals.deck.cards[0].notableCards.push(9);
    expect(deck?.cards[0].notableCards).toEqual([2]);
    animals.deck.cards[0].notableCards.pop();
  });

  it('stores an empty info string', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '   ', [plants]);

    expect(errors).toEqual([]);
    expect(deck?.deckInfo).toBe('');
  });

  it('returns no deck when the name is missing or whitespace', () => {
    expect(FlashCardDeckMerge.merge('   ', 'notes', [animals])).toEqual(
      [null, ['Deck name is required.']],
    );
    expect(FlashCardDeckMerge.merge('', 'notes', [animals])).toEqual(
      [null, ['Deck name is required.']],
    );
  });

  it('returns no deck when no files are selected', () => {
    expect(FlashCardDeckMerge.merge('Biology', '', [])).toEqual(
      [null, ['Select at least one JSON deck.']],
    );
  });

  it('returns no deck when a card number is missing and names the file', () => {
    const broken = source('animals.json', [card({ frontSide: 'cat' })]);
    delete (broken.deck.cards[0] as Partial<FlashCard>).cardNumber;

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [broken]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File "animals.json" has a card with no card number.']);
  });

  it('returns no deck when a card number is not a number and names the file', () => {
    const broken = source('plants.json', [card({ frontSide: 'oak' })]);
    (broken.deck.cards[0] as { cardNumber: unknown }).cardNumber = '1';

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [broken]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File "plants.json" has a card number that is not a number.']);
  });

  it('returns no deck when a card number is repeated and names the file', () => {
    const broken = source('animals.json', [
      card({ cardNumber: 2, frontSide: 'cat' }),
      card({ cardNumber: 2, frontSide: 'dog' }),
    ]);

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [broken, plants]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File "animals.json" has repeated card number 2.']);
  });

  it('returns no deck when one file has the same front on two cards', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', backSide: 'one' }),
        card({ cardNumber: 2, frontSide: '  cat  ', backSide: 'two' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" has the front "cat" on more than one card.',
    ]);
  });

  it('returns no deck when one file has the same back on two cards', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', backSide: 'tail' }),
        card({ cardNumber: 2, frontSide: 'dog', backSide: '  tail  ' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" has the back "tail" on more than one card.',
    ]);
  });

  it('returns no deck when two files share a front', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', backSide: 'one' }),
      ]),
      source('plants.json', [
        card({ cardNumber: 1, frontSide: 'cat', backSide: 'two' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'Files "animals.json" and "plants.json" both have the front "cat".',
    ]);
  });

  it('returns no deck when two files share a back', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', backSide: 'leaf' }),
      ]),
      source('plants.json', [
        card({ cardNumber: 1, frontSide: 'oak', backSide: 'leaf' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'Files "animals.json" and "plants.json" both have the back "leaf".',
    ]);
  });

  it('keeps Cat and cat as different fronts', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'Cat', backSide: 'one' }),
        card({ cardNumber: 2, frontSide: 'cat', backSide: 'two' }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards.map(entry => entry.frontSide)).toEqual(['Cat', 'cat']);
  });

  it('returns no deck when a notable entry is a word', () => {
    const broken = card({ cardNumber: 4, frontSide: 'cat' });
    (broken as { notableCards: unknown }).notableCards = ['x'];

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [broken]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" on card 4 has notable card "x", which is not an integer.',
    ]);
  });

  it('returns no deck when a notable entry is a fraction', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 4, frontSide: 'cat', notableCards: [1.5] }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" on card 4 has notable card 1.5, which is not an integer.',
    ]);
  });

  it('returns no deck when a notable number is not a card in the same file', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 2, frontSide: 'cat', notableCards: [5, 7] }),
        card({ cardNumber: 5, frontSide: 'dog' }),
      ]),
      source('plants.json', [
        card({ cardNumber: 7, frontSide: 'oak' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" on card 2 has notable card 7, which is not a card in this file.',
    ]);
  });

  it('points a notable card at the card\'s own new number', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 4, frontSide: 'cat', notableCards: [4] }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards.map(entry => entry.cardNumber)).toEqual([1]);
    expect(deck?.cards.map(entry => entry.notableCards)).toEqual([[1]]);
  });

  it('remaps each file on its own when card numbers overlap', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 10, frontSide: 'cat', notableCards: [30, 10, 20] }),
        card({ cardNumber: 30, frontSide: 'dog', notableCards: [10] }),
        card({ cardNumber: 20, frontSide: 'bird', notableCards: [30] }),
      ]),
      source('plants.json', [
        card({ cardNumber: 10, frontSide: 'oak', notableCards: [30, 10] }),
        card({ cardNumber: 30, frontSide: 'fern', notableCards: [10] }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards.map(entry => entry.frontSide)).toEqual(['cat', 'dog', 'bird', 'oak', 'fern']);
    expect(deck?.cards.map(entry => entry.cardNumber)).toEqual([1, 2, 3, 4, 5]);
    expect(deck?.cards.map(entry => entry.notableCards)).toEqual([
      [2, 1, 3],
      [1],
      [2],
      [5, 4],
      [4],
    ]);
  });

  it('keeps a repeated notable number as two references', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 4, frontSide: 'cat', notableCards: [4, 4] }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards[0].notableCards).toEqual([1, 1]);
  });

  it('returns no deck when notable cards are present but not a list', () => {
    const asText = card({ cardNumber: 4, frontSide: 'cat' });
    (asText as { notableCards: unknown }).notableCards = '4';
    const asNumber = card({ cardNumber: 5, frontSide: 'dog' });
    (asNumber as { notableCards: unknown }).notableCards = 5;
    const asObject = card({ cardNumber: 6, frontSide: 'bird' });
    (asObject as { notableCards: unknown }).notableCards = { 0: 6 };
    const asNull = card({ cardNumber: 1, frontSide: 'oak' });
    (asNull as { notableCards: unknown }).notableCards = null;

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [asText, asNumber, asObject]),
      source('plants.json', [asNull]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" has notable cards that are not a list on card 4.',
      'File "animals.json" has notable cards that are not a list on card 5.',
      'File "animals.json" has notable cards that are not a list on card 6.',
      'File "plants.json" has notable cards that are not a list on card 1.',
    ]);
  });

  it('names the file when notable cards are not a list and the card has no number', () => {
    const broken = card({ frontSide: 'cat' });
    delete (broken as Partial<FlashCard>).cardNumber;
    (broken as { notableCards: unknown }).notableCards = 'nope';

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [broken]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "animals.json" has a card with no card number.',
      'File "animals.json" has notable cards that are not a list.',
    ]);
  });

  it('treats a missing notable list as empty', () => {
    const bare = card({ cardNumber: 3, frontSide: 'cat', notableCards: [3] });
    delete (bare as Partial<FlashCard>).notableCards;

    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [bare]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards[0].notableCards).toEqual([]);
  });

  it('remaps the next file from 1 when the first file has no cards', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', []),
      source('plants.json', [
        card({ cardNumber: 4, frontSide: 'oak', notableCards: [4] }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards.map(entry => entry.cardNumber)).toEqual([1]);
    expect(deck?.cards[0].notableCards).toEqual([1]);
  });

  it('joins duplicate tag notes with a blank line, first file first', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [card({ cardNumber: 1 })], { pets: 'about pets', size: '   ' }),
      source('plants.json', [card({ cardNumber: 1 })], { pets: 'garden notes', leaf: 'green', size: 'large' }),
      source('fungi.json', [card({ cardNumber: 1 })], { pets: 'about pets', size: '' }),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.tags.pets).toBe('about pets\n\ngarden notes\n\nabout pets');
    expect(deck?.tags.size).toBe('large');
    expect(deck?.tags.leaf).toBe('green');
    expect(Object.keys(deck?.tags ?? {})).toEqual(['pets', 'size', 'leaf', 'animals', 'plants', 'fungi']);
  });

  it('appends the file tag after the tags the card already has', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', tags: ['pets'] }),
        card({ cardNumber: 2, frontSide: 'dog', tags: ['pets'] }),
      ]),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards.map(entry => entry.tags)).toEqual([
      ['pets', 'animals'],
      ['pets', 'animals'],
    ]);
  });

  it('returns no deck when the file tag is already on a card in the same file', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [
        card({ cardNumber: 1, frontSide: 'cat', tags: ['animals'] }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File "animals.json" already uses the tag "animals".']);
  });

  it('returns no deck when the file tag is already on a card in another file', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('notes.json', [
        card({ cardNumber: 1, frontSide: 'cat', tags: ['plants'] }),
      ]),
      source('plants.json', [
        card({ cardNumber: 1, frontSide: 'oak' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "plants.json" produces the tag "plants", which is already a tag in "notes.json".',
    ]);
  });

  it('returns no deck when the file tag is already in another file glossary', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('notes.json', [
        card({ cardNumber: 1, frontSide: 'cat' }),
      ], { plants: 'green' }),
      source('plants.json', [
        card({ cardNumber: 1, frontSide: 'oak' }),
      ]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File "plants.json" produces the tag "plants", which is already a tag in "notes.json".',
    ]);
  });

  it('returns no deck when two file names produce the same tag', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('a b.json', [card({ cardNumber: 1 })]),
      source('ab.json', [card({ cardNumber: 1 })]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['Files "a b.json" and "ab.json" both produce the tag "ab".']);
  });

  it('returns no deck when a file name is not a tag', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('My Deck.json', [card({ cardNumber: 1 })]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File name "My Deck.json" produces the tag "MyDeck", which must contain only lowercase alphanumeric characters.',
    ]);
  });

  it('returns no deck when the file tag is already in a deck', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', [card({ cardNumber: 1 })], { animals: 'animals.json' }),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File "animals.json" already uses the tag "animals".']);
  });

  it('returns no deck when a file name produces no tag', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('.json', [card({ cardNumber: 1 })]),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual(['File name ".json" does not produce a tag.']);
  });

  it('registers the file tag when the file has no cards', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('animals.json', []),
    ]);

    expect(errors).toEqual([]);
    expect(deck?.cards).toEqual([]);
    expect(deck?.tags).toEqual({ animals: 'animals.json' });
  });

  it('returns every title error in source order', () => {
    const [deck, errors] = FlashCardDeckMerge.merge('Biology', '', [
      source('.json', []),
      source('animals.json', [], { animals: 'about animals' }),
      source('café.json', []),
    ]);

    expect(deck).toBeNull();
    expect(errors).toEqual([
      'File name ".json" does not produce a tag.',
      'File "animals.json" already uses the tag "animals".',
      'File name "café.json" produces the tag "café", which must contain only lowercase alphanumeric characters.',
    ]);
  });
});
