/**
 * File-title tags for a merged deck.
 * The tag is derived from the file name alone. Deck contents are not read.
 */
export class FlashCardDeckMerge {
  /**
   * Turns a file name into a tag key.
   * A final ".json" suffix is removed in any letter case, then whitespace
   * is removed. The key must be non-empty visible ASCII.
   */
  public static tagForFileName(fileName: string): [string | null, string | null] {
    const withoutSuffix = fileName.replace(/\.json$/i, '');
    const key = withoutSuffix.replace(/\s+/g, '');
    if (!key) {
      return [null, `File name "${fileName}" does not produce a tag.`];
    }
    if (!/^[\x21-\x7E]+$/.test(key)) {
      return [null, `File name "${fileName}" must contain only visible ASCII characters.`];
    }
    return [key, null];
  }
}
