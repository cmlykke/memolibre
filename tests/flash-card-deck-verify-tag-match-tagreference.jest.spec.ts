import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';

describe('FlashCardDeckCreate.verifyNewDeckContent — tag match tagreference', () => {
  describe('tag names are lowercase', () => {
    it('accepts a lowercase tag', () => {
      const input = `## question
### answer
#### math

//// math
about math`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    describe('an uppercase tag on the #### line', () => {
      const input = `## question
### answer
#### Tag`;
      const messages = ['Line 3: tag "Tag" must contain only lowercase alphanumeric characters'];

      it('rejects an uppercase tag on the #### line and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('an uppercase tag on the line after ####', () => {
      const input = `## question
### answer
####
BAD`;
      const messages = ['Line 4: tag "BAD" must contain only lowercase alphanumeric characters'];

      it('rejects an uppercase tag on the line after #### and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });
  });

  describe('tag names are alphanumeric', () => {
    it('accepts a tag of lowercase letters and digits', () => {
      const input = `## question
### answer
#### a1

//// a1
about a1`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    describe('a non-alphanumeric tag on the #### line', () => {
      const input = `## question
### answer
#### tag-2`;
      const messages = ['Line 3: tag "tag-2" must contain only lowercase alphanumeric characters'];

      it('rejects a non-alphanumeric tag on the #### line and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a non-alphanumeric tag on the line after ####', () => {
      const input = `## question
### answer
####
tag_2`;
      const messages = ['Line 4: tag "tag_2" must contain only lowercase alphanumeric characters'];

      it('rejects a non-alphanumeric tag on the line after #### and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a non-alphanumeric word on the //// line', () => {
      const input = `//// tag-1
about`;
      const messages = ['Line 1: tag "tag-1" must contain only lowercase alphanumeric characters'];

      it('rejects a non-alphanumeric word on the //// line and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('an uppercase //// word', () => {
      const input = `## question
### answer
#### math

//// Math
about math`;
      const messages = [
        'Line 5: tag "Math" must contain only lowercase alphanumeric characters',
        'Line 3: tag "math" must have exactly one //// line',
      ];

      it('does not treat an uppercase //// word as the line for that tag', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });
  });

  describe('after the first ////, a line must not start a card section', () => {
    it('accepts a glossary whose lines contain no # character', () => {
      const input = `## question
### answer
#### tag1 tag2 tag3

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

    it('accepts a # character that does not start a line in the glossary', () => {
      const input = `## question
### answer
#### tag1

//// tag1
see section #2

a later C# mention`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    describe('a line that starts with # after a //// line', () => {
      const input = `## question
### answer

//// start
info

# Forbidden hash after slashes`;
      const messages = ['Line 7: card section after the glossary'];

      it('rejects a line that starts with # after a //// line and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a later card marker after the glossary', () => {
      const input = `## question
### answer

//// note
description

## Later
### Side`;
      const messages = [
        'Line 7: card section after the glossary',
        'Line 8: card section after the glossary',
      ];

      it('rejects a later card marker after the glossary', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a #### line after the glossary', () => {
      const input = `## q
### a
#### math

//// math
#### other`;
      const messages = ['Line 6: card section after the glossary'];

      it('rejects the #### line and does not ask for a //// entry', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });
  });

  describe('a //// line is exactly one tag, with information on the lines below', () => {
    it('accepts one tag on the //// line and information on the lines below', () => {
      const input = `## question
### answer
#### chem

//// chem
chem info`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    describe('a //// line with no word after it', () => {
      const input = `////`;
      const messages = ['Line 1: //// line must be followed by exactly one word, the tag'];

      it('rejects a //// line with no word after it and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('information written on the //// line', () => {
      const input = `//// chem info
more info below`;
      const messages = ['Line 1: //// line must be followed by exactly one word, the tag'];

      it('rejects information written on the //// line and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });
  });

  describe('each unique #### tag has exactly one //// line', () => {
    it('accepts one //// line for each unique tag, in any order', () => {
      const input = `## question
### answer
#### tag1 tag2 tag3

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
      const input = `## question
### answer
####
alpha beta

//// beta
about beta

//// alpha
about alpha`;
      const result = FlashCardDeckCreate.verifyNewDeckContent(input);
      expect(result).toEqual([]);
    });

    it('accepts one shared //// line when several cards use the same tag', () => {
      const input = `## question one
### answer one
#### math physics

## question two
### answer two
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

    describe('a unique tag that has no //// line', () => {
      const input = `## question
### answer
#### tag1 tag2

//// tag1
info about tag1`;
      const messages = ['Line 3: tag "tag2" must have exactly one //// line'];

      it('rejects a unique tag that has no //// line and reports the tag line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a missing tag introduced on a later #### line', () => {
      const input = `## question one
### answer one
#### alpha

## question two
### answer two
#### beta

//// alpha
about alpha`;
      const messages = ['Line 7: tag "beta" must have exactly one //// line'];

      it('reports the later #### line when the missing tag is introduced there', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a //// line with two tokens', () => {
      const input = `## question
### answer
#### tag1 tag2

//// tag1 tag2
info about both`;
      const messages = [
        'Line 5: //// line must be followed by exactly one word, the tag',
        'Line 3: tag "tag1" must have exactly one //// line',
        'Line 3: tag "tag2" must have exactly one //// line',
      ];

      it('does not treat a //// line with two tokens as the line for either tag', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a second //// line for the same tag', () => {
      const input = `## question
### answer
#### tag1

//// tag1
first description

//// tag1
second description`;
      const messages = ['Line 8: duplicate //// line for tag "tag1"'];

      it('rejects a second //// line for the same tag and reports that line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('a second #### on the same card', () => {
      const input = `## front
### back
#### alpha
#### beta`;
      const messages = [
        'Line 4: section out of order',
        'Line 3: tag "alpha" must have exactly one //// line',
      ];

      it('keeps the first tag and does not ask for a //// entry for the rejected line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });

    describe('tag words on the lines under a rejected ####', () => {
      const input = `## front
### back
#### alpha
#### beta
gamma`;
      const messages = [
        'Line 4: section out of order',
        'Line 3: tag "alpha" must have exactly one //// line',
      ];

      it('does not ask for a //// entry for words under the rejected line', () => {
        expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
      });

      it('does not create a deck', () => {
        const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
        expect(deck).toBeNull();
        expect(errors).toEqual(messages);
      });
    });
  });

  it('accepts matching #### tags and //// references with content', () => {
    const input = `## question
### answer
#### science math

//// science
Content after science

//// math
Content after math`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  it('accepts tags with content after //// refs', () => {
    const input = `## question
### answer
#### tag1

//// tag1
Non-empty content here.`;
    const result = FlashCardDeckCreate.verifyNewDeckContent(input);
    expect(result).toHaveLength(0);
  });

  describe('a glossary with no cards', () => {
    const input = `//// math
about math`;
    const messages = ['The deck must contain at least one card. Each card needs a ## front and a ### back.'];

    it('reports that the deck has no cards', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  it('accepts a //// tag with no description and stores an empty description', () => {
    const input = `## question
### answer
#### tag

//// tag`;
    expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
    const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(errors).toEqual([]);
    expect(deck!.cards[0].tags).toEqual(['tag']);
    expect(deck!.tags.tag).toBe('');
  });

  it('accepts a #### section with no tags', () => {
    const input = `## question
### answer
####`;
    expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual([]);
    const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
    expect(errors).toEqual([]);
    expect(deck!.cards[0].tags).toEqual([]);
  });

  describe('a repeated tag in one #### section', () => {
    const input = `## question
### answer
#### math math

//// math`;
    const messages = ['Line 3: duplicate tag "math"'];

    it('rejects a repeated tag in one #### section', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });

  describe('a repeated tag on a later line of the same #### section', () => {
    const input = `## question
### answer
#### math
math

//// math`;
    const messages = ['Line 4: duplicate tag "math"'];

    it('rejects a repeated tag on a later line of the same #### section', () => {
      expect(FlashCardDeckCreate.verifyNewDeckContent(input)).toEqual(messages);
    });

    it('does not create a deck', () => {
      const [deck, errors] = FlashCardDeckCreate.createNewDeck(input, 'name');
      expect(deck).toBeNull();
      expect(errors).toEqual(messages);
    });
  });
});
