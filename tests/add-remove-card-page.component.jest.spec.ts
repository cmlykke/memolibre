jest.mock('@angular/core', () => {
  const decorator = () => (target: any) => target;
  return {
    Injectable: decorator,
    Component: decorator,
    Directive: decorator,
    Input: () => () => {},
    HostListener: () => () => {},
  };
});

jest.mock('@angular/common', () => ({
  CommonModule: class CommonModule {},
}));

jest.mock('@angular/forms', () => ({
  FormsModule: class FormsModule {},
}));

jest.mock('@angular/material/button', () => ({
  MatButtonModule: class MatButtonModule {},
}));

jest.mock('@angular/material/input', () => ({
  MatInputModule: class MatInputModule {},
}));

import { readFileSync } from 'fs';
import { join } from 'path';
import { AddRemoveCardPageComponent } from '../src/app/angular/features/pages/add-remove-card-page/add-remove-card-page.component';
import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';

describe('AddRemoveCardPageComponent', () => {
  let service: GlobalStateService;
  let component: AddRemoveCardPageComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new AddRemoveCardPageComponent(service);
  });

  it('says the next card will start the deck and hides the delete box', () => {
    const html = readFileSync(
      join(__dirname, '../src/app/angular/features/pages/add-remove-card-page/add-remove-card-page.component.html'),
      'utf8',
    );

    expect(component.deckOpen).toBe(false);
    expect(component.deckStatus).toBe('The next card will start the deck.');
    expect(html).toContain('*ngIf="deckOpen"');
    expect(html).toContain('deleteCardInput');
    expect(html).toContain('onDelete()');
    expect(html).toContain('ADDREMOVE_DELETE');
  });

  it('stores a one-card deck from the front and back', () => {
    component.deckNameInput = 'Geography';
    component.deckInfoInput = 'Places';
    component.frontSide = 'Capital of Australia';
    component.backSide = 'Canberra';

    component.onAddCard();

    const deck = service.getFlashCardDeck();
    expect(deck?.deckName).toBe('Geography');
    expect(deck?.deckInfo).toBe('Places');
    expect(deck?.cards).toHaveLength(1);
    expect(component.frontSide).toBe('');
    expect(component.backSide).toBe('');
  });

  it('shows an error and stores nothing when the front is empty', () => {
    component.deckNameInput = 'Geography';
    component.frontSide = '';
    component.backSide = 'Canberra';

    component.onAddCard();

    expect(component.resultMessage).toBe('Front side and back side are required to add a card');
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('appends with addCard once a deck is open', () => {
    component.deckNameInput = 'Geography';
    component.frontSide = 'Capital of Australia';
    component.backSide = 'Canberra';
    component.onAddCard();

    const start = jest.spyOn(service, 'startDeckWithCard');
    const add = jest.spyOn(service, 'addCard');
    component.frontSide = 'Capital of France';
    component.backSide = 'Paris';
    component.onAddCard();

    expect(start).not.toHaveBeenCalled();
    expect(add).toHaveBeenCalled();
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual([
      'Capital of Australia',
      'Capital of France',
    ]);
    expect(component.deckStatus).toBe('Geography has 2 cards.');
  });

  it('still adds when the delete box has text, and Delete removes cards', () => {
    component.deckNameInput = 'Geography';
    component.frontSide = 'Capital of Australia';
    component.backSide = 'Canberra';
    component.onAddCard();

    component.frontSide = 'Capital of France';
    component.backSide = 'Paris';
    component.deleteCardInput = '1';
    component.onAddCard();

    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual([
      'Capital of Australia',
      'Capital of France',
    ]);

    component.onDelete();

    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual([
      'Capital of France',
    ]);
  });

  it('renames an open deck and refuses a blank name', () => {
    component.deckNameInput = 'Geography';
    component.frontSide = 'Capital of Australia';
    component.backSide = 'Canberra';
    component.onAddCard();

    component.deckNameInput = 'History';
    component.onUpdateDeckName();

    expect(service.getFlashCardDeck()?.deckName).toBe('History');
    expect(component.deckStatus).toBe('History has 1 card.');

    component.deckNameInput = '';
    component.onUpdateDeckName();

    expect(component.resultMessage).toBe('Error: No new deckName exists.');
    expect(service.getFlashCardDeck()?.deckName).toBe('History');
  });

  it('uses the shared deck-status class on both pages', () => {
    const addRemove = readFileSync(
      join(__dirname, '../src/app/angular/features/pages/add-remove-card-page/add-remove-card-page.component.html'),
      'utf8',
    );
    const importText = readFileSync(
      join(__dirname, '../src/app/angular/features/pages/create-deck-component/create-deck-component.component.html'),
      'utf8',
    );
    const css = readFileSync(join(__dirname, '../src/styles.css'), 'utf8');

    expect(addRemove).toContain('class="deck-status"');
    expect(importText).toContain('class="deck-status"');
    expect(importText).not.toContain('result-message');
    expect(css).toContain('.deck-status');
  });
});
