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
