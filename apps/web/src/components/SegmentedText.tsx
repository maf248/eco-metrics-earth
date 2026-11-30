import type { TextSegment } from '@/lib/textSegments';

interface SegmentedTextProps {
  segments: readonly TextSegment[];
}

/** A sentence whose figures stand out in bold and never break across lines. */
export function SegmentedText({ segments }: Readonly<SegmentedTextProps>) {
  return segments.map(({ text, strong }) =>
    strong ? (
      <strong key={text} className="whitespace-nowrap font-bold text-fg">
        {text}
      </strong>
    ) : (
      text
    ),
  );
}
