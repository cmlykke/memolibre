import { FlashCardDeckCreate } from '../../../app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate (new parsing rules)', () => {
  it('fails if newDeckName is missing/empty', () => {
    const input = `
## Front
### Back
    `;

    const [deck1, result1] = FlashCardDeckCreate.createNewDeck(input);
    expect(deck1).toBeNull();
    expect(result1.ok).toBeFalse();

    const [deck2, result2] = FlashCardDeckCreate.createNewDeck(input, '   ');
    expect(deck2).toBeNull();
    expect(result2.ok).toBeFalse();
  });

  it('parses cards, sides, tags, primary and secondary info; deckName comes from parameter', () => {
    const input = `
# card name
## Front line 1
Front line 2
### Back line 1
Back line 2
#### tagA tagB
##### Primary info here
###### Secondary info here

## Another front
### Another back
#### tagB tagC
    `;

    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'My Deck Name');

    expect(result.ok).toBeTrue();
    expect(deck).not.toBeNull();
    expect(deck?.deckName).toBe('My Deck Name');
    expect(deck?.cards.length).toBe(2);

    expect(deck?.cards[0].frontSide).toBe('Front line 1\nFront line 2');
    expect(deck?.cards[0].backSide).toBe('Back line 1\nBack line 2');
    expect(deck?.cards[0].tags).toEqual(['tagA', 'tagB']);
    expect(deck?.cards[0].primaryInfo).toBe('Primary info here');
    expect(deck?.cards[0].secondaryInfo).toBe('Secondary info here');

    expect(deck?.cards[1].frontSide).toBe('Another front');
    expect(deck?.cards[1].backSide).toBe('Another back');
    expect(deck?.cards[1].tags).toEqual(['tagB', 'tagC']);

    expect(deck?.tags['tagA']).toBe('tagA');
    expect(deck?.tags['tagB']).toBe('tagB');
    expect(deck?.tags['tagC']).toBe('tagC');
  });

  it('fails if a card is missing a non-empty back side (includes line number)', () => {
    const input = `
## Front only
#### t1
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 2:');
      expect(result.error).toContain('non-empty front side and back side');
    }
  });

  it('fails if a card is missing a non-empty front side (includes line number)', () => {
    const input = `
##
### Back without front
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 2:');
      expect(result.error).toContain('non-empty front side and back side');
    }
  });

  it('fails if two cards have the same (trimmed) front side', () => {
    const input = `
## Same front
### Back 1

## Same front
### Back 2
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) expect(result.error).toContain('front sides must be unique');
  });

  it('fails if a marker level is used more than once within a card (e.g., two ###) (includes line number)', () => {
    const input = `
## Front
### Back 1
### Back 2
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 4:');
      expect(result.error).toContain('"###" may occur only once');
    }
  });

  it('fails if text appears outside a card side (no ##/### context) (includes line number)', () => {
    const input = `
Some stray text
## Front
### Back
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 2:');
      expect(result.error).toContain('outside of a card side');
    }
  });

  it('allows missing (optional) name and metadata; still creates valid cards', () => {
    const input = `
## Front
### Back
    `;

    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(result.ok).toBeTrue();
    expect(deck).not.toBeNull();
    expect(deck?.deckName).toBe('Deck');
    expect(deck?.cards.length).toBe(1);
    expect(deck?.cards[0].primaryInfo).toBe('');
    expect(deck?.cards[0].secondaryInfo).toBe('');
    expect(deck?.cards[0].tags).toEqual([]);
  });

  it('fails if a "#" starts a new card but no front/back is provided (includes line number)', () => {
    const input = `
# Name only but this also starts a card
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 2:');
      expect(result.error).toContain('non-empty front side and back side');
    }
  });

  it('fails if "##" is encountered twice within the same card (includes line number)', () => {
    const input = `
## Front 1
## Front 2
### Back
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 3:');
      expect(result.error).toContain('"##" may occur only once');
    }
  });

  it('fails if tags marker "####" is used twice within the same card (includes line number)', () => {
    const input = `
## Front
### Back
#### a b
#### c d
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 5:');
      expect(result.error).toContain('"####" may occur only once');
    }
  });

  it('fails on unsupported header levels (e.g., #######) (includes line number)', () => {
    const input = `
## Front
### Back
####### nope
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    if (!result.ok) {
      expect(result.error).toContain('Line 4:');
      expect(result.error).toContain('Unsupported header level');
    }
  });

  it('deduplicates tags listed after #### (space-separated)', () => {
    const input = `
## Front
### Back
#### a a b   b
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input, 'Deck');

    expect(result.ok).toBeTrue();
    expect(deck).not.toBeNull();
    expect(deck?.cards.length).toBe(1);
    expect(deck?.cards[0].tags).toEqual(['a', 'b']);
  });
});
