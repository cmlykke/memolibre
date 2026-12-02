import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — hashtag order in blocks', () => {

  it('test longet section of # tags', () => {
    const input = `
## What is machine learning
### [Machine learning is the] field of study that gives computers the ability to learn without being explicitly programmed.
#### geron1
######
—Arthur Samuel, 1959
Géron, Aurélien. Hands-On Machine Learning with Scikit-Learn and PyTorch: Concepts, Tools, and Techniques to Build Intelligent Systems (p. 27). O'Reilly Media. Kindle Edition.

//// geron1
Géron, Aurélien. Hands-On Machine Learning with Scikit-Learn and PyTorch: Concepts, Tools, and Techniques to Build Intelligent Systems. O'Reilly Media. Kindle Edition.,
Part one - The fundamentals of machine learning(chapter 1-8)
Chapter 1 - The machine learning landscape`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  describe('text before the first section', () => {
    const input = `Remember to review
and this too

## front
### back`;
    const messages = [
      'Line 1: text before the first section',
      'Line 2: text before the first section',
    ];

    it('reports each non-blank line', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  it('keeps a blank line inside one card', () => {
    const input = `## Front

### Back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(errors).toEqual([]);
    expect(deck!.cards).toHaveLength(1);
    expect(deck!.cards[0].frontSide).toBe('Front');
    expect(deck!.cards[0].backSide).toBe('Back');
  });

  it('accepts title (#) before front (##) with blank lines inside the card', () => {
    const input = `# Card Title

## Front

### Back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(deck!.cards).toHaveLength(1);
    expect(deck!.cards[0].cardName).toBe('Card Title');
    expect(deck!.cards[0].frontSide).toBe('Front');
    expect(deck!.cards[0].backSide).toBe('Back');
  });

  it('starts a new card at # or ##, and blank lines stay in the section', () => {
    const input = `# Sub1

## Front1

### Back1

# Sub2

## Front2

### Back2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(errors).toEqual([]);
    expect(deck!.cards.map(card => [card.cardName, card.frontSide, card.backSide])).toEqual([
      ['Sub1', 'Front1', 'Back1'],
      ['Sub2', 'Front2', 'Back2'],
    ]);
  });

  describe('a title card that has a back and no front', () => {
    const input = `# Title

### Back`;
    const messages = ['Line 3: missing front side (##)'];

    it('rejects a title whose card has a back and no front', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('an optional section that appears before the back', () => {
    const input = `## question
##### primary
### answer`;
    const messages = ['Line 2: back side (###) must come before this section'];

    it('rejects an optional section that appears before the back', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a second ### whose back has no front', () => {
    const input = `## a question
### a backside
### another backside`;
    const messages = ['Line 3: back side (###) without a corresponding front side (##)'];

    it('rejects a second ### because that back has no front', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a line that starts with 7 or more hashes', () => {
    const input = `## Front1
### Back1
####### Too many`;
    const messages = ['Line 3: hash len not 1-6'];

    it('rejects a line that starts with 7 or more hashes', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  it('treats hashes after a leading space as section text', () => {
    const input = `## Front
### Back
 ####### not a marker`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(deck!.cards[0].backSide).toBe('Back\n ####### not a marker');
  });
});
