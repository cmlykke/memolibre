import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — hashtag order in blocks', () => {
  it('accepts valid subsection with increasing hashes ## then ###', () => {
    const input = `## Front

### Back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts title (#) before front (##)', () => {
    const input = `# Card Title

## Front

### Back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts multiple subsections', () => {
    const input = `# Sub1

## Front1

### Back1

# Sub2

## Front2

### Back2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('ignores blanks and stops at ////', () => {
    const input = `## Front

### Back


//// end`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('rejects subsection missing ##', () => {
    const input = `# Title

### Back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('rejects invalid new subsection start (e.g., ### after prev)', () => {
    const input = `## Front1

### Back1

### Front2  // len3 <=3, not 1 or 2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('rejects hash len not 1-6', () => {
    const input = `
    ## Front1
    ### Back1
    ####### Too many`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });
});
