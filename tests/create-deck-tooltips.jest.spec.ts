jest.mock('@angular/core', () => ({
  Injectable: () => (target: any) => target,
}));

import { TooltipKey } from '../src/app/angular/shared/services/tooltip.service';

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
