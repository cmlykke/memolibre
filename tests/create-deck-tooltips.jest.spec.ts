jest.mock('@angular/core', () => ({
  Injectable: () => (target: any) => target,
}));

import { TooltipKey } from '../src/app/angular/shared/services/tooltip.service';

describe('Create Deck format tooltip', () => {
  it('describes card numbers and notable cards', () => {
    const text = TooltipKey.CREATEDECK_CREATEDECKFIELD;
    expect(text).toContain('#######');
    expect(text).toContain('########');
    expect(text).not.toContain('7 or more');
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
