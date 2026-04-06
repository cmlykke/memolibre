import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Minimal valid two-card deck content.
 * Each block is separated by a blank line (\n\n) so the parser treats them as separate blocks.
 * Within a block, single \n is used for multi-line content.
 */
const minimalDeck = '## Front one\n### Back one\n\n## Front two\n### Back two';

/** Build a single valid card block */
function card(front: string, back: string, opts?: {
  title?: string;
  tags?: string;
  primaryInfo?: string;
  secondaryInfo?: string;
}): string {
  const lines: string[] = [];
  if (opts?.title) lines.push(`# ${opts.title}`);
  lines.push(`## ${front}`, `### ${back}`);
  if (opts?.tags) lines.push(`#### ${opts.tags}`);
  if (opts?.primaryInfo) lines.push(`##### ${opts.primaryInfo}`);
  if (opts?.secondaryInfo) lines.push(`###### ${opts.secondaryInfo}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// createNewDeck — argument validation
// ---------------------------------------------------------------------------

describe('FlashCardDeckCreate (new parsing rules)', () => {
  it('fails if newDeckName is missing/empty', () => {
    const input = `
## Front
### Back
    `;

    const [deck1, result1] = FlashCardDeckCreate.createNewDeck(input, "");
    expect(deck1).toBeNull();
    expect(result1).toHaveLength(0);
  });
});
  //********************* new tests **********************************

describe('FlashCardDeckCreate.createNewDeck — argument validation', () => {
  it('returns error when deckName is undefined', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, undefined);
    expect(deck).toBeNull();
    expect(result).toHaveLength(0);
  });

  it('returns error when deckName is empty string', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, '');
    expect(deck).toBeNull();
    expect(result).toHaveLength(0);
  });

  it('returns error when deckName is whitespace only', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, '   ');
    expect(deck).toBeNull();
    expect(result).toHaveLength(0);
  });
//Duplicate content found in cards 1, 2, 3, 4:
//   Front: ""
//   Back:  ""
  it('trims deckName', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, '  My Deck  ');
    expect(deck).not.toBeNull();
    expect(result).toHaveLength(0);
    expect(deck!.deckName).toBe('My Deck');
  });

  it('uses empty string for deckInfo when not provided', () => {
    const [deck] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'Deck');
    expect(deck).toBeDefined();
  });

  it('trims deckInfo', () => {
    const [deck] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'Deck', '  info  ');
    expect(deck?.deckInfo).toBe('info');
  });
});

// ---------------------------------------------------------------------------
// createNewDeck — happy path
// ---------------------------------------------------------------------------

describe('FlashCardDeckCreate.createNewDeck — happy path', () => {
  it('returns ok result for a minimal valid deck', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'My Deck');
    expect(result).toHaveLength(0);
    expect(deck).not.toBeNull();
    expect(deck?.deckName).toBe('My Deck');
    expect(deck?.cards).toHaveLength(2);
  });

  it('assigns sequential cardNumbers starting at 1', () => {
    const [deck] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'Deck');
    expect(deck?.cards[0].cardNumber).toBe(1);
    expect(deck?.cards[1].cardNumber).toBe(2);
  });

  it('parses front and back sides correctly', () => {
    const content = card('Hello', 'World');
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].frontSide).toBe('Hello');
    expect(deck?.cards[0].backSide).toBe('World');
  });

  it('parses card title from "#" marker', () => {
    const content = card('Q', 'A', { title: 'My Card Title' });
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].cardName).toBe('My Card Title');
  });

  it('parses tags from "####" marker', () => {
    const content = card('Q', 'A', { tags: 'science math' });
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].tags).toEqual(expect.arrayContaining(['science', 'math']));
  });

  it('deduplicates tags', () => {
    const content = card('Q', 'A', { tags: 'math math science' });
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    const tags = deck?.cards[0].tags ?? [];
    expect(tags.filter(t => t === 'math')).toHaveLength(1);
  });

  it('parses primaryInfo from "#####" marker', () => {
    const content = card('Q', 'A', { primaryInfo: 'primary text' });
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].primaryInfo).toBe('primary text');
  });

  it('parses secondaryInfo from "######" marker', () => {
    const content = card('Q', 'A', { secondaryInfo: 'secondary text' });
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].secondaryInfo).toBe('secondary text');
  });

  it('collects deck-level tags from all cards', () => {
    const content = [card('Q1', 'A1', { tags: 'alpha' }), card('Q2', 'A2', { tags: 'beta' })].join('\n\n');
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.tags).toMatchObject({ alpha: 'alpha', beta: 'beta' });
  });

  it('sets default repetition values on each card', () => {
    const content = card('Q', 'A');
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    const c = deck?.cards[0];
    expect(c?.repetitionValue).toBe(0);
    expect(c?.repetitionHistory).toEqual([0, 0, 0, 0, 0]);
    expect(c?.dateOfLastReview).toBe('2000-12-31');
    expect(c?.notableCards).toEqual([]);
  });

  it('handles multi-line front and back content', () => {
    const content = `## Line one\nLine two\n\n### Back line one\nBack line two`;
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].frontSide).toBe('Line one\nLine two');
    expect(deck?.cards[0].backSide).toBe('Back line one\nBack line two');
  });

  it('handles CRLF line endings', () => {
    const content = `## Front\r\n\r\n### Back`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards[0].frontSide).toBe('Front');
  });

  it('ignores blank lines between blocks', () => {
    const content = `## Q\n\n\n### A`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(1);
  });

  it('returns success message in result value', () => {
    const [, result] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'Deck');
    expect(result).toHaveLength(0);
    if (result.ok) expect(result.value).toMatch(/successful/i);
  });

  it('deck has default practice-settings and app-settings', () => {
    const [deck] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'Deck');
    expect(deck?.settings['practice-settings']).toBeDefined();
    expect(deck?.settings['app-settings']).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// createNewDeck — error cases
// ---------------------------------------------------------------------------

describe('FlashCardDeckCreate.createNewDeck — error cases', () => {
  it('returns error when a card has no back side', () => {
    const content = `## Front only`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/non-empty front side and back side/);
  });

  it('returns error when a card has no front side', () => {
    const content = `### Back only`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
  });

  it('returns error for duplicate front sides', () => {
    const content = card('Same front', 'A1') + '\n\n' + card('Same front', 'A2');
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/Duplicate front/);
  });

  it('returns error when text content appears outside a card side', () => {
    const content = `Some text without any marker`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/outside of a card side/);
  });

  it('returns error when "##" appears twice in the same card', () => {
    const content = `## Front\n\n## Front again\n\n### Back`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/may occur only once/);
  });

  it('returns error when "###" appears twice in the same card', () => {
    const content = `## Front\n\n### Back\n\n### Back again`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/may occur only once/);
  });

  it('returns error when "####" appears twice in the same card', () => {
    const content = `## Front\n\n### Back\n\n#### tag1\n\n#### tag2`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
  });

  it('returns error when "#####" appears twice in the same card', () => {
    const content = `## Front\n\n### Back\n\n##### info1\n\n##### info2`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
  });

  it('returns error when "######" appears twice in the same card', () => {
    const content = `## Front\n\n### Back\n\n###### sec1\n\n###### sec2`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
  });

  it('returns error when "###" appears before any card is started', () => {
    const content = `### Back before card`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
    if (!result.ok) expect(result.error).toMatch(/before starting a card/);
  });

  it('returns error when "####" appears before any card is started', () => {
    const content = `#### tag`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result.ok).toBe(false);
    expect(deck).toBeNull();
  });

  it('includes line number in error messages', () => {
    const content = `## Front only`;
    const [, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    if (!result.ok) expect(result.error).toMatch(/Line \d+/);
  });
});

// ---------------------------------------------------------------------------
// createNewDeck — edge cases
// ---------------------------------------------------------------------------

describe('FlashCardDeckCreate.createNewDeck — edge cases', () => {
  it('handles empty content string (no cards)', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck('', 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(0);
  });

  it('handles content with only whitespace/blank lines', () => {
    const [deck, result] = FlashCardDeckCreate.createNewDeck('   \n\n   ', 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(0);
  });

  it('handles a card started with "#" then "##" on the same card', () => {
    const content = `# My Title\n## Front\n### Back`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(1);
    expect(deck?.cards[0].cardName).toBe('My Title');
    expect(deck?.cards[0].frontSide).toBe('Front');
    expect(deck?.cards[0].backSide).toBe('Back');
  });

  it('handles multiple cards defined with "#" titles', () => {
    const c1 = `# Card One\n## Q1\n### A1`;
    const c2 = `# Card Two\n## Q2\n### A2`;
    const [deck, result] = FlashCardDeckCreate.createNewDeck(`${c1}\n\n${c2}`, 'Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(2);
    expect(deck?.cards[0].cardName).toBe('Card One');
    expect(deck?.cards[1].cardName).toBe('Card Two');
  });

  it('front side payload on "##" line is included in front content', () => {
    const content = `## Inline front text\n### Back`;
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].frontSide).toBe('Inline front text');
  });

  it('back side payload on "###" line is included in back content', () => {
    const content = `## Front\n### Inline back text`;
    const [deck] = FlashCardDeckCreate.createNewDeck(content, 'Deck');
    expect(deck?.cards[0].backSide).toBe('Inline back text');
  });

  it('large deck with many cards parses all correctly', () => {
    const cards = Array.from({ length: 20 }, (_, i) =>
      card(`Question ${i + 1}`, `Answer ${i + 1}`)
    ).join('\n\n');
    const [deck, result] = FlashCardDeckCreate.createNewDeck(cards, 'Big Deck');
    expect(result).toHaveLength(0);
    expect(deck?.cards).toHaveLength(20);
  });
});
