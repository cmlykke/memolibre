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

jest.mock('@angular/router', () => ({
  Router: class Router {},
}));

import { LoadUserDataComponent } from '../src/app/angular/features/pages/load-user-data/load-user-data.component';
import { FlashCardDeckCreate } from '../src/app/angular/core/services/flash-card-deck-state-management/flash-card-deck-create';
import { FlashCard } from '../src/app/angular/core/services/models/flashcard';
import { FlashCardDeck } from '../src/app/angular/core/services/models/flashcarddeck';
import { GlobalStateService } from '../src/app/angular/shared/services/global-state-service';
import { Router } from '@angular/router';

const validDeck = {
  deckName: 'Biology',
  deckInfo: 'notes',
  settings: {},
  tags: {},
  cards: [],
};

/**
 * FileReader stand-in. `null` text fires onerror; any string fires onload
 * with that text as the result. Calls happen inside readAsText, after the
 * component has assigned its handlers.
 */
function installFileReader(text: string | null): void {
  class FakeFileReader {
    result: string | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;

    readAsText(): void {
      if (text === null) {
        this.onerror?.();
        return;
      }
      this.result = text;
      this.onload?.();
    }
  }

  (globalThis as unknown as { FileReader: typeof FakeFileReader }).FileReader = FakeFileReader;
}

function fileNamed(name: string): File {
  return { name } as File;
}

describe('LoadUserDataComponent.handleFile', () => {
  let service: GlobalStateService;
  let component: LoadUserDataComponent;

  beforeEach(() => {
    service = new GlobalStateService();
    component = new LoadUserDataComponent(service, { navigate: () => undefined } as unknown as Router);
  });

  it('stores a valid deck', () => {
    installFileReader(JSON.stringify(validDeck));

    component.handleFile(fileNamed('biology.json'));

    expect(service.getFlashCardDeck()?.deckName).toBe('Biology');
    expect(component.fileName).toBe('File Loaded: Biology');
  });

  it('reports a file that is not a deck', () => {
    installFileReader('{}');

    component.handleFile(fileNamed('biology.json'));

    expect(component.fileName).toBe('Error: File is not of type FlashCardDeck');
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('reports JSON that cannot be parsed', () => {
    installFileReader('{');

    component.handleFile(fileNamed('biology.json'));

    expect(component.fileName).toBe('Error: Could not parse the file as JSON.');
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('reports a file that cannot be read', () => {
    installFileReader(null);

    component.handleFile(fileNamed('animals.json'));

    expect(component.fileName).toBe('Error: Failed to read file animals.json');
    expect(service.getFlashCardDeck()).toBeNull();
  });
});

describe('LoadUserDataComponent.downloadFlashCardDeck', () => {
  let service: GlobalStateService;
  let component: LoadUserDataComponent;
  let createObjectURL: jest.Mock;
  let anchors: { href: string; download: string; click: jest.Mock }[];
  let blobs: Blob[];
  const previousDocument = (globalThis as { document?: Document }).document;
  const previousCreateObjectURL = URL.createObjectURL;
  const previousRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-02T03:04:59.000Z'));
    anchors = [];
    blobs = [];
    createObjectURL = jest.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:deck';
    });
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = jest.fn();
    (globalThis as unknown as { document: { createElement: (tag: string) => unknown } }).document = {
      createElement: () => {
        const anchor = { href: '', download: '', click: jest.fn() };
        anchors.push(anchor);
        return anchor;
      },
    };
    service = new GlobalStateService();
    component = new LoadUserDataComponent(service, { navigate: () => undefined } as unknown as Router);
  });

  afterEach(() => {
    jest.useRealTimers();
    URL.createObjectURL = previousCreateObjectURL;
    URL.revokeObjectURL = previousRevokeObjectURL;
    if (previousDocument === undefined) {
      delete (globalThis as { document?: Document }).document;
    } else {
      globalThis.document = previousDocument;
    }
  });

  it('downloads the loaded deck as pretty JSON under a UTC name', async () => {
    service.setFlashCardDeck(validDeck);

    component.downloadFlashCardDeck();

    expect(anchors).toHaveLength(1);
    expect(anchors[0].download).toBe('2026-01-02_03:04_Biology.json');
    expect(await blobs[0].text()).toBe(JSON.stringify(service.getFlashCardDeck(), null, 2));
    expect(component.fileName).toBe('Download successful: 2026-01-02_03:04_Biology.json');
  });

  it('does nothing when no deck is loaded', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    component.downloadFlashCardDeck();

    expect(component.fileName).toBeNull();
    expect(createObjectURL).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('downloads text that Create Deck reads back', async () => {
    service.setFlashCardDeck(numberedDeck);

    component.downloadTextDeck();

    expect(anchors).toHaveLength(1);
    expect(anchors[0].download).toBe('2026-01-02_03:04_Biology.txt');
    expect(blobs[0].type).toBe('text/plain');
    expect(component.fileName).toBe('Download successful: 2026-01-02_03:04_Biology.txt');
    expect(component.fileName!.endsWith('.txt')).toBe(true);

    const [again, errors] = FlashCardDeckCreate.createNewDeck(await blobs[0].text(), 'Biology');
    expect(errors).toEqual([]);
    expect(again!.cards.map(card => card.cardNumber)).toEqual([4, 9]);
    expect(again!.cards[0].notableCards).toEqual([4, 9]);
    expect(again!.cards[0].frontSide).toBe('front four');
    expect(again!.cards[0].backSide).toBe('back four');
    expect(again!.cards[1].frontSide).toBe('front nine');
    expect(again!.cards[1].backSide).toBe('back nine');
  });

  it('explains a deck with no cards and does not download', () => {
    service.setFlashCardDeck(validDeck);

    component.downloadTextDeck();

    expect(component.fileName).toBe('The deck has no cards. Text for Create Deck needs at least one.');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('does nothing when no deck is loaded for text', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    component.downloadTextDeck();

    expect(component.fileName).toBeNull();
    expect(createObjectURL).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

function textCard(cardNumber: number, frontSide: string, backSide: string, notableCards: number[]): FlashCard {
  return {
    cardNumber,
    cardName: '',
    frontSide,
    backSide,
    primaryInfo: '',
    secondaryInfo: '',
    notableCards,
    dateOfLastReview: '2000-12-31',
    repetitionValue: 0,
    repetitionHistory: [0, 0, 0, 0, 0],
    tags: [],
  };
}

const numberedDeck: FlashCardDeck = {
  deckName: 'Biology',
  deckInfo: 'notes',
  settings: {},
  tags: {},
  cards: [
    textCard(4, 'front four', 'back four', [4, 9]),
    textCard(9, 'front nine', 'back nine', []),
  ],
};
