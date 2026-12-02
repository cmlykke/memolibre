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

  describe('a repeated front and a repeated back', () => {
    const dupContent = `## Dup Front
### Dup Back

## Dup Front
### Dup Back`;
    const messages = [
      'Line 4: Duplicate ## content',
      'Line 5: Duplicate ### content',
    ];

    it('reports the duplicate lines', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(dupContent)).toEqual(messages);
    });

    it('does not create a deck when a front and a back are repeated', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(dupContent, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a duplicate front on the third card', () => {
    const dupContent =
      '## Dup Front\n### Dup Back\n\n' +
      '## Other Front\n### Other Back\n\n' +
      '## Dup Front\n### Dup Back';
    const messages = [
      'Line 7: Duplicate ## content',
      'Line 8: Duplicate ### content',
    ];

    it('reports the later front line', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(dupContent)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(dupContent, 'name');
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
});
