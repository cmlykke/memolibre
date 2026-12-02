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

import { CreateDeckComponent } from '../src/app/angular/features/pages/create-deck-component/create-deck-component.component';
import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';

describe('CreateDeckComponent.createDeck', () => {
  let service: GlobalStateService;
  let component: CreateDeckComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new CreateDeckComponent(service);
  });

  it('shows the missing-name message from createNewDeck', () => {
    component.newDeckName = '   ';
    component.newDeckContent = '### back';

    component.createDeck();

    expect(component.resultMessage).toBe('Deck name is required.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('shows the empty-content message from createNewDeck', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = '  \n\t';

    component.createDeck();

    expect(component.resultMessage).toBe('Please enter deck content.');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('reports a duplicate on the gutter line when the file starts with a blank line', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = '\n## same\n### one\n\n## same\n### two';

    component.createDeck();

    expect(component.resultMessage).toBe('Line 5: Duplicate ## content');
    expect(service.getState().practiceSession.deck).toBeNull();
  });

  it('keeps a leading space before ## as ordinary text and reports that line', () => {
    component.newDeckName = 'My Deck';
    component.newDeckContent = ' ## front\n### back';

    component.createDeck();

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

describe('CreateDeckComponent.receiveMergeFileTexts', () => {
  let service: GlobalStateService;
  let component: CreateDeckComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new CreateDeckComponent(service);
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
