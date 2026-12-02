import { FlashCardDeckMerge } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-merge';

describe('FlashCardDeckMerge.tagForFileName', () => {
  it('removes a .json suffix and the spaces in the title', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('My Deck.json');

    expect(error).toBeNull();
    expect(key).toBe('MyDeck');
  });

  it('removes a .JSON suffix in any letter case', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('My Deck.JSON');

    expect(error).toBeNull();
    expect(key).toBe('MyDeck');
  });

  it('keeps a download name that is already a legal key', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('2026-02-09_15:24_Spanish.json');

    expect(error).toBeNull();
    expect(key).toBe('2026-02-09_15:24_Spanish');
  });

  it('keeps .json when it is not the final suffix', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('notes.json.bak');

    expect(error).toBeNull();
    expect(key).toBe('notes.json.bak');
  });

  it('rejects a name that is only the suffix', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('.json');

    expect(key).toBeNull();
    expect(error).toBe('File name ".json" does not produce a tag.');
  });

  it('rejects a name that is only whitespace and the suffix', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('   .json');

    expect(key).toBeNull();
    expect(error).toBe('File name "   .json" does not produce a tag.');
  });

  it('rejects a name that still has a character outside visible ASCII', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('café.json');

    expect(key).toBeNull();
    expect(error).toBe('File name "café.json" must contain only visible ASCII characters.');
  });

  it('uses only the file name', () => {
    const [key, error] = FlashCardDeckMerge.tagForFileName('animals.json');

    expect(error).toBeNull();
    expect(key).toBe('animals');
  });
});
