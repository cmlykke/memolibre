import { AfterViewInit, Component, HostListener, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { GlobalStateService } from './angular/shared/services/global-state-service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {AutoSaveService} from './angular/shared/services/auto-save.service';
import { fitTopButtonLabels } from './angular/shared/top-button-label-fit';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit, AfterViewInit {
  menuOpen: boolean = false;
  private topButtonFitFrame = 0;
  private topButtonObserver?: MutationObserver;

  constructor(
    private router: Router,
    private globalStateService: GlobalStateService,
    private autoSaveService: AutoSaveService
  ) {}

  ngOnInit() {
    this.checkForAutoSavedDeck();
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.menuOpen = false;
        this.scheduleTopButtonFit();
      }
    });
  }

  ngAfterViewInit() {
    this.scheduleTopButtonFit();
    this.topButtonObserver = new MutationObserver(mutations => {
      const affectsRow = mutations.some(mutation => this.mutationIsInTopRow(mutation));
      if (affectsRow) {
        this.scheduleTopButtonFit();
      }
    });
    this.topButtonObserver.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class'],
    });
    document.fonts?.ready.then(() => this.scheduleTopButtonFit());
  }

  @HostListener('window:resize')
  onWindowResize() {
    this.scheduleTopButtonFit();
  }

  private scheduleTopButtonFit(): void {
    cancelAnimationFrame(this.topButtonFitFrame);
    this.topButtonFitFrame = requestAnimationFrame(() => fitTopButtonLabels());
  }

  private mutationIsInTopRow(mutation: MutationRecord): boolean {
    const node = mutation.target;
    const element = node instanceof Element ? node : node.parentElement;
    return !!element?.closest('.top-buttons-container');
  }

  onMouseEnter() {
    if (this.menuUsesHover()) {
      this.menuOpen = true;
    }
  }

  onMouseLeave() {
    if (this.menuUsesHover()) {
      this.menuOpen = false;
    }
  }

  onMenuClick(event: Event) {
    if (this.menuUsesHover()) {
      return;
    }
    event.stopPropagation();
    this.menuOpen = !this.menuOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.menuUsesHover() || !this.menuOpen) {
      return;
    }
    const nav = document.querySelector('nav');
    if (nav && event.target instanceof Node && !nav.contains(event.target)) {
      this.menuOpen = false;
    }
  }

  private menuUsesHover(): boolean {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  private checkForAutoSavedDeck(): void {
    if (this.autoSaveService.hasAutoSavedDeck()) {
      const savedDeck = this.autoSaveService.restoreAutoSavedDeck();
      if (savedDeck) {
        // On mobile, a confirm dialog might not be ideal - consider a more native approach
        const timestamp = localStorage.getItem('memolibre_auto_save_timestamp');
        const formattedTime = timestamp ? new Date(timestamp).toLocaleString() : 'recently';

        // Create a non-blocking notification instead of a modal dialog
        this.showRestoreNotification(formattedTime, () => {
          this.globalStateService.setFlashCardDeck(savedDeck);
          this.autoSaveService.clearAutoSavedDeck();
        });
      }
    }
  }


  private showRestoreNotification(time: string, onRestore: () => void): void {
    // Implement a toast/banner notification that's mobile-friendly
    // This is just a placeholder - you'd implement actual UI here
    const banner = document.createElement('div');
    banner.className = 'restore-notification';
    banner.innerHTML = `
    <p>Auto-saved deck from ${time} available</p>
    <button class="restore-btn">Restore</button>
    <button class="dismiss-btn">Dismiss</button>
  `;

    document.body.appendChild(banner);

    // Add event listeners
    banner.querySelector('.restore-btn')?.addEventListener('click', () => {
      onRestore();
      document.body.removeChild(banner);
    });

    banner.querySelector('.dismiss-btn')?.addEventListener('click', () => {
      this.autoSaveService.clearAutoSavedDeck();
      document.body.removeChild(banner);
    });

    // Auto-dismiss after 10 seconds if no action taken
    setTimeout(() => {
      if (document.body.contains(banner)) {
        document.body.removeChild(banner);
      }
    }, 10000);
  }


}
