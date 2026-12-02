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
      'Line 2: back side (###) without a corresponding front side (##)',
    );
    expect(service.getState().practiceSession.deck).toBeNull();
  });
});
