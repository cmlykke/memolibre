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

  it('stores a padded Update Deck Name as the trimmed name', () => {
    const { service, component } = openComponent('Geography', 'Places');
    component.newDeckName = '  Biology  ';

    component.updateDeckName();

    expect(service.getFlashCardDeck()?.deckName).toBe('Biology');
    expect(component.newDeckName).toBe('Biology');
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

function oneCardFile(fileName: string, front: string): { fileName: string; text: string } {
  return {
    fileName,
    text: JSON.stringify({
      deckName: 'Source',
      deckInfo: '',
      settings: {},
      tags: {},
      cards: [{ cardNumber: 1, frontSide: front, backSide: `back of ${front}` }],
    }),
  };
}

function frontForMergeFile(fileName: string): string {
  if (fileName === 'animals.json') {
    return 'cat';
  }
  if (fileName === 'plants.json') {
    return 'oak';
  }
  return fileName.replace(/\.json$/i, '');
}

function textForMergeFile(fileName: string): string {
  return oneCardFile(fileName, frontForMergeFile(fileName)).text;
}

function selectNamedFiles(component: ImportTextComponent, names: string[]): void {
  const input = {
    files: names.map(name => ({ name }) as File),
    value: 'chosen',
  };
  component.onMergeFilesSelected({ target: input } as unknown as Event);
}

describe('ImportTextComponent.mergeDecks', () => {
  const previousText = '## Front one\n### Back one';

  function openWithDeck(): { service: GlobalStateService; component: ImportTextComponent } {
    const service = new GlobalStateService();
    service.createNewDeckState(previousText, 'My Deck', 'old info');
    return { service, component: new ImportTextComponent(service) };
  }

  it('stores two ready files in order under the trimmed name and info', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.newDeckName = '  Biology  ';
    component.newDeckInfo = '  notes  ';
    component.onDeckContentChange('leave this text');
    component.receiveMergeFileTexts([
      oneCardFile('animals.json', 'Paw'),
      oneCardFile('plants.json', 'Leaf'),
    ]);

    component.mergeDecks();

    const deck = service.getFlashCardDeck();
    expect(deck?.deckName).toBe('Biology');
    expect(deck?.deckInfo).toBe('notes');
    expect(deck?.cards.map(card => card.frontSide)).toEqual(['Paw', 'Leaf']);
    expect(component.resultMessage).toBe('Merged 2 files, 2 cards.');
    expect(component.newDeckName).toBe('Biology');
    expect(component.newDeckInfo).toBe('notes');
    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.newDeckContent).toBe('leave this text');
  });

  it('shows the missing-name message and leaves the previous deck', () => {
    const { service, component } = openWithDeck();
    component.receiveMergeFileTexts([oneCardFile('animals.json', 'Paw')]);
    component.newDeckName = '   ';
    component.newDeckInfo = '  notes  ';

    component.mergeDecks();

    expect(component.resultMessage).toBe('Deck name is required.');
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
    expect(component.newDeckName).toBe('   ');
  });

  it('shows the file-name tag error and keeps that file name', () => {
    const { service, component } = openWithDeck();
    component.receiveMergeFileTexts([oneCardFile('My Deck.json', 'Paw')]);
    component.newDeckName = 'Biology';

    component.mergeDecks();

    expect(component.resultMessage).toBe(
      'File name "My Deck.json" produces the tag "MyDeck", which must contain only lowercase alphanumeric characters.',
    );
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
    expect(component.selectedMergeFileNames).toEqual(['My Deck.json']);
  });

  it('asks for a file when the list is empty and does not merge', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    const merge = jest.spyOn(service, 'mergeDecksState');

    component.mergeDecks();

    expect(component.resultMessage).toBe('Select at least one JSON deck.');
    expect(merge).not.toHaveBeenCalled();
  });

  it('keeps a broken-file message and does not merge', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.receiveMergeFileTexts([{ fileName: 'broken.json', text: '{' }]);
    const merge = jest.spyOn(service, 'mergeDecksState');

    component.mergeDecks();

    expect(merge).not.toHaveBeenCalled();
    expect(component.resultMessage).toBe('broken.json: Error: Could not parse the file as JSON.');
  });

  it('still imports the text area when no files are chosen', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.newDeckName = 'Capitals';
    component.newDeckInfo = 'Cities';
    component.newDeckContent = '## Capital of France\n### Paris';

    component.importDeck();

    expect(component.resultMessage).toBe('Deck created successfully');
    expect(service.getFlashCardDeck()?.deckName).toBe('Capitals');
    expect(service.getFlashCardDeck()?.deckInfo).toBe('Cities');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Capital of France']);
    expect(component.selectedMergeFileNames).toEqual([]);
  });

  it('asks for a file after a successful import when no files are chosen', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    const merge = jest.spyOn(service, 'mergeDecksState');
    component.newDeckName = 'Capitals';
    component.newDeckContent = '## Capital of France\n### Paris';
    component.importDeck();

    component.mergeDecks();

    expect(component.resultMessage).toBe('Select at least one JSON deck.');
    expect(merge).not.toHaveBeenCalled();
    expect(service.getFlashCardDeck()?.deckName).toBe('Capitals');
  });

  describe('while a file read has not finished', () => {
    const originalFileReader = globalThis.FileReader;

    beforeEach(() => {
      class WaitingFileReader {
        result: string | null = null;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;

        readAsText(): void {
        }
      }
      (globalThis as unknown as { FileReader: typeof WaitingFileReader }).FileReader = WaitingFileReader;
    });

    afterEach(() => {
      globalThis.FileReader = originalFileReader;
    });

    it('clears a previous status line when the read starts', () => {
      const service = new GlobalStateService();
      const component = new ImportTextComponent(service);
      component.resultMessage = 'Deck created successfully';

      selectNamedFiles(component, ['animals.json']);

      expect(component.resultMessage).toBe('');
      expect(component.mergeFilesReady).toBe(false);
    });
  });
});

describe('ImportTextComponent.readMergeFiles', () => {
  const originalFileReader = globalThis.FileReader;

  afterEach(() => {
    globalThis.FileReader = originalFileReader;
  });

  function useReader(readAsText: (file: File) => { fail?: boolean; text?: string }): void {
    class ScriptedFileReader {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      readAsText(file: File): void {
        const outcome = readAsText(file);
        if (outcome.fail) {
          this.onerror?.();
          return;
        }
        this.result = outcome.text ?? '';
        this.onload?.();
      }
    }
    (globalThis as unknown as { FileReader: typeof ScriptedFileReader }).FileReader = ScriptedFileReader;
  }

  it('shows both files that fail to read, and not a partial error', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    const readers: { onerror: (() => void) | null }[] = [];
    class HeldFileReader {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      readAsText(): void {
        readers.push(this);
      }
    }
    (globalThis as unknown as { FileReader: typeof HeldFileReader }).FileReader = HeldFileReader;

    selectNamedFiles(component, ['animals.json', 'plants.json']);
    component.resultMessage = 'The selected files are still being read.';

    readers[0].onerror?.();

    expect(component.resultMessage).toBe('The selected files are still being read.');
    expect(component.mergeFilesReady).toBe(false);

    readers[1].onerror?.();

    expect(component.resultMessage).toBe(
      'Error: Failed to read file animals.json\nError: Failed to read file plants.json',
    );
    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.selectedMergeFiles).toEqual([]);
    expect(component.mergeFilesReady).toBe(false);
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('shows a read failure and a parse failure in file order and does not merge', () => {
    const service = new GlobalStateService();
    service.createNewDeckState('## Front one\n### Back one', 'My Deck', '');
    const component = new ImportTextComponent(service);
    const merge = jest.spyOn(service, 'mergeDecksState');
    useReader(file => file.name === 'animals.json' ? { fail: true } : { text: '{' });

    selectNamedFiles(component, ['animals.json', 'plants.json']);
    component.mergeDecks();

    expect(component.resultMessage).toBe(
      'Error: Failed to read file animals.json\n' +
      'plants.json: Error: Could not parse the file as JSON.',
    );
    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.selectedMergeFiles).toEqual([]);
    expect(component.mergeFilesReady).toBe(false);
    expect(merge).not.toHaveBeenCalled();
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
  });

  it('keeps a batch that all loads and all parses ready, with an empty status line', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.resultMessage = 'Deck created successfully';
    useReader(file => ({ text: textForMergeFile(file.name) }));

    selectNamedFiles(component, ['animals.json', 'plants.json']);

    expect(component.resultMessage).toBe('');
    expect(component.mergeFilesReady).toBe(true);
    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.selectedMergeFiles.map(source => source.deck.cards[0].frontSide)).toEqual(['cat', 'oak']);
    expect(service.getFlashCardDeck()).toBeNull();
  });

  it('waits for each chosen file, then merges that file\'s own front', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.newDeckName = 'Biology';
    const merge = jest.spyOn(service, 'mergeDecksState');
    const readers: { finish: () => void }[] = [];
    class WaitingFileReader {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private name = '';

      readAsText(file: File): void {
        this.name = file.name;
        readers.push(this);
      }

      finish(): void {
        this.result = textForMergeFile(this.name);
        this.onload?.();
      }
    }
    (globalThis as unknown as { FileReader: typeof WaitingFileReader }).FileReader = WaitingFileReader;

    selectNamedFiles(component, ['animals.json', 'plants.json']);
    component.mergeDecks();

    expect(component.resultMessage).toBe('The selected files are still being read.');
    expect(merge).not.toHaveBeenCalled();
    expect(component.mergeFilesReady).toBe(false);

    readers.forEach(reader => reader.finish());

    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.mergeFilesReady).toBe(true);
    expect(component.resultMessage).toBe('');
    expect(component.selectedMergeFiles.map(source => source.deck.cards[0].frontSide)).toEqual(['cat', 'oak']);
    expect(textForMergeFile('animals.json')).not.toBe(textForMergeFile('plants.json'));

    component.mergeDecks();

    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['cat', 'oak']);
  });
});

describe('ImportTextComponent merge drop', () => {
  const originalFileReader = globalThis.FileReader;

  beforeEach(() => {
    class ImmediateFileReader {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      readAsText(file: File): void {
        this.result = textForMergeFile(file.name);
        this.onload?.();
      }
    }
    (globalThis as unknown as { FileReader: typeof ImmediateFileReader }).FileReader = ImmediateFileReader;
  });

  afterEach(() => {
    globalThis.FileReader = originalFileReader;
  });

  function dropFiles(component: ImportTextComponent, names: string[]): DragEvent {
    const files = names.map(name => ({ name }) as File);
    const event = {
      preventDefault: jest.fn(),
      stopPropagation: jest.fn(),
      dataTransfer: { files },
    } as unknown as DragEvent;
    component.onMergeFileDrop(event);
    return event;
  }

  it('keeps two dropped file names in order and leaves the open deck', () => {
    const service = new GlobalStateService();
    service.createNewDeckState('## Front one\n### Back one', 'My Deck', '');
    const component = new ImportTextComponent(service);
    const merge = jest.spyOn(service, 'mergeDecksState');

    dropFiles(component, ['animals.json', 'plants.json']);

    expect(component.selectedMergeFileNames).toEqual(['animals.json', 'plants.json']);
    expect(component.mergeFilesReady).toBe(true);
    expect(component.selectedMergeFiles.map(source => source.deck.cards[0].frontSide)).toEqual(['cat', 'oak']);
    expect(service.getFlashCardDeck()?.deckName).toBe('My Deck');
    expect(service.getFlashCardDeck()?.cards.map(card => card.frontSide)).toEqual(['Front one']);
    expect(merge).not.toHaveBeenCalled();
  });

  it('replaces a list already stored by receiveMergeFileTexts', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.receiveMergeFileTexts([
      { fileName: 'one.json', text: deckText('One') },
    ]);

    dropFiles(component, ['two.json', 'three.json']);

    expect(component.selectedMergeFileNames).toEqual(['two.json', 'three.json']);
    expect(component.selectedMergeFiles.map(source => source.deck.cards[0].frontSide)).toEqual(['two', 'three']);
    expect(component.mergeFilesReady).toBe(true);
  });

  it('leaves the current names and ready flag when the drop has no files', () => {
    const service = new GlobalStateService();
    const component = new ImportTextComponent(service);
    component.receiveMergeFileTexts([
      { fileName: 'animals.json', text: deckText('Animals') },
    ]);

    dropFiles(component, []);

    expect(component.selectedMergeFileNames).toEqual(['animals.json']);
    expect(component.mergeFilesReady).toBe(true);
  });

  it('calls preventDefault while a file is dragged over the zone', () => {
    const component = new ImportTextComponent(new GlobalStateService());
    const event = {
      preventDefault: jest.fn(),
      stopPropagation: jest.fn(),
    } as unknown as DragEvent;

    component.onMergeDragOver(event);

    expect(event.preventDefault).toHaveBeenCalled();
  });
});
