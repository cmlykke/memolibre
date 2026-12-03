jest.mock('@angular/core', () => ({
  Injectable: () => (target: any) => target,
}));

import { TooltipKey, TooltipService } from '../src/app/angular/shared/services/tooltip.service';

describe('Create Deck format tooltip', () => {
  it('describes card numbers and notable cards', () => {
    const text = TooltipKey.CREATEDECK_CREATEDECKFIELD;
    expect(text).toContain('#######');
    expect(text).toContain('########');
    expect(text).not.toContain('7 or more');
  });
});

describe('Load page Download TXT tooltip', () => {
  it('explains card numbers and practice counts', () => {
    const text = TooltipKey.LOADDATA_DOWNLOADTXT;
    expect(text).toContain('card numbers');
    expect(text).toContain('Practice counts');
    expect(new TooltipService().getTooltip(text)).toBe(text);
  });
});

describe('Add/Remove Card start-deck tooltips', () => {
  it('says the first card starts the deck and points a long deck at Import Text', () => {
    const title = TooltipKey.ADDREMOVE_TITLE;
    expect(title).toContain('first card');
    expect(title).toContain('starts the deck');
    expect(title).toContain('Import Text');
  });

  it('explains the deck name, deck info, rename, delete, and the empty-deck status', () => {
    expect(TooltipKey.ADDREMOVE_DECKNAME).toContain('Untitled deck');
    expect(TooltipKey.ADDREMOVE_DECKNAME).toContain('renames');
    expect(TooltipKey.ADDREMOVE_DECKINFO.length).toBeGreaterThan(0);
    expect(TooltipKey.ADDREMOVE_UPDATENAME.length).toBeGreaterThan(0);
    expect(TooltipKey.ADDREMOVE_DELETE.length).toBeGreaterThan(0);
    expect(TooltipKey.ADDREMOVE_STARTSTATUS.length).toBeGreaterThan(0);
    expect(new TooltipService().getTooltip(TooltipKey.ADDREMOVE_DECKNAME)).toBe(TooltipKey.ADDREMOVE_DECKNAME);
  });
});

describe('Create Deck merge tooltips', () => {
  it('explains Select JSON', () => {
    expect(TooltipKey.CREATEDECK_MERGESELECT).toBe(
      'Choose one or more deck files in the JSON shape the Load page accepts.\n' +
      'The order of the files is the order of the cards after a merge.\n' +
      'Choosing files again replaces this list.\n' +
      'This button only loads the files. The Merge button builds the deck.',
    );
  });
});
