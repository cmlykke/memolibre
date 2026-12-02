import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FlashCardDeckJson } from '../../../core/services/flash-card-deck-state-management/flash-card-deck-json';
import { FlashCardDeckTxt } from '../../../core/services/flash-card-deck-state-management/flash-card-deck-txt';
import { GlobalStateService } from '../../../shared/services/global-state-service';
import { TooltipDirective } from '../../../shared/directives/tooltip.directive';
import {TooltipKey} from '../../../shared/services/tooltip.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-load-user-data',
  imports: [CommonModule, TooltipDirective],
  templateUrl: './load-user-data.component.html',
  styleUrls: ['./load-user-data.component.css'],
  standalone: true,
})
export class LoadUserDataComponent {
  fileName: string | null = null;
  showTooltips: boolean = true; // Initialize to true (default)

  constructor(
    private globalStateService: GlobalStateService,
    private router: Router
  ) {
    this.globalStateService.state$.subscribe(state => {
      this.showTooltips = state.appSettings['showTooltips'] === 'true';
      this.fileName = state.practiceSession.deck ? `File Loaded: ${state.practiceSession.deck.deckName}` : null;
    });
  }


  goToPractice(): void {
    this.router.navigate(['/practice-page']);
  }


  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      this.handleFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (file) {
      this.handleFile(file);
    }
  }

  handleFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const fileContent = reader.result as string;
      const [parsedData, error] = FlashCardDeckJson.read(fileContent);
      if (parsedData) {
        console.log('Parsed FlashCardDeck:', parsedData);
        this.globalStateService.setFlashCardDeck(parsedData);
        return;
      }
      if (error === FlashCardDeckJson.syntaxError) {
        console.error('Error reading or parsing the file:', error);
        this.fileName = 'Error: Could not parse the file as JSON.';
        return;
      }
      this.fileName = 'Error: File is not of type FlashCardDeck';
    };
    reader.onerror = () => {
      this.fileName = `Error: Failed to read file ${file.name}`;
    };
    reader.readAsText(file);
  }

  downloadFlashCardDeck(): void {
    const flashCardDeck = this.globalStateService.getFlashCardDeck();
    if (!flashCardDeck) {
      console.error('No FlashCardDeck available to download.');
      return;
    }

    const fileName = `${this.downloadDatePrefix()}_${flashCardDeck.deckName || 'FlashCardDeck'}.json`;
    const json = JSON.stringify(flashCardDeck, null, 2);
    this.downloadFile(json, 'application/json', fileName);
    this.fileName = `Download successful: ${fileName}`;
  }

  downloadTextDeck(): void {
    const flashCardDeck = this.globalStateService.getFlashCardDeck();
    if (!flashCardDeck) {
      console.error('No FlashCardDeck available to download.');
      return;
    }

    const [text, errors] = FlashCardDeckTxt.write(flashCardDeck);
    if (!text) {
      this.fileName = errors.join('\n');
      return;
    }

    const fileName = `${this.downloadDatePrefix()}_${flashCardDeck.deckName || 'FlashCardDeck'}.txt`;
    this.downloadFile(text, 'text/plain', fileName);
    this.fileName = `Download successful: ${fileName}`;
  }

  /** UTC timestamp `YYYY-MM-DD_HH:mm`, used by every download file name. */
  private downloadDatePrefix(): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const minutes = String(now.getUTCMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}_${hours}:${minutes}`;
  }

  /** Anchor, blob, and object URL for one downloaded file. */
  private downloadFile(contents: string, mimeType: string, fileName: string): void {
    const blob = new Blob([contents], { type: mimeType });
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(blob);
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }

  protected readonly TooltipKey = TooltipKey;
}
