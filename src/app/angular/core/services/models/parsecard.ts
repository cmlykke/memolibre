
export type ParseCard = {
  startLine: number | null;
  cardTitle: string;
  frontLines: string[];
  backLines: string[];
  tags: string[];
  primaryInfo: string;
  secondaryInfo: string;
  seenMarkers: Set<number>; // counts 2..6
  currentSide: 'front' | 'back' | null;
  started: boolean;
};
