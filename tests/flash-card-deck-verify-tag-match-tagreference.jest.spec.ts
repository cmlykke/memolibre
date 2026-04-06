import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — tag match tagreference', () => {
  it('accepts matching #### tags and //// references with content', () => {
    const input = `#### science math

//// science
Content after science

//// math
Content after math`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts tags with content after //// refs', () => {
    const input = `#### tag1

//// tag1
Non-empty content here.
# Allowed before? No, but after content ok?`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('rejects unmatched #### tag', () => {
    const input = `#### orphan`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('accepts //// without ####', () => {
    const input = `//// extra`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('rejects //// ref without following content', () => {
    const input = `#### tag

//// tag

# Next`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1); // assuming no content after
  });

  it('rejects # lines after any ////', () => {
    const input = `//// start

# Forbidden hash after slashes`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(1);
  });

  it('skips example/template lines in ####', () => {
    const input = `#### Example: tag1 tag2

//// tag1
content`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });
});
