import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — two and three hash unique', () => {
  it('accepts unique ## content', () => {
    const input = `## Unique Front1
Content1

## Unique Front2
Content2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts unique ### content', () => {
    const input = `### Unique Back1
Back content1

### Unique Back2
Back content2`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('rejects duplicate ## normalized content', () => {
    const input = `## same
content here

## same
content here`;  // normalized same
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('rejects duplicate ### normalized content', () => {
    const input = `### dup
backtext

### dup
backtext`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('rejects cross duplicate between ## and ###', () => {
    const input = `## front
text

### front
text`;  // same normalized
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('skips empty content blocks', () => {
    const input = `## empty


### back`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('stops at ////', () => {
    const input = `## before

//// stop`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });
});
