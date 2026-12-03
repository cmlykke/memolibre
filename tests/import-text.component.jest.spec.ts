jest.mock('@angular/core', () => {
  const decorator = () => (target: any) => target;
  const propertyDecorator = () => () => {};
  return {
    Injectable: decorator,
    Component: decorator,
    Directive: decorator,
    ViewChild: propertyDecorator,
    Input: propertyDecorator,
    HostListener: propertyDecorator,
    ElementRef: class ElementRef {},
    Renderer2: class Renderer2 {},
  };
});

jest.mock('@angular/common', () => ({
  CommonModule: class CommonModule {},
}));

jest.mock('@angular/forms', () => ({
  FormsModule: class FormsModule {},
}));

import { ImportTextComponent } from '../src/app/angular/features/pages/import-text/import-text.component';
import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';

describe('ImportTextComponent.importDeck', () => {
  let service: GlobalStateService;
  let component: ImportTextComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new ImportTextComponent(service);
  });

  it('shows the missing-name message from createNewDeck', () => {
    component.newDeckName = '   ';
    component.newDeckContent = '### back';

    component.importDeck();

    expect(component.resultMessage).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows the empty-content message from createNewDeck', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = '  \n\t';

    component.importDeck();

    expect(component.resultMessage).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('reports a duplicate on the gutter line when the file starts with a blank line', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = '\n## same\n### one\n\n## same\n### two';

    component.importDeck();

    expect(component.resultMessage).toBe('Line 5: Duplicate ## content');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('keeps a leading space before ## as ordinary text and reports that line', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = ' ## front\n### back';

    component.importDeck();

    expect(component.resultMessage).toBe(
      'Line 1: text before the first section\n' +
      'Line 2: back side (###) without a corresponding front side (##)',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });
});

function deckText(deckName: string): string {
  return JSON.stringify({
    deckName,
    deckInfo: '',
    settings: {},
    tags: {},
    cards: [],
  });
}

describe('ImportTextComponent deck name and info', () => {
  const cardText = '## Front\n### Back';

  function openComponent(name: string, info: string): { service: GlobalStateService; component: ImportTextComponent } {
    const service = new GlobalStateService();
    service.createNewDeckState(cardText, name, info);
    return { service, component: new ImportTextComponent(service) };
  }

  it('shows the open deck name and info', () => {
    const { component } = openComponent('Geography', 'Places');

    expect(component.newDeckName).toBe('Geography');
    expect(component.newDeckInfo).toBe('Places');
  });

  it('keeps a typed name and info when the text box changes', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';

    component.onDeckContentChange('## Capital of France\n### Paris');

    expect(component.newDeckName).toBe('Capitals');
    expect(component.newDeckInfo).toBe('Cities');
    expect(component.newDeckContent).toBe('## Capital of France\n### Paris');
    expect(service.getFlashCardDeck()?.deckName).toBe('Geography');
  });

  it('does not refill the fields when the draft is saved from outside the form', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';

    service.setProtoDeck('## Capital of France\n### Paris');

    expect(component.newDeckName).toBe('Capitals');
    expect(component.newDeckInfo).toBe('Cities');
    expect(component.newDeckContent).toBe('## Capital of France\n### Paris');
  });

  it('follows the stored name after Update Deck Name', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = 'Capitals';

    component.updateDeckName();

    expect(service.getFlashCardDeck()?.deckName).toBe('Capitals');
    expect(component.newDeckName).toBe('Capitals');
    expect(component.newDeckInfo).toBe('Places');
  });

  it('shows the stored name and info after a successful import', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';
    component.newDeckContent = '## Capital of France\n### Paris';

    component.importDeck();

    expect(service.getFlashCardDeck()?.deckName).toBe('Capitals');
    expect(service.getFlashCardDeck()?.deckInfo).toBe('Cities');
    expect(component.newDeckName).toBe('Capitals');
    expect(component.newDeckInfo).toBe('Cities');
  });

  it('leaves the typed name and info in place when import fails', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';
    component.newDeckContent = 'not a deck';

    component.importDeck();

    expect(service.getFlashCardDeck()?.deckName).toBe('Geography');
    expect(service.getFlashCardDeck()?.deckInfo).toBe('Places');
    expect(component.newDeckName).toBe('Capitals');
    expect(component.newDeckInfo).toBe('Cities');
  });

  it('fills the fields from the next deck after the open deck is cleared', () => {
    const { service, component } = openComponent('Geography', 'Places');
    service.clearFlashCardDeck();
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';

    service.createNewDeckState(cardText, 'Geography', 'Places');

    expect(component.newDeckName).toBe('Geography');
    expect(component.newDeckInfo).toBe('Places');
  });
});

describe('ImportTextComponent.receiveMergeFileTexts', () => {
  let service: GlobalStateService;
  let component: ImportTextComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new ImportTextComponent(service);
  });

  it('shows two selected files in the given order', () => {
    component.receiveMergeFileTexts([
      { fileName: 'animals.json', text: deckText('Animals') },
      { fileName: 'plants.json', text: deckText('Plants') },
    ]);

    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.selectedMergeFiles.map(source => source.deck.deckName)).toEqual(['Animals', 'Plants']);
    expect(component.mergeFilesReady).toBe(true);
  });

  it('replaces the previous selection', () => {
    component.receiveMergeFileTexts([
      { fileName: 'one.json', text: deckText('One') },
    ]);

    component.receiveMergeFileTexts([
      { fileName: 'two.json', text: deckText('Two') },
      { fileName: 'three.json', text: deckText('Three') },
    ]);

    expect(component.selectedMergeFileNames).toEqual(['two.json', 'three.json']);
    expect(component.selectedMergeFiles.map(source => source.fileName)).toEqual(['two.json', 'three.json']);
  });

  it('reports one broken JSON file and does not change the current deck', () => {
    service.createNewDeckState('## Front one\n### Back one', 'My Deck', '');

    component.receiveMergeFileTexts([
      { fileName: 'broken.json', text: '{' },
    ]);

    expect(component.resultMessage).toBe('broken.json: Error: Could not parse the file as JSON.');
    expect(component.mergeFilesReady).toBe(false);
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
  });

  it('does not change the current deck when the selection is valid', () => {
    service.createNewDeckState('## Front one\n### Back one', 'My Deck', '');

    component.receiveMergeFileTexts([
      { fileName: 'animals.json', text: deckText('Animals') },
    ]);

    expect(component.resultMessage).toBe('');
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
  });
});
