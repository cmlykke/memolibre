import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — two and three hash unique', () => {
  it('accepts unique ## content', () => {
    const input = `## Unique Front1
Content1
### Back1

## Unique Front2
Content2
### Back2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts unique ### content', () => {
    const input = `## Front1
### Unique Back1
Back content1

## Front2
### Unique Back2
Back content2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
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

  describe('duplicate ## content', () => {
    const input = `## same
content here
### back one

## same
content here
### back two`;
    const messages = ['Line 5: Duplicate ## content'];

    it('rejects duplicate ## content', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('duplicate ### content', () => {
    const input = `## front one
### dup
backtext

## front two
### dup
backtext`;
    const messages = ['Line 6: Duplicate ### content'];

    it('rejects duplicate ### content', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a front that matches after trimming the ends only', () => {
    const input = `## same \n### back one\n\n## same\n### back two`;
    const messages = ['Line 4: Duplicate ## content'];

    it('treats a front as a duplicate after trimming the ends only', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  it('does not treat different case or internal spaces as the same front', () => {
    const input = `## Same\n### back one\n\n## same  text\n### back two\n\n## same text\n### back three`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
  });

  describe('the same text on a front and a back', () => {
    const input = `## front
text
### front
text`;
    const messages = ['Line 3: Cross duplicate of the front on line 1'];

    it('rejects cross duplicate between ## and ### and reports both lines', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

  describe('two backs that each match a front', () => {
    const input = `## one
### two

## two
### one`;
    const messages = [
      'Line 2: Cross duplicate of the front on line 4',
      'Line 5: Cross duplicate of the front on line 1',
    ];

    it('reports each colliding back and the front it matches', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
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

  it('stops cards at ////', () => {
    const input = `## before
### back

//// stop
glossary text`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual([]);
  });
});
