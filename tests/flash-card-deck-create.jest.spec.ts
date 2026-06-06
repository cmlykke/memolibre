import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Minimal valid two-card deck content.
 * Each block is separated by a blank line (\n\n) so the parser treats them as separate blocks.
 * Within a block, single \n is used for multi-line content.
 */
const minimalDeck = '## Front one\n### Back one\n\n## Front two\n### Back two';


describe('FlashCardDeckCreate', () => {
  describe('createNewDeck', () => {
    it('returns [null, []] when no deckName', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(minimalDeck);
      expect(deck).toBeNull();
      expect(errors).toEqual([]);
    });

    it('returns [null, []] when deckName is whitespace', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(minimalDeck, '  ');
      expect(deck).toBeNull();
      expect(errors).toEqual([]);
    });

    it('creates deck from minimal valid content', () => {
      const deckName = 'Test Deck';
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(minimalDeck, deckName);
      expect(deck).not.toBeNull();
      expect(errors).toEqual([]);
      expect(deck!.deckName).toBe(deckName);
      expect(deck!.deckInfo).toBe('');
      expect(deck!.settings).toEqual({});
      expect(Object.keys(deck!.tags)).toEqual([]);
      expect(deck!.cards.length).toBe(2);

      const card1 = deck!.cards[0];
      expect(card1.cardNumber).toBe(1);
      expect(card1.cardName).toBe('');
      expect(card1.frontSide).toBe('Front one');
      expect(card1.backSide).toBe('Back one');
      expect(card1.primaryInfo).toBe('');
      expect(card1.secondaryInfo).toBe('');
      expect(card1.tags).toEqual([]);
      expect(card1.notableCards).toEqual([]);
      expect(card1.dateOfLastReview).toBe('2000-12-31');
      expect(card1.repetitionValue).toBe(0);
      expect(card1.repetitionHistory).toEqual([0, 0, 0, 0, 0]);

      const card2 = deck!.cards[1];
      expect(card2.cardNumber).toBe(2);
      expect(card2.frontSide).toBe('Front two');
      expect(card2.backSide).toBe('Back two');
    });

    it('trims and sets deckInfo', () => {
      const deckInfo = '  Test Info \n  ';
      const [deck] = FlashCardDeckCreate.createNewDeck(minimalDeck, 'name', deckInfo);
      expect(deck!.deckInfo).toBe('Test Info');
    });

    const deckWithTags_fail = `## Front1
### Back1
#### math physics

## Front2
### Back2
#### physics chem`;

    it('This will fail, since the tags havnt been defined', () => {
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(deckWithTags_fail, 'name');
      mockVerify.mockRestore();

      expect(deck).toBeNull();
      expect(errors).toEqual([]);
    });

    const deckWithTags_succede = `## Front1
### Back1
#### math physics

## Front2
### Back2
#### physics chem
//// math this is math
//// physics about physics
//// chem some chemistry
`;


    it('parses tags from cards and collects unique in deck.tags', () => {
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(deckWithTags_fail, 'name');
      mockVerify.mockRestore();
      const card1 = deck!.cards[0];
      expect(card1.tags).toEqual(['math', 'physics']);
      const card2 = deck!.cards[1];
      expect(card2.tags).toEqual(['physics', 'chem']);
      expect(deck!.tags).toEqual({
        math: 'math',
        physics: 'physics',
        chem: 'chem'
      });
    });

    it('detects duplicate card content when verify mocked', () => {
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const dupContent = `## Dup Front
### Dup Back

## Dup Front
### Dup Back`;
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(dupContent, 'name');
      expect(errors.length).toBe(1);
      expect(errors[0]).toContain('Duplicate content found in cards 1, 2');
      expect(errors[0]).toContain('starting at lines');
      expect(errors[0]).toContain('Front: "Dup Front"');
      expect(errors[0]).toContain('Back:  "Dup Back"');
      mockVerify.mockRestore();
    });

    it('duplicate error message includes correct line numbers for two-card deck', () => {
      // Card 1 starts at line 1; card 2 starts at line 4 (2 content lines + 1 blank separator)
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const dupContent = '## Dup Front\n### Dup Back\n\n## Dup Front\n### Dup Back';
      const [, errors] = FlashCardDeckCreate.createNewDeck(dupContent, 'name');
      mockVerify.mockRestore();
      expect(errors.length).toBe(1);
      expect(errors[0]).toContain('starting at lines 1, 4');
    });

    it('duplicate error message includes correct line numbers for three-card deck', () => {
      // Card 1: line 1, Card 2: line 4, Card 3: line 7 (each block is 2 lines + 1 blank)
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const dupContent =
        '## Dup Front\n### Dup Back\n\n' +
        '## Other Front\n### Other Back\n\n' +
        '## Dup Front\n### Dup Back';
      const [, errors] = FlashCardDeckCreate.createNewDeck(dupContent, 'name');
      mockVerify.mockRestore();
      expect(errors.length).toBe(1);
      expect(errors[0]).toContain('cards 1, 3');
      expect(errors[0]).toContain('starting at lines 1, 7');
    });

    it('handles empty content', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck('', 'name');
      expect(deck!.cards.length).toBe(0);
      expect(errors).toEqual([]);
      expect(Object.keys(deck!.tags)).toEqual([]);
    });

    it('returns verify errors for invalid content', () => {
      const invalidContent = `## Same Front\n### Back1\n\n## Same Front\n### Back2`;
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(invalidContent, 'name');
      expect(deck).toBeNull();
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('Duplicate'))).toBe(true);
    });

    const deckWithSlashSections = `## Front1\n### Back1\n#### geron1\n\n## Front2\n### Back2\n#### geron2\n\n//// geron1\nChapter 1 description\n\n//// geron2\nChapter 2 line one\nChapter 2 line two`;

    it('overrides tag value with //// section description', () => {
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(deckWithSlashSections, 'name');
      mockVerify.mockRestore();
      expect(deck!.tags['geron1']).toBe('Chapter 1 description');
    });

    it('joins multi-line //// description into single value', () => {
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(deckWithSlashSections, 'name');
      mockVerify.mockRestore();
      expect(deck!.tags['geron2']).toBe('Chapter 2 line one\nChapter 2 line two');
    });

    it('parses all //// sections from singleNoteFile-style content', () => {
      const content = `## Front1\n### Back1\n#### alpha beta\n\n//// alpha\nAlpha description\n\n//// beta\nBeta line one\nBeta line two`;
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.tags['alpha']).toBe('Alpha description');
      expect(deck!.tags['beta']).toBe('Beta line one\nBeta line two');
    });

    it('verifyNewDeckContent: no error when //// block is preceded by multiple blank lines (leading newline in block)', () => {
      // Regression: multiple blank lines between cards and //// section cause the split block
      // to start with a leading newline. Previously, firstLine was taken as block.split('\n')[0]
      // which returned '' instead of the '//// geron1' line, so pendingTags was never cleared
      // and "Unmatched #### tag" was incorrectly reported.
      const content =
        '## What is machine learning\n' +
        '### Field of study that gives computers the ability to learn.\n' +
        '#### geron1\n' +
        '######\n' +
        '—Arthur Samuel, 1959\n' +
        '\n' +
        '\n' +
        '\n' +
        '## What kind of problems are great for machine learning:\n' +
        '### 1: Problems requiring lots of rules...\n' +
        '#### geron1\n' +
        '######\n' +
        ' (p. 33). O\'Reilly Media.\n' +
        '\n' +
        '\n' +
        '//// geron1\n' +
        'Géron, Aurélien. Hands-On Machine Learning.\n' +
        'Chapter 1 - The machine learning landscape';
      const errors = FlashCardDeckCreate.verifyNewDeckContent(content);
      expect(errors).toEqual([]);
    });

    it('does not produce false duplicate error when deck has //// section and empty blocks', () => {
      // Regression: createNewDeck was calling createCard for every block including empty and
      // //// blocks, producing cards with empty frontSide/backSide that were then flagged as
      // duplicates even though the user only had 2 real cards.
      const content =
        '## What is machine learning\n' +
        '### [Machine learning is the] field of study that gives computers the ability to learn without being explicitly programmed.\n' +
        '#### geron1\n' +
        '######\n' +
        '—Arthur Samuel, 1959\n' +
        '\n' +
        '\n' +
        '## What kind of problems are great for machine learning:\n' +
        '###\n' +
        '1: Problems for which existing solutions require a lot of work\n' +
        '#### geron1\n' +
        '######\n' +
        ' (p. 33). O\'Reilly Media. Kindle Edition.\n' +
        '\n' +
        '\n' +
        '//// geron1\n' +
        'Géron, Aurélien. Hands-On Machine Learning with Scikit-Learn and PyTorch.\n' +
        'Chapter 1 - The machine learning landscape';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(content, 'ML Deck');
      mockVerify.mockRestore();
      expect(errors).toEqual([]);
      expect(deck!.cards.length).toBe(2);
      expect(deck!.cards[0].cardNumber).toBe(1);
      expect(deck!.cards[1].cardNumber).toBe(2);
    });

    it('//// section without matching card tag still appears in deck.tags', () => {
      const content = `## Front1\n### Back1\n\n//// orphan\nOrphan description`;
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.tags['orphan']).toBe('Orphan description');
    });

    // --- New-format tests: heading on one line, content on next line(s) ---

    it('parses card where ## and ### content are on the next line', () => {
      const content = '##\nsome front text\n###\nsome back text';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards.length).toBe(1);
      expect(deck!.cards[0].frontSide).toBe('some front text');
      expect(deck!.cards[0].backSide).toBe('some back text');
    });

    it('parses card where content spans multiple lines after ##', () => {
      const content = '##\nline one\nline two\n###\nback text';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards[0].frontSide).toBe('line one\nline two');
      expect(deck!.cards[0].backSide).toBe('back text');
    });

    it('parses card where back content spans multiple lines after ###', () => {
      const content = '##\nfront text\n###\nback line one\nback line two';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards[0].frontSide).toBe('front text');
      expect(deck!.cards[0].backSide).toBe('back line one\nback line two');
    });

    it('parses mixed format: inline content on ## line and next-line content on ###', () => {
      const content = '## inline front\n###\nnext-line back';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards[0].frontSide).toBe('inline front');
      expect(deck!.cards[0].backSide).toBe('next-line back');
    });

    it('parses all 6 subsections with next-line content format', () => {
      const content =
        '#\ncard name\n' +
        '##\nfront text\n' +
        '###\nback text\n' +
        '####\ntag1 tag2\n' +
        '#####\nprimary info\n' +
        '######\nsecondary info';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      const card = deck!.cards[0];
      expect(card.cardName).toBe('card name');
      expect(card.frontSide).toBe('front text');
      expect(card.backSide).toBe('back text');
      expect(card.tags).toEqual(['tag1', 'tag2']);
      expect(card.primaryInfo).toBe('primary info');
      expect(card.secondaryInfo).toBe('secondary info');
    });

    it('parses two cards both using next-line format', () => {
      const content = '##\nFront one\n###\nBack one\n\n##\nFront two\n###\nBack two';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards.length).toBe(2);
      expect(deck!.cards[0].frontSide).toBe('Front one');
      expect(deck!.cards[0].backSide).toBe('Back one');
      expect(deck!.cards[1].frontSide).toBe('Front two');
      expect(deck!.cards[1].backSide).toBe('Back two');
    });

    it('next-line format with //// tag section', () => {
      const content =
        '##\nFront1\n###\nBack1\n####\ngeron1\n\n//// geron1\nChapter description';
      const mockVerify = jest.spyOn(FlashCardDeckCreate, 'verifyNewDeckContent').mockReturnValue([]);
      const [deck] = FlashCardDeckCreate.createNewDeck(content, 'name');
      mockVerify.mockRestore();
      expect(deck!.cards[0].frontSide).toBe('Front1');
      expect(deck!.cards[0].backSide).toBe('Back1');
      expect(deck!.cards[0].tags).toEqual(['geron1']);
      expect(deck!.tags['geron1']).toBe('Chapter description');
    });
  });
});
