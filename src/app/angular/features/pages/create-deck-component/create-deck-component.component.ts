import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GlobalStateService, PracticeSessionState } from '../../../shared/services/global-state-service';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../shared/directives/tooltip.directive';
import {TooltipKey} from '../../../shared/services/tooltip.service';

@Component({
  selector: 'app-create-deck-component',
  imports: [CommonModule, FormsModule, TooltipDirective],
  templateUrl: './create-deck-component.component.html',
  styleUrls: ['./create-deck-component.component.css'],
  standalone: true,
})
export class CreateDeckComponent {
  resultMessage: string = '';
  deckName: string | null = null;
  newDeckName: string | null = null;
  newInfoName: string | null = null;
  newDeckContent: string = '';
  showTooltips: boolean = true; // Default to true

  lineNumbers: number[] = [1];

  @ViewChild('deckTextarea') deckTextarea?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('lineGutter') lineGutter?: ElementRef<HTMLDivElement>;

  constructor(private globalStateService: GlobalStateService) {
    // Subscribe to state$ to get the showTooltips setting
    this.globalStateService.state$.subscribe(state => {
      this.showTooltips = state.appSettings['showTooltips'] === 'true';
    });

    this.globalStateService.practiceState$.subscribe((state: PracticeSessionState) => {
      const deck = state.deck;
      this.deckName = deck ? deck.deckName : null;
      if (deck) {
        this.newDeckName = deck.deckName;
        this.newInfoName = deck.deckInfo ?? '';
      }
    });

    this.globalStateService.protoDeck$.subscribe((protoDeck: string | null) => {
      this.newDeckContent = protoDeck || '';
      this.updateLineNumbers(this.newDeckContent);
    });
  }

  onDeckContentChange(content: string): void {
    this.updateLineNumbers(content);
    this.globalStateService.setProtoDeck(content);
  }

  syncLineNumberScroll(): void {
    const textarea = this.deckTextarea?.nativeElement;
    const gutter = this.lineGutter?.nativeElement;
    if (!textarea || !gutter) return;
    gutter.scrollTop = textarea.scrollTop;
  }

  private updateLineNumbers(content: string): void {
    const lines = Math.max(1, (content ?? '').split(/\r\n|\r|\n/).length);
    this.lineNumbers = Array.from({ length: lines }, (_, i) => i + 1);
  }

  updateDeckName(): void {
    if (!this.newDeckName) {
      this.resultMessage = 'Error: No new deckName exists.';
      return;
    }
    const result = this.globalStateService.updateFlashCardNameState(this.newDeckName);
    this.resultMessage = result.ok ? result.value : result.error;
  }

  createDeck(): void {
    if (!this.newDeckName?.trim()) {
      this.resultMessage = 'Deck name is required.';
      return;
    }
    if (!this.newDeckContent.trim()) {
      this.resultMessage = 'Please enter deck content.';
      return;
    }
    const result = this.globalStateService.createNewDeckState(
      this.newDeckContent.trim(),
      this.newDeckName.trim(),
      (this.newInfoName ?? '').trim(),
    );
    this.resultMessage = result.ok ? result.value : result.error;
  }

  protected readonly TooltipKey = TooltipKey;
}
