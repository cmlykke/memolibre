import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GlobalStateService, PracticeSessionState } from '../../../shared/services/global-state-service';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../shared/directives/tooltip.directive';
import {TooltipKey} from '../../../shared/services/tooltip.service';
import { FlashCardDeckJson } from '../../../core/services/flash-card-deck-state-management/flash-card-deck-json';
import { DeckMergeSource } from '../../../core/services/flash-card-deck-state-management/flash-card-deck-merge';

@Component({
  selector: 'app-import-text',
  imports: [CommonModule, FormsModule, TooltipDirective],
  templateUrl: './import-text.component.html',
  styleUrls: ['./import-text.component.css'],
  standalone: true,
})
export class ImportTextComponent {
  resultMessage: string = '';
  deckName: string | null = null;
  newDeckName: string | null = null;
  newDeckInfo: string | null = null;
  newDeckContent: string = '';
  showTooltips: boolean = true; // Default to true

  lineNumbers: number[] = [1];
  selectedMergeFileNames: string[] = [];
  selectedMergeFiles: DeckMergeSource[] = [];
  mergeFilesReady = false;
  private mergeReadGeneration = 0;
  private mergeReadInProgress = false;
  private appliedDeckName: string | null = null;
  private appliedDeckInfo: string | null = null;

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
      if (!deck) {
        this.appliedDeckName = null;
        this.appliedDeckInfo = null;
        return;
      }
      const info = deck.deckInfo ?? '';
      if (deck.deckName !== this.appliedDeckName || info !== this.appliedDeckInfo) {
        this.newDeckName = deck.deckName;
        this.newDeckInfo = info;
        this.appliedDeckName = deck.deckName;
        this.appliedDeckInfo = info;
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
    const result = this.globalStateService.updateDeckNameState(this.newDeckName);
    this.resultMessage = result.ok ? result.value : result.error;
  }

  importDeck(): void {
    const result = this.globalStateService.createNewDeckState(
      this.newDeckContent,
      this.newDeckName ?? '',
      this.newDeckInfo ?? '',
    );
    this.resultMessage = result.ok ? result.value : result.error;
  }

  /**
   * Stores one deck from the chosen JSON files.
   * Every click sets the status line. A read still in progress explains
   * that it is waiting. An empty list asks for a file. File errors stay.
   * Neither of those calls the service.
   */
  mergeDecks(): void {
    if (this.mergeReadInProgress) {
      this.resultMessage = 'The selected files are still being read.';
      return;
    }
    if (!this.mergeFilesReady) {
      if (this.selectedMergeFileNames.length === 0) {
        this.resultMessage = 'Select at least one JSON deck.';
      }
      return;
    }
    const result = this.globalStateService.mergeDecksState(
      this.newDeckName ?? '',
      this.newDeckInfo ?? '',
      this.selectedMergeFiles,
    );
    this.resultMessage = result.ok ? result.value : result.error;
  }

  onMergeFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    input.value = '';
    this.readMergeFiles(files);
  }

  onMergeDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  /**
   * Replaces the chosen file list. Does not merge.
   * A drop with no files leaves the current list alone.
   */
  onMergeFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) {
      return;
    }
    this.readMergeFiles(Array.from(files));
  }

  /**
   * Replaces the chosen file list. Does not merge and does not store a deck.
   * The list is mergeable only when every text is a deck.
   */
  receiveMergeFileTexts(files: { fileName: string; text: string }[]): void {
    const names: string[] = [];
    const parsed: DeckMergeSource[] = [];
    const errors: string[] = [];
    for (const file of files) {
      names.push(file.fileName);
      const [deck, error] = FlashCardDeckJson.read(file.text);
      if (!deck) {
        errors.push(this.mergeParseLine(file.fileName, error));
        continue;
      }
      parsed.push({ fileName: file.fileName, deck });
    }
    this.mergeReadInProgress = false;
    this.selectedMergeFileNames = names;
    if (errors.length !== 0) {
      this.selectedMergeFiles = [];
      this.mergeFilesReady = false;
      this.resultMessage = errors.join('\n');
      return;
    }
    this.selectedMergeFiles = parsed;
    this.mergeFilesReady = files.length > 0;
    this.resultMessage = '';
  }

  private readMergeFiles(files: File[]): void {
    const generation = ++this.mergeReadGeneration;
    this.mergeFilesReady = false;
    this.selectedMergeFiles = [];
    this.selectedMergeFileNames = files.map(file => file.name);
    if (files.length === 0) {
      this.mergeReadInProgress = false;
      return;
    }

    this.mergeReadInProgress = true;
    this.resultMessage = '';
    const outcomes: ({ text: string } | { failed: true } | undefined)[] = new Array(files.length);
    let pending = files.length;
    const settle = () => {
      if (generation !== this.mergeReadGeneration) {
        return;
      }
      pending -= 1;
      if (pending !== 0) {
        return;
      }
      this.publishMergeRead(files, outcomes);
    };
    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (generation !== this.mergeReadGeneration) {
          return;
        }
        outcomes[index] = { text: String(reader.result ?? '') };
        settle();
      };
      reader.onerror = () => {
        if (generation !== this.mergeReadGeneration) {
          return;
        }
        outcomes[index] = { failed: true };
        settle();
      };
      reader.readAsText(file);
    });
  }

  /**
   * Publishes one batch after every file has settled.
   * A read failure and a parse failure are separate lines, in file order.
   * A file that failed to read is not parsed.
   */
  private publishMergeRead(
    files: File[],
    outcomes: ({ text: string } | { failed: true } | undefined)[],
  ): void {
    this.mergeReadInProgress = false;
    const anyFailed = outcomes.some(outcome => !outcome || 'failed' in outcome);
    if (!anyFailed) {
      this.receiveMergeFileTexts(files.map((file, index) => ({
        fileName: file.name,
        text: (outcomes[index] as { text: string }).text,
      })));
      return;
    }

    const lines: string[] = [];
    files.forEach((file, index) => {
      const outcome = outcomes[index];
      if (!outcome || 'failed' in outcome) {
        lines.push(`Error: Failed to read file ${file.name}`);
        return;
      }
      const [deck, error] = FlashCardDeckJson.read(outcome.text);
      if (!deck) {
        lines.push(this.mergeParseLine(file.name, error));
      }
    });
    this.selectedMergeFileNames = files.map(file => file.name);
    this.selectedMergeFiles = [];
    this.mergeFilesReady = false;
    this.resultMessage = lines.join('\n');
  }

  private mergeParseLine(fileName: string, error: string | null): string {
    return `${fileName}: ${error ?? FlashCardDeckJson.shapeError}`;
  }

  protected readonly TooltipKey = TooltipKey;
}
