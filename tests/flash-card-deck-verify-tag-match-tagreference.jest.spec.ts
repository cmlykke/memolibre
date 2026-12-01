import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — tag match tagreference', () => {
  describe('tag names are lowercase', () => {
    it('accepts a lowercase tag', () => {
      const input = `#### math

//// math
about math`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('rejects an uppercase tag on the #### line and reports that line', () => {
      const input = `#### Tag`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: tag "Tag" must contain only lowercase alphanumeric characters']);
    });

    it('rejects an uppercase tag on the line after #### and reports that line', () => {
      const input = `####
BAD`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 2: tag "BAD" must contain only lowercase alphanumeric characters']);
    });
  });

  describe('tag names are alphanumeric', () => {
    it('accepts a tag of lowercase letters and digits', () => {
      const input = `#### a1

//// a1
about a1`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('rejects a non-alphanumeric tag on the #### line and reports that line', () => {
      const input = `#### tag-2`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: tag "tag-2" must contain only lowercase alphanumeric characters']);
    });

    it('rejects a non-alphanumeric tag on the line after #### and reports that line', () => {
      const input = `####
tag_2`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 2: tag "tag_2" must contain only lowercase alphanumeric characters']);
    });
  });

  describe('no # character on or after a //// line', () => {
    it('accepts a glossary whose lines contain no # character', () => {
      const input = `#### tag1 tag2 tag3

//// tag2
here is info about tag 2

//// tag1
info about tag1
some more info

//// tag3
info about tag3`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('accepts a # character that appears before the first //// line', () => {
      const input = `## C# value
### a hash before the glossary
#### csharp

//// csharp
the language`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('rejects a # character on the //// line and reports that line', () => {
      const input = `//// tag#1
info about the note`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: # character on or after a //// line']);
    });

    it('rejects a # character inside a glossary line and reports that line', () => {
      const input = `#### tag1

//// tag1
see section #2`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 4: # character on or after a //// line']);
    });

    it('rejects a # character on a later line after the glossary block', () => {
      const input = `#### tag1

//// tag1
clean description

a later C# mention`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 6: # character on or after a //// line']);
    });

    it('rejects a line that starts with # after a //// line and reports that line', () => {
      const input = `//// start

# Forbidden hash after slashes`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 3: # character on or after a //// line']);
    });

    it('reports every later line that contains a # character', () => {
      const input = `//// start
row with # one

row with # two`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([
        'Line 2: # character on or after a //// line',
        'Line 4: # character on or after a //// line'
      ]);
    });
  });

  describe('a //// line is exactly one tag, with information on the lines below', () => {
    it('accepts one tag on the //// line and information on the lines below', () => {
      const input = `#### chem

//// chem
chem info`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('rejects a //// line with no word after it and reports that line', () => {
      const input = `////`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: //// line must be followed by exactly one word, the tag']);
    });

    it('rejects information written on the //// line and reports that line', () => {
      const input = `//// chem info
more info below`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: //// line must be followed by exactly one word, the tag']);
    });
  });

  describe('each unique #### tag has exactly one //// line', () => {
    it('accepts one //// line for each unique tag, in any order', () => {
      const input = `#### tag1 tag2 tag3

//// tag2
here is info about tag 2

//// tag1
info about tag1
some more info

//// tag3
info about tag3`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('accepts a space-separated tag list on the line after ####', () => {
      const input = `####
alpha beta

//// beta
about beta

//// alpha
about alpha`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('accepts one shared //// line when several #### lines use the same tag', () => {
      const input = `#### math physics

#### physics chem

//// math
about math

//// physics
about physics

//// chem
about chem`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('does not read ##### or ###### lines as tag lines', () => {
      const input = `## front
### back
##### primary info
###### more text`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('rejects a unique tag that has no //// line and reports the tag line', () => {
      const input = `#### tag1 tag2

//// tag1
info about tag1`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 1: tag "tag2" must have exactly one //// line']);
    });

    it('reports the later #### line when the missing tag is introduced there', () => {
      const input = `#### alpha

#### beta

//// alpha
about alpha`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 3: tag "beta" must have exactly one //// line']);
    });

    it('does not treat a //// line with two tokens as the line for either tag', () => {
      const input = `#### tag1 tag2

//// tag1 tag2
info about both`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([
        'Line 3: //// line must be followed by exactly one word, the tag',
        'Line 1: tag "tag1" must have exactly one //// line',
        'Line 1: tag "tag2" must have exactly one //// line'
      ]);
    });

    it('rejects a second //// line for the same tag and reports that line', () => {
      const input = `#### tag1

//// tag1
first description

//// tag1
second description`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual(['Line 6: duplicate //// line for tag "tag1"']);
    });
  });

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
Non-empty content here.`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts //// without ####', () => {
    const input = `//// extra`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('rejects //// ref without following content', () => {
    const input = `#### tag

//// tag`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toEqual(['Line 3: //// ref without following content']);
  });
});
