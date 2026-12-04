'use client';

import { useId } from 'react';

import { FOCUS_RING_CLASS_NAME } from '@/lib/cardClassNames';

interface RegionSelectProps {
  /** Visible label; also names the select for assistive technology. */
  label: string;
  /** Screen reader only words after the label that tell two selects of one page apart. */
  hiddenLabel?: string;
  options: readonly { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}

/**
 * A labelled native select (16 regions are too many for a radio group), keyboard operable, with
 * a 44 px target and a polite live region that announces the selected region.
 */
export function RegionSelect({
  label,
  hiddenLabel,
  options,
  value,
  onChange,
}: Readonly<RegionSelectProps>) {
  const selectId = useId();
  const selected = options.find(({ id }) => id === value);

  return (
    <div>
      <label htmlFor={selectId} className="mb-1 block text-sm font-medium text-fg">
        {label}
        {hiddenLabel ? <span className="sr-only"> {hiddenLabel}</span> : null}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`min-h-11 w-full max-w-sm rounded-lg border border-line-strong bg-surface-raised px-3 text-base text-fg ${FOCUS_RING_CLASS_NAME}`}
      >
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <p role="status" className="sr-only">
        {selected ? `Showing ${selected.name}` : ''}
      </p>
    </div>
  );
}
