import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — hashtag order in blocks', () => {

  it('accepts a full sample file', () => {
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

  it('keeps blank lines inside the front instead of starting a new card', () => {
    const input = `## empty


### back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(deck!.cards).toHaveLength(1);
    expect(deck!.cards[0].frontSide).toBe('empty');
    expect(deck!.cards[0].backSide).toBe('back');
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

  it('treats hashes after a leading space as section text', () => {
    const input = `## Front
### Back
 ####### not a marker`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
    const [deck] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(deck!.cards[0].backSide).toBe('Back\n ####### not a marker');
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

  describe('plain text with no cards', () => {
    const input = 'hello there';
    const messages = ['Line 1: text before the first section'];

    it('reports the line before the first section', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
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

  describe('a card that has no back side', () => {
    const input = `## Unique Front1
Content1`;
    const messages = ['Line 1: card must have a non-empty back side (###)'];

    it('rejects a card that has no back side', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a back side that has no front side', () => {
    const input = `### Unique Back1
Back content1`;
    const messages = [
      'Line 1: back side (###) without a corresponding front side (##)',
      'Line 2: text before the first section',
    ];

    it('rejects a back side that has no front side', () => {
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

  describe('a line that starts with 9 or more hashes', () => {
    const input = `## Front1
### Back1
######### Too many`;
    const messages = ['Line 3: hash len not 1-8'];

    it('rejects a line that starts with 9 or more hashes', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('cards with no card-number section', () => {
    const input = `## Front one
### Back one

## Front two
### Back two`;

    it('numbers the cards 1, 2 and leaves notable cards empty', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards.map(card => card.cardNumber)).toEqual([1, 2]);
      expect(deck!.cards.map(card => card.notableCards)).toEqual([[], []]);
    });
  });

  describe('a card number on the lines under #######', () => {
    const input = `## Front
### Back
#######
4`;

    it('stores that number', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards.map(card => card.cardNumber)).toEqual([4]);
      expect(deck!.cards[0].notableCards).toEqual([]);
    });
  });

  describe('a card number on the ####### line', () => {
    const input = `## Front
### Back
####### 4`;

    it('stores that number', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards.map(card => card.cardNumber)).toEqual([4]);
    });
  });

  describe('every card numbered', () => {
    const input = `## Front one
### Back one
#######
4

## Front two
### Back two
#######
10`;

    it('keeps 4 then 10 in card order', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards.map(card => card.cardNumber)).toEqual([4, 10]);
    });
  });

  describe('card numbers declared in order', () => {
    const input = `## Front one
### Back one
#######
1

## Front two
### Back two
#######
2

## Front three
### Back three
#######
3`;

    it('accepts 1 then 2 then 3', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards.map(card => card.cardNumber)).toEqual([1, 2, 3]);
    });
  });

  describe('a later card number that is lower than an earlier one', () => {
    const input = `## Front one
### Back one
#######
2

## Front two
### Back two
#######
3

## Front three
### Back three
#######
1`;
    const messages = ['Line 13: card number 1 is out of order after line 8.'];

    it('rejects the third card claiming number 1', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('one card numbered and one not', () => {
    const input = `## Front one
### Back one

## Front two
### Back two
#######
4`;
    const messages = ['Line 1: every card needs a number (#######) once any card has one.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('the same card number twice', () => {
    const input = `## Front one
### Back one
#######
4

## Front two
### Back two
#######
4`;
    const messages = ['Line 8: card number 4 is already used on line 3.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a card number with extra words', () => {
    const input = `## Front
### Back
####### 4 extra`;
    const messages = ['Line 3: card number must be one integer.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a card number with a leading zero', () => {
    const input = `## Front
### Back
####### 04`;
    const messages = ['Line 3: card number must be one integer.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a card number before the front', () => {
    const input = `####### 4
## Front
### Back`;
    const messages = ['Line 1: section out of order'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a card with no notable-card section', () => {
    const input = `## Front
### Back`;

    it('leaves notable cards empty', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards[0].notableCards).toEqual([]);
    });
  });

  describe('notable cards on the lines under ########', () => {
    const input = `## Front two
### Back two
####### 2
########
9 2

## Front nine
### Back nine
####### 9`;

    it('stores 9 then 2', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards[0].notableCards).toEqual([9, 2]);
    });
  });

  describe('notable cards on the ######## line', () => {
    const input = `## Front two
### Back two
####### 2
######## 9 9 2

## Front nine
### Back nine
####### 9`;

    it('keeps a repeated number', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards[0].notableCards).toEqual([9, 9, 2]);
    });
  });

  describe('an empty notable-card section', () => {
    const input = `## Front
### Back
########`;

    it('stores an empty list', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards[0].notableCards).toEqual([]);
    });
  });

  describe('a notable card that is not an integer', () => {
    const input = `## Front
### Back
######## 9 x`;
    const messages = ['Line 3: notable cards must be integers.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('notable cards before the back', () => {
    const input = `######## 9
## Front
### Back`;
    const messages = ['Line 1: section out of order'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a card number and a notable list', () => {
    const input = `## Front
### Back
####### 4
######## 4 9

## Other
### Other back
####### 9`;

    it('keeps both', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(errors).toEqual([]);
      expect(deck!.cards[0].cardNumber).toBe(4);
      expect(deck!.cards[0].notableCards).toEqual([4, 9]);
      expect(deck!.cards[1].cardNumber).toBe(9);
    });
  });

  describe('a notable card that is not in the deck', () => {
    const input = `## Front
### Back
######## 9`;
    const messages = ['Line 3: notable card 9 is not a card in the deck.'];

    it('rejects the file', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });
});
