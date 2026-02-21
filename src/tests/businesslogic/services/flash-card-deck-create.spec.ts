import { FlashCardDeckCreate } from '../../../app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate (new parsing rules)', () => {
  it('parses title, cards, sides, tags, primary and secondary info', () => {
    const input = `
# Deck Title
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

    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(result.ok).toBeTrue();
    expect(deck).not.toBeNull();
    expect(deck?.deckName).toBe('My Deck Title');
    expect(deck?.cards.length).toBe(2);

    expect(deck?.cards[0].frontSide).toBe('Front line 1\nFront line 2');
    expect(deck?.cards[0].backSide).toBe('Back line 1\nBack line 2');
    expect(deck?.cards[0].tags).toEqual(['tagA', 'tagB']);
    expect(deck?.cards[0].primaryInfo).toBe('Primary info here');
    expect(deck?.cards[0].secondaryInfo).toBe('Secondary info here');

    expect(deck?.cards[1].frontSide).toBe('Another front');
    expect(deck?.cards[1].backSide).toBe('Another back');
    expect(deck?.cards[1].tags).toEqual(['tagB', 'tagC']);

    // Added (was only in *-test.ts): ensure deck tag aggregation works
    expect(deck?.tags['tagA']).toBe('tagA');
    expect(deck?.tags['tagB']).toBe('tagB');
    expect(deck?.tags['tagC']).toBe('tagC');
  });

  it('fails if a card is missing a non-empty back side', () => {
    const input = `
## Front only
#### t1
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    // Added (was only in *-test.ts): stronger assertion on the error message
    if (!result.ok) expect(result.error).toContain('non-empty front side and back side');
  });

  it('fails if a card is missing a non-empty front side', () => {
    const input = `
##
### Back without front
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    // Added (was only in *-test.ts)
    if (!result.ok) expect(result.error).toContain('non-empty front side and back side');
  });

  it('fails if two cards have the same (trimmed) front side', () => {
    const input = `
## Same front
### Back 1

## Same front
### Back 2
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    // Added (was only in *-test.ts)
    if (!result.ok) expect(result.error).toContain('front sides must be unique');
  });

  it('fails if a marker level is used more than once within a card (e.g., two ###)', () => {
    const input = `
## Front
### Back 1
### Back 2
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    // Added (was only in *-test.ts)
    if (!result.ok) expect(result.error).toContain('"###" may occur only once');
  });

  it('fails if text appears outside a card side (no ##/### context)', () => {
    const input = `
Some stray text
## Front
### Back
    `;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(deck).toBeNull();
    expect(result.ok).toBeFalse();
    // Added (was only in *-test.ts)
    if (!result.ok) expect(result.error).toContain('outside of a card side');
  });

  // Added (was only in *-test.ts): optional title/metadata should still allow valid cards
  it('allows missing (optional) title and metadata; still creates valid cards', () => {
    const input = `
## Front
### Back
    `;

    const [deck, result] = FlashCardDeckCreate.createNewDeck(input);

    expect(result.ok).toBeTrue();
    expect(deck).not.toBeNull();
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards.length).toBe(1);
    expect(deck?.cards[0].primaryInfo).toBe('');
    expect(deck?.cards[0].secondaryInfo).toBe('');
    expect(deck?.cards[0].tags).toEqual([]);
  });
});
