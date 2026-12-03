// C:\Users\CMLyk\WebstormProjects\memolibre\src\app\add-remove-card-page\add-remove-card-page.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { GlobalStateService } from '../../../shared/services/global-state-service';
import { FlashCard } from '../../../core/services/models/flashcard';
import { FlashCardDeck } from '../../../core/services/models/flashcarddeck';
import {TooltipDirective} from '../../../shared/directives/tooltip.directive';
import {Subscription} from 'rxjs';
import {TooltipKey} from '../../../shared/services/tooltip.service';


@Component({
  selector: 'app-add-remove-card-page',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatInputModule, TooltipDirective],
  templateUrl: './add-remove-card-page.component.html',
  styleUrls: ['./add-remove-card-page.component.css'],
})
export class AddRemoveCardPageComponent implements OnInit {
  deleteCardInput: string = '';
  cardNumber: number = 1;
  frontSide: string = '';
  backSide: string = '';
  cardName: string = '';
  tags: string = '';
  primaryInfo: string = '';
  secondaryInfo: string = '';
  deckNameInput: string = '';
  deckInfoInput: string = '';
  deckOpen: boolean = false;
  deckStatus: string = 'The next card will start the deck.';
  resultMessage: string = '';
  showTooltips: boolean = true;

  private shownDeckName: string | null = null;
  private subscription: Subscription = new Subscription();

  constructor(private globalStateService: GlobalStateService) {
    this.subscription.add(
      this.globalStateService.practiceState$.subscribe(state => {
        this.applyDeck(state.deck);
      })
    );
  }

  ngOnInit(): void {
    this.resetCardNumber();

    this.subscription.add(
      this.globalStateService.state$.subscribe(state => {
        this.showTooltips = state.appSettings['showTooltips'] === 'true';
      })
    );
  }

  resetCardNumber(): void {
    this.cardNumber = this.globalStateService.getNextCardNumber();
  }

  onAddCard(): void {
    if (!this.frontSide.trim() || !this.backSide.trim()) {
      this.resultMessage = 'Front side and back side are required to add a card';
      return;
    }

    const newCard = this.cardFromForm();
    const result = this.deckOpen
      ? this.globalStateService.addCard(newCard)
      : this.globalStateService.startDeckWithCard(this.deckNameInput, this.deckInfoInput, newCard);
    this.resultMessage = result.ok ? result.value : result.error;
    if (result.ok) {
      this.clearCardFields();
    }
  }

  onDelete(): void {
    const result = this.globalStateService.removeCards(this.deleteCardInput);
    this.resultMessage = result.ok ? result.value : result.error;
    if (result.ok) {
      this.deleteCardInput = '';
      this.resetCardNumber();
    }
  }

  onUpdateDeckName(): void {
    const result = this.globalStateService.updateFlashCardNameState(this.deckNameInput);
    this.resultMessage = result.ok ? result.value : result.error;
  }

  onClear(): void {
    this.clearCardFields();
    this.deleteCardInput = '';
  }

  private applyDeck(deck: FlashCardDeck | null): void {
    if (!deck) {
      this.deckOpen = false;
      this.deckStatus = 'The next card will start the deck.';
      this.shownDeckName = null;
      return;
    }

    this.deckOpen = true;
    const count = deck.cards.length;
    const noun = count === 1 ? 'card' : 'cards';
    this.deckStatus = `${deck.deckName} has ${count} ${noun}.`;
    if (this.shownDeckName !== deck.deckName) {
      this.deckNameInput = deck.deckName;
      this.shownDeckName = deck.deckName;
    }
  }

  private cardFromForm(): FlashCard {
    return {
      cardNumber: this.cardNumber,
      frontSide: this.frontSide,
      backSide: this.backSide,
      cardName: this.cardName.trim(),
      tags: this.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
      primaryInfo: this.primaryInfo.trim(),
      secondaryInfo: this.secondaryInfo.trim(),
      notableCards: [],
      dateOfLastReview: new Date().toISOString().split('T')[0],
      repetitionValue: 0,
      repetitionHistory: [0, 0, 0, 0, 0],
    };
  }

  private clearCardFields(): void {
    this.frontSide = '';
    this.backSide = '';
    this.cardName = '';
    this.tags = '';
    this.primaryInfo = '';
    this.secondaryInfo = '';
    this.resetCardNumber();
  }

  protected readonly TooltipKey = TooltipKey;

}
