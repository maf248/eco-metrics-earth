/** A piece of a sentence; `strong` pieces are the figures, wrapped in `<strong>`. */
export interface TextSegment {
  text: string;
  strong?: boolean;
}

/** The plain text of a sentence made of segments. */
export function segmentsText(segments: readonly TextSegment[]): string {
  return segments.map(({ text }) => text).join('');
}
