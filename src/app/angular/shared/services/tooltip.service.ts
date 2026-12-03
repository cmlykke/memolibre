// src/app/angular/shared/services/tooltip.service.ts

import { Injectable } from '@angular/core';

export enum TooltipKey {
  CIRCULATION_INCREASE =
    "Increase the repetition value for this card (or all cards if none are chosen), " +
    "making it show up less frequently in future practice sessions",
  CIRCULATION_DECREASE =
    "Decrease the repetition value for this card (or all cards if none are chosen), " +
    "making it show up more frequently in future practice sessions",
  CIRCULATION_TITLE =
    "In this page, you can adjust how often a card appears in " +
    "your practice sessions by modifying its circulation value",
  CIRCULATION_NUMBER =
    "This number shows the current circulation value of the card - " +
    "higher values mean the card will appear less frequently",
  CIRCULATION_LIST = "View and manage all cards with their circulation values",
  ADDREMOVE_UPDATE =
    "Add this card. The first card starts the deck. Later cards are added to the open deck.",
  ADDREMOVE_CLEAR = "Clear the card fields. The deck name and deck info stay.",
  ADDREMOVE_TITLE =
    "The first card starts the deck. Later cards are added here.\n" +
    "A long deck can be pasted on Import Text.\n\n" +
    "Card Numbering:\n" +
    "• The Card Number field defaults to the next available number.\n" +
    "• You can insert cards at any position by entering a different number.\n" +
    "• Cards are always renumbered sequentially after adding or deleting.\n" +
    "• It is not possible to edit an existing card from this page.\n" +
    "Instead, find the card in the search page and edit it there.",
  ADDREMOVE_DECKNAME =
    "A blank name at the start becomes \"Untitled deck\". " +
    "After the deck exists, this same field renames it.",
  ADDREMOVE_DECKINFO =
    "Info for the new deck. It is stored when the first card starts the deck.",
  ADDREMOVE_UPDATENAME = "Save the name typed in the deck name field.",
  ADDREMOVE_DELETE =
    "Delete the card numbers in the box. Use a range such as 239-435, or a list such as 234,345,456.",
  ADDREMOVE_STARTSTATUS =
    "No deck is open. The next card you add starts the deck.",
  IMPORTTEXT_TITLE =
    "This page imports a deck written with # markers and a //// glossary. " +
    "To type cards one at a time, open Add/Remove Card.",
  IMPORTTEXT_NEWNAMEBUTTON = "Click to rename your current deck",
  IMPORTTEXT_NEWNAMEFIELD = "Enter a new name for your deck",
  IMPORTTEXT_NEWINFOFIELD = "Enter info/description for your new deck",
  IMPORTTEXT_IMPORTBUTTON =
    "Import the deck written in the text box. This replaces the open deck.",
  IMPORTTEXT_TEXTFIELD =
    "Paste your deck content here using these rules:\n" +
    "\n" +
    "Card boundaries:\n" +
    "• A new card starts at a line beginning with '#' (title) or '##' (front).\n" +
    "• A '##' line directly after a title is that card's front, not another card.\n" +
    "• A later line beginning with '#' or '##' starts the next card.\n" +
    "• Blank lines belong to the current section. Leading and trailing whitespace is removed from each section.\n" +
    "\n" +
    "Markers (1–8 '#' at the very start of a line. The text may follow on that line, with or without a space, or on the lines below):\n" +
    "• # Title (optional).\n" +
    "• ## Front (required).\n" +
    "• ### Back (required), after the front.\n" +
    "• #### Tags (optional, space-separated, lowercase letters and digits). The same tag is not repeated in one #### section.\n" +
    "• ##### Primary info (optional).\n" +
    "• ###### Secondary info (optional).\n" +
    "• ####### Card number (optional). One integer. If any card has this section, every card needs it. A repeated number is not allowed. Each number must be greater than the numbers before it. A gap is allowed. With no card numbers in the file, cards are numbered 1, 2, 3, ...\n" +
    "• ######## Notable cards (optional). Integers separated by spaces. A repeated number is kept. Each number must be a card in the deck.\n" +
    "• A line starting with 9 or more '#' is not allowed.\n" +
    "• A space or other character before '#' makes those '#' ordinary text.\n" +
    "\n" +
    "Order:\n" +
    "• Every card needs a non-empty ## and a non-empty ###, in that order.\n" +
    "• Optional markers come after the back, in increasing order, each level once.\n" +
    "• A second ### is a back without its own front, and is not allowed.\n" +
    "• All front sides in the file must be unique.\n" +
    "\n" +
    "Glossary:\n" +
    "• A line beginning with '////' starts the tag glossary and ends the cards.\n" +
    "• No card marker may appear after that line. A '#' that does not start a line is ordinary text.\n" +
    "• Each unique tag has exactly one '////' line. The word after '////' is that tag. A description on the lines below is optional.\n" +
    "• '####' may be followed directly by '////'.\n" +
    "\n" +
    "Example:\n" +
    "# Remember Geography\n" +
    "## Capital of Australia\n" +
    "### Canberra\n" +
    "\n" +
    "It became the capital in 1908.\n" +
    "#### geography countries\n" +
    "##### 14 December 1908: Chosen as capital\n" +
    "###### Location: DMS 35°17′35″ S, 149°07′37″ E\n" +
    "\n" +
    "## Another front\n" +
    "### Another back\n" +
    "\n" +
    "//// geography\n" +
    "About the geography tag.\n" +
    "//// countries\n" +
    "About the countries tag.",
  IMPORTTEXT_MERGESELECT =
    "Choose one or more deck files in the JSON shape the Load page accepts.\n" +
    "The order of the files is the order of the cards after a merge.\n" +
    "Choosing files again replaces this list.\n" +
    "This button only loads the files. The Merge button builds the deck.",
  IMPORTTEXT_MERGEBUTTON =
    "Build one deck from the JSON files listed here.\n" +
    "Cards stay in file order. Each card keeps its contents and gains a tag taken from its file name, so Search can find the cards from that file.\n" +
    "The deck name and info are the fields above.\n" +
    "This replaces the current deck.\n" +
    "If a file name is not a legal tag, or that tag already exists, nothing is stored.",
  IMPORTTEXT_MERGEDROP =
    "Drop one or more JSON deck files here.\n" +
    "The drop order is the order of the cards after a merge.\n" +
    "A drop replaces the current file list.\n" +
    "Dropping files does not merge them. The Merge button does that.",

  LOADDATA_TITLE =
    "In this page, you can import flashcard decks from your device " +
    "or download them from external sources",
  LOADDATA_SELECTBUTTON = "Browse your device to select a deck file to import",
  LOADDATA_DOWNLOADBUTTON = "Download your current deck to save or share with others",
  LOADDATA_DOWNLOADTXT =
    "Download the current deck as a text file for the Import Text page.\n" +
    "Pasting that text into Import Text rebuilds the cards, the tag glossary, the card numbers, and the notable cards. " +
    "Type the same deck name and deck info on that form if those should match too.\n" +
    "Practice counts are not in this file. Import Text starts those fresh.\n" +
    "If this deck cannot be written in that format, nothing is downloaded and this page explains why.",
  LOADDATA_DRAGANDDROP = "Drag and drop a deck file here to quickly import it",
  LOADDATA_GOTOPRACTICE = "Start practicing with the currently loaded deck",
  PRACTICE_UNLOCKTAGS =
    "Toggle the ability to modify tags during practice - " +
    "unlock to add or edit tags as you study",
  PRACTICE_UNDO = "Undo your last action or card rating",
  PRACTICE_REDO = "Redo an action that was previously undone",
  PRACTICE_COUNTERALL = "Total number of cards you've practiced in this session",
  PRACTICE_COUNTERPOSITIVE = "Number of cards you've rated positively in this session",
  SEARCH_TITLE =
    "In this page, you can search through your flashcards " +
    "using various criteria to find specific cards",
  SEARCH_MAXRESULTSLIMIT = 'Enter a number to limit how many search results are displayed. Default is 100',
  SEARCH_UNLOCKTAGS =
    "Toggle the ability to modify tags while searching - " +
    "unlock to edit tags on found cards",
  SEARCH_CLEAR = "Clear all search filters and start a new search",
  SEARCH_CARDNUMBERFIELD = "Enter a specific card number to find that exact card",
  SEARCH_FRONTSIDEREGEXFIELD =
    "Search for text on the front side of cards using regular expressions",
  SEARCH_BACKSIDEREGEXFIELD =
    "Search for text on the back side of cards using regular expressions",
  SEARCH_TAGREGEXFIELD = "Search for cards with specific tags using regular expressions",
  TAG_TITLE =
    "In this page, you can view, create, edit, and organize tags for all your flashcards",
  TAG_UNLOCKTAGS = "Toggle the ability to modify tags - unlock to add, edit, or delete tags",
  TAG_SORTBUTTON = "Change the sorting order of tags between alphabetical and frequency-based",
  TAG_ADDTAG = "Create a new tag to categorize your flashcards",
  TAG_SEARCHFIELD = "Filter tags by name using regular expressions to find specific tags",
  PRACTICESETTINGS_TITLE =
    "In this page, you can customize your practice experience with font sizes, " +
    "display options, and study behavior",
  PRACTICESETTINGS_SAVE = "Save all your practice settings changes",
  APPSETTINGS_TITLE =
    "In this page, you can configure general application settings and preferences",
  APPSETTINGS_SAVE = "Save all application setting changes",
  // Add to tooltip.service.ts in the TooltipKey enum
  APPSETTINGS_SHOWTOOLTIPS =
    "Enable this to display helpful tooltips throughout the application. " +
    "Tooltips provide guidance and explanations for each feature.",
  APPSETTINGS_AUTOSAVE =
    "When enabled, this feature automatically saves your flashcard deck in several situations: " +
    "1) When you close or refresh the browser, " +
    "2) When your mobile device goes to sleep or you switch to another app, " +
    "3) Periodically every 30 seconds after changes are made. " +
    "If your session ends unexpectedly, you'll be prompted to restore your saved deck when you return. " +
    "This helps prevent data loss without requiring manual saving.",
}

// ... existing code ...
@Injectable({
  providedIn: 'root'
})
export class TooltipService {

  getTooltip(key: TooltipKey | string): string {
    // If the key is from the TooltipKey enum, return its value
    if (Object.values(TooltipKey).includes(key as TooltipKey)) {
      return key as string;
    }

    // If the key is a string that matches a key in the TooltipKey enum
    const tooltipKey = key as keyof typeof TooltipKey;
    if (TooltipKey[tooltipKey] !== undefined) {
      return TooltipKey[tooltipKey];
    }

    // Fallback for unknown keys
    return `No tooltip found for key: ${key}`;
  }
}
