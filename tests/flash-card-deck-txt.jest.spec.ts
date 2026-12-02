import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';
import { FlashCardDeckTxt } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-txt';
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
