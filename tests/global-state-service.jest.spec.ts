jest.mock('@angular/core', () => ({
  Injectable: () => (target: any) => target,
}));

import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';

const minimalContent = '## Front one\n### Back one\n\n## Front two\n### Back two';

describe('GlobalStateService.createNewDeckState', () => {
  let service: GlobalStateService;

  beforeEach(() => {
    service = new GlobalStateService();
  });

  it('returns ok:true and sets deck when valid name and content are provided', () => {
    // Regression: previously the success branch returned { ok: false, error: "error: No Deck name" }
    // even when the deck was created successfully.
    const result = service.createNewDeckState(minimalContent, 'My Deck', '');
    expect(result.ok).toBe(true);
    expect((result as any).value).toBe('Deck created successfully');
    expect(service.getState().practiceSession.deck).not.toBeNull();
    expect(service.getState().practiceSession.deck!.deckName).toBe('My Deck');
  });

  it('returns ok:false with "Deck name is required." when name is empty', () => {
    const result = service.createNewDeckState(minimalContent, '', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Deck name is required." when name is whitespace', () => {
    const result = service.createNewDeckState(minimalContent, '   ', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Please enter deck content." when content is empty', () => {
    const result = service.createNewDeckState('', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('returns ok:false with "Please enter deck content." when content is whitespace', () => {
    const result = service.createNewDeckState('  \n\t', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows the no-card message and does not store a deck', () => {
    const result = service.createNewDeckState('//// math\nabout math', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe(
      'The deck must contain at least one card. Each card needs a ## front and a ### back.',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows text before the first section and does not store a deck', () => {
    const result = service.createNewDeckState('hello there', 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe('Line 1: text before the first section');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows each parser error on its own line and does not store a deck', () => {
    const invalidContent = '## Dup Front\n### Dup Back\n\n## Dup Front\n### Dup Back';
    const result = service.createNewDeckState(invalidContent, 'My Deck', '');
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe(
      'Line 4: Duplicate ## content\nLine 5: Duplicate ### content',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });
});
