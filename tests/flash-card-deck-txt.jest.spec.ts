import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';
import { FlashCardDeckTxt } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-txt';
import { FlashCard } from '../src/app/angular/core/services/models/flashcard';
import { FlashCardDeck } from '../src/app/angular/core/services/models/flashcarddeck';

function deckFrom(content: string, name = 'name', info = ''): FlashCardDeck {
  const [deck, errors] = FlashCardDeckCreate.createNewDeck(content, name, info);
  expect(errors).toEqual([]);
  if (!deck) {
    throw new Error(errors.join('\n'));
  }
  return deck;
}

describe('FlashCardDeckTxt.write', () => {
  it('writes a front and a back with card numbers and no notable list', () => {
    const deck = deckFrom('## Front one\n### Back one\n\n## Front two\n### Back two');
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toBe(
      '##\n' +
      'Front one\n' +
      '###\n' +
      'Back one\n' +
      '#######\n' +
      '1\n' +
      '\n' +
      '##\n' +
      'Front two\n' +
      '###\n' +
      'Back two\n' +
      '#######\n' +
      '2',
    );
    expect(text).not.toContain('########');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards.map(card => card.frontSide)).toEqual(['Front one', 'Front two']);
    expect(again!.cards.map(card => card.backSide)).toEqual(['Back one', 'Back two']);
    expect(again!.cards.map(card => card.cardNumber)).toEqual([1, 2]);
    expect(again!.cards.every(card => card.notableCards.length === 0)).toBe(true);
  });

  it('writes a title, a multi-line front, primary info, and secondary info', () => {
    const deck = deckFrom(
      '# Sums\n' +
      '## line one\n' +
      'line two\n' +
      '### back\n' +
      '##### easy\n' +
      '###### shown\n' +
      'twice',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('#\nSums\n##\nline one\nline two\n###\nback\n#####\neasy\n######\nshown\ntwice\n');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    const card = again!.cards[0];
    expect(card.cardName).toBe('Sums');
    expect(card.frontSide).toBe('line one\nline two');
    expect(card.backSide).toBe('back');
    expect(card.primaryInfo).toBe('easy');
    expect(card.secondaryInfo).toBe('shown\ntwice');
  });

  it('writes tags in order and a multi-line glossary note', () => {
    const deck = deckFrom(
      '## front\n' +
      '### back\n' +
      '#### math science\n' +
      '//// math\n' +
      'about\n' +
      'math\n' +
      '//// science\n' +
      'about science',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('####\nmath science\n');
    expect(text).toContain('//// math\nabout\nmath\n//// science\nabout science');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards[0].tags).toEqual(['math', 'science']);
    expect(again!.tags['math']).toBe('about\nmath');
    expect(again!.tags['science']).toBe('about science');
  });

  it('writes a glossary key that is on no card', () => {
    const deck = deckFrom(
      '## front\n' +
      '### back\n' +
      '#### math\n' +
      '//// math\n' +
      'used\n' +
      '//// extra\n' +
      'only in the glossary',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('//// extra\nonly in the glossary');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards[0].tags).toEqual(['math']);
    expect(again!.tags).toEqual({
      math: 'used',
      extra: 'only in the glossary',
    });
  });

  it('writes a glossary note that is exactly the tag name', () => {
    const deck = deckFrom(
      '## front\n' +
      '### back\n' +
      '#### math\n' +
      '//// math\n' +
      'math',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('//// math\nmath');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.tags['math']).toBe('math');
  });

  it('reads card numbers 4 and 10 back in that order', () => {
    const deck = deckFrom(
      '## front a\n' +
      '### back a\n' +
      '#######\n' +
      '4\n' +
      '\n' +
      '## front b\n' +
      '### back b\n' +
      '#######\n' +
      '10',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('#######\n4');
    expect(text).toContain('#######\n10');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards.map(card => card.cardNumber)).toEqual([4, 10]);
  });

  it('reads notable lists back, including a repeated number', () => {
    const deck = deckFrom(
      '## front a\n' +
      '### back a\n' +
      '#######\n' +
      '2\n' +
      '########\n' +
      '9 2\n' +
      '\n' +
      '## front b\n' +
      '### back b\n' +
      '#######\n' +
      '9\n' +
      '########\n' +
      '9 9',
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toContain('########\n9 2');
    expect(text).toContain('########\n9 9');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards[0].notableCards).toEqual([9, 2]);
    expect(again!.cards[1].notableCards).toEqual([9, 9]);
    expect(again!.cards.map(card => card.cardNumber)).toEqual([2, 9]);
  });

  it('writes the written text again as the same string', () => {
    const deck = deckFrom('## Front one\n### Back one\n\n## Front two\n### Back two');
    const [first, firstErrors] = FlashCardDeckTxt.write(deck);
    expect(firstErrors).toEqual([]);
    const [parsed, parseErrors] = FlashCardDeckCreate.createNewDeck(first!, 'name');
    expect(parseErrors).toEqual([]);
    const [second, secondErrors] = FlashCardDeckTxt.write(parsed!);
    expect(secondErrors).toEqual([]);
    expect(second).toBe(first);
    const [third, thirdErrors] = FlashCardDeckTxt.write(deck);
    expect(thirdErrors).toEqual([]);
    expect(third).toBe(first);
  });

  it('comes back with create-deck practice defaults', () => {
    const deck = deckFrom('## Front one\n### Back one');
    deck.cards[0].dateOfLastReview = '2024-05-06';
    deck.cards[0].repetitionValue = 7;
    deck.cards[0].repetitionHistory = [1, 2, 3, 4, 5];

    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).not.toContain('2024-05-06');

    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards[0].frontSide).toBe('Front one');
    expect(again!.cards[0].backSide).toBe('Back one');
    expect(again!.cards[0].dateOfLastReview).toBe('2000-12-31');
    expect(again!.cards[0].repetitionValue).toBe(0);
    expect(again!.cards[0].repetitionHistory).toEqual([0, 0, 0, 0, 0]);
  });

  it('writes a card whose glossary descriptions are empty', () => {
    const deck = sampleDeck(
      [sampleCard({
        cardNumber: 1,
        frontSide: 'Capital of Australia',
        backSide: 'Canberra',
        tags: ['geography', 'countries'],
      })],
      { geography: '', countries: '' },
    );
    const [text, errors] = FlashCardDeckTxt.write(deck);

    expect(errors).toEqual([]);
    expect(text).toContain('Capital of Australia');
    expect(text).toContain('Canberra');
    expect(text).toContain('//// geography\n//// countries');
  });

  it('writes a legal card tag that has no glossary key', () => {
    const deck = sampleDeck([sampleCard({ tags: ['math'] })]);
    const [text, errors] = FlashCardDeckTxt.write(deck);

    expect(errors).toEqual([]);
    expect(text).toContain('//// math');
    expect(deck.tags).toEqual({});
  });

  it('leaves the deck name and the deck info out of the text', () => {
    const deck = deckFrom('## Front one\n### Back one');
    deck.deckName = 'RoundTripDeckName';
    deck.deckInfo = 'RoundTripDeckInfo';

    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).not.toContain('RoundTripDeckName');
    expect(text).not.toContain('RoundTripDeckInfo');
  });
});

function sampleCard(overrides: Partial<FlashCard> = {}): FlashCard {
  return {
    cardNumber: 4,
    cardName: '',
    frontSide: 'front',
    backSide: 'back',
    primaryInfo: '',
    secondaryInfo: '',
    notableCards: [],
    dateOfLastReview: '2000-12-31',
    repetitionValue: 0,
    repetitionHistory: [0, 0, 0, 0, 0],
    tags: [],
    ...overrides,
  };
}

function sampleDeck(cards: FlashCard[], tags: Record<string, string> = {}): FlashCardDeck {
  return {
    deckName: 'name',
    deckInfo: '',
    settings: {},
    tags,
    cards,
  };
}

function expectRefusal(deck: FlashCardDeck, reasons: string[]): void {
  const [text, errors] = FlashCardDeckTxt.write(deck);
  expect(text).toBeNull();
  expect(errors).toEqual(reasons);
}

describe('FlashCardDeckTxt.write refusals', () => {
  it('refuses a deck with no cards', () => {
    expectRefusal(
      sampleDeck([]),
      ['The deck has no cards. Text for Create Deck needs at least one.'],
    );
  });

  it('refuses a card number that is not an integer', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 1, frontSide: 'front one', backSide: 'back one' }),
        sampleCard({ cardNumber: 1.5, frontSide: 'front two', backSide: 'back two' }),
      ]),
      ['Card at position 2 has a card number that is not an integer.'],
    );
  });

  it('refuses two cards numbered 4', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 4, frontSide: 'front one', backSide: 'back one' }),
        sampleCard({ cardNumber: 4, frontSide: 'front two', backSide: 'back two' }),
      ]),
      ['Card number 4 is used more than once.'],
    );
  });

  it('refuses a later card number lower than an earlier one', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 2, frontSide: 'front one', backSide: 'back one' }),
        sampleCard({ cardNumber: 1, frontSide: 'front two', backSide: 'back two' }),
      ]),
      ['Card number 1 is out of order.'],
    );
  });

  it('refuses notable cards that are not a list', () => {
    const card = sampleCard();
    (card as { notableCards: unknown }).notableCards = null;
    expectRefusal(sampleDeck([card]), ['Card number 4 notable cards are not a list.']);
  });

  it('refuses a notable entry that is not an integer', () => {
    expectRefusal(
      sampleDeck([sampleCard({ notableCards: [1.5] })]),
      ['Card number 4 has a notable card that is not an integer.'],
    );
  });

  it('refuses a notable number that is not a card in the deck', () => {
    expectRefusal(
      sampleDeck([sampleCard({ notableCards: [9] })]),
      ['Card number 4 has notable card 9, which is not a card in the deck.'],
    );
  });

  it('refuses an empty front', () => {
    expectRefusal(
      sampleDeck([sampleCard({ frontSide: '' })]),
      ['Card number 4 has an empty front.'],
    );
  });

  it('refuses a front that is only spaces', () => {
    expectRefusal(
      sampleDeck([sampleCard({ frontSide: '   ' })]),
      ['Card number 4 has an empty front.'],
    );
  });

  it('refuses a back that is only a newline', () => {
    expectRefusal(
      sampleDeck([sampleCard({ backSide: '\n' })]),
      ['Card number 4 has an empty back.'],
    );
  });

  it('refuses a front with a trailing space', () => {
    expectRefusal(
      sampleDeck([sampleCard({ frontSide: 'front ' })]),
      ['Card number 4 front would change when read back.'],
    );
  });

  it('refuses a glossary note with a trailing space', () => {
    expectRefusal(
      sampleDeck([sampleCard()], { math: 'notes ' }),
      ['Tag "math" description would change when read back.'],
    );
  });

  it('refuses a front line that begins with #', () => {
    expectRefusal(
      sampleDeck([sampleCard({ frontSide: '# title' })]),
      ['Card number 4 front contains a line the Create Deck parser would treat as a marker.'],
    );
  });

  it('refuses a glossary line that begins with ////', () => {
    expectRefusal(
      sampleDeck([sampleCard()], { math: '//// more' }),
      ['Tag "math" description contains a line the Create Deck parser would treat as a marker.'],
    );
  });

  it('refuses a carriage return in a back', () => {
    expectRefusal(
      sampleDeck([sampleCard({ backSide: 'hel\rlo' })]),
      ['Card number 4 back contains a carriage return.'],
    );
  });

  it('refuses tag MyDeck on a card', () => {
    expectRefusal(
      sampleDeck([sampleCard({ tags: ['MyDeck'] })]),
      [
        'Card number 4 has tag "MyDeck", which Create Deck cannot read.',
        'Card number 4 uses tag "MyDeck", which has no glossary entry.',
      ],
    );
  });

  it('refuses tag MyDeck only in the glossary', () => {
    expectRefusal(
      sampleDeck([sampleCard()], { MyDeck: 'notes' }),
      ['Tag "MyDeck" in the glossary is not a Create Deck tag.'],
    );
  });

  it('refuses a duplicate tag on one card', () => {
    expectRefusal(
      sampleDeck([sampleCard({ tags: ['math', 'math'] })], { math: 'about' }),
      ['Card number 4 lists tag "math" more than once.'],
    );
  });

  it('refuses a glossary value that is not a string', () => {
    const deck = sampleDeck([sampleCard()]);
    (deck.tags as Record<string, unknown>)['math'] = 5;
    expectRefusal(deck, ['Tag "math" description is not text.']);
  });

  it('refuses a duplicate front', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 4, frontSide: 'same', backSide: 'back four' }),
        sampleCard({ cardNumber: 5, frontSide: 'same', backSide: 'back five' }),
      ]),
      ['Card number 5 front matches card number 4.'],
    );
  });

  it('refuses a duplicate back', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 4, frontSide: 'front four', backSide: 'same' }),
        sampleCard({ cardNumber: 5, frontSide: 'front five', backSide: 'same' }),
      ]),
      ['Card number 5 back matches card number 4.'],
    );
  });

  it('refuses a back equal to another card\'s front', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 4, frontSide: 'shared', backSide: 'back four' }),
        sampleCard({ cardNumber: 5, frontSide: 'front five', backSide: 'shared' }),
      ]),
      ['Card number 5 back matches the front of card number 4.'],
    );
  });

  it('returns both sentences in card order', () => {
    expectRefusal(
      sampleDeck([
        sampleCard({ cardNumber: 4, frontSide: 'front ', backSide: 'back four' }),
        sampleCard({ cardNumber: 5, frontSide: 'front five', backSide: '' }),
      ]),
      [
        'Card number 4 front would change when read back.',
        'Card number 5 has an empty back.',
      ],
    );
  });

  it('still returns text when only repetition or settings differ', () => {
    const deck = deckFrom('## Front one\n### Back one');
    const [before, beforeErrors] = FlashCardDeckTxt.write(deck);
    expect(beforeErrors).toEqual([]);
    deck.cards[0].repetitionValue = 5;
    deck.settings = { practice: { hint: 'on' } };
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).toBe(before);
  });

  it('writes a different notable list and reads that list back', () => {
    const deck = deckFrom(
      '## front a\n### back a\n#######\n2\n\n## front b\n### back b\n#######\n9',
    );
    const [before, beforeErrors] = FlashCardDeckTxt.write(deck);
    expect(beforeErrors).toEqual([]);
    deck.cards[0].notableCards = [9, 2];
    const [text, errors] = FlashCardDeckTxt.write(deck);
    expect(errors).toEqual([]);
    expect(text).not.toBe(before);
    const [again, againErrors] = FlashCardDeckCreate.createNewDeck(text!, 'name');
    expect(againErrors).toEqual([]);
    expect(again!.cards[0].notableCards).toEqual([9, 2]);
    expect(again!.cards[1].notableCards).toEqual([]);
  });
});
