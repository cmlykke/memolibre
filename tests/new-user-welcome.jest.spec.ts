import { readFileSync } from 'fs';
import { join } from 'path';

describe('New user paths', () => {
  it('lists Add/Remove Card before Practice in the menu', () => {
    const menu = readFileSync(join(__dirname, '../src/app/app.component.html'), 'utf8');
    const addRemove = menu.indexOf('Add/Remove Card');
    const practice = menu.indexOf('>Practice<');

    expect(addRemove).toBeGreaterThan(-1);
    expect(practice).toBeGreaterThan(addRemove);
  });

  it('sends a reader with no file to Add/Remove Card', () => {
    const loadPage = readFileSync(
      join(__dirname, '../src/app/angular/features/pages/load-user-data/load-user-data.component.html'),
      'utf8',
    );

    expect(loadPage).toContain('Add/Remove Card');
    expect(loadPage).toContain('The first card starts the deck');
    expect(loadPage).not.toContain('Create Deck');
  });
});
