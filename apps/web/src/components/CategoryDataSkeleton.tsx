import type { ReactNode } from 'react';

import { ChartSkeleton } from '@/components/charts/ChartSkeleton';
import { CARD_CLASS_NAME, KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import { CATEGORY_SKELETONS, type SkeletonBlock } from '@/lib/categorySkeletons';
import { waterFootprintCategorySlugMap } from '@eco-metrics/shared';
import type { EcoCategory } from '@eco-metrics/shared';

const PULSE_CLASS_NAME = 'bg-well motion-safe:animate-pulse';
const PRODUCT_CHIPS = ['All', ...Object.values(waterFootprintCategorySlugMap)];
const PRODUCT_ITEMS = ['first', 'second', 'third'];

/** Text drawn as bars, so its lines break exactly where the real copy does. */
function Bars({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <span
      className={`select-none rounded-md box-decoration-clone text-transparent ${PULSE_CLASS_NAME}`}
    >
      {children}
    </span>
  );
}

function Intro({ text, note, noteHeading }: Readonly<Extract<SkeletonBlock, { kind: 'intro' }>>) {
  return (
    <>
      <p className={`text-center ${note ? 'mb-3' : 'mb-6'}`}>
        <Bars>{text}</Bars>
      </p>
      {noteHeading && (
        <p className="mb-2 mt-6 text-center text-xl font-semibold">
          <Bars>{noteHeading}</Bars>
        </p>
      )}
      {note && (
        <p className="mb-6 text-center text-sm">
          <Bars>{note}</Bars>
        </p>
      )}
    </>
  );
}

function KeyFigures({
  lead,
  details,
  note,
}: Readonly<Extract<SkeletonBlock, { kind: 'keyFigures' }>>) {
  return (
    <div className={KEY_FIGURES_CLASS_NAME}>
      <p className="text-xl leading-relaxed sm:text-2xl">
        <Bars>{lead}</Bars>
      </p>
      {details.map((detail) => (
        <p key={detail} className="mt-2 text-lg leading-relaxed sm:text-xl">
          <Bars>{detail}</Bars>
        </p>
      ))}
      {note && (
        <p className="mt-3 text-sm">
          <Bars>{note}</Bars>
        </p>
      )}
    </div>
  );
}

function FigureGrid({
  heading,
  columns,
  figures,
  notes,
}: Readonly<Extract<SkeletonBlock, { kind: 'figureGrid' }>>) {
  return (
    <div className={KEY_FIGURES_CLASS_NAME}>
      {heading && (
        <p className="mb-4 text-xl font-semibold">
          <Bars>{heading}</Bars>
        </p>
      )}
      <ul
        className={columns === 3 ? 'grid lg:grid-cols-3 lg:gap-8' : 'grid sm:grid-cols-2 sm:gap-8'}
      >
        {figures.map(({ label, value, lines, note, source, disclosure }) => (
          <li
            key={label}
            className={`border-t border-line-divider py-6 first:border-t-0 first:pt-0 last:pb-0 ${columns === 3 ? 'lg:border-t-0 lg:py-0' : 'sm:border-t-0 sm:py-0'}`}
          >
            <p className="text-sm font-medium">
              <Bars>{label}</Bars>
            </p>
            <p className="mt-1 whitespace-nowrap text-3xl font-bold sm:text-4xl">
              <Bars>{value}</Bars>
            </p>
            <div className="mt-2 space-y-1 text-sm">
              {lines.map((line) => (
                <p key={line}>
                  <Bars>{line}</Bars>
                </p>
              ))}
            </div>
            {note && (
              <p className="mt-2 text-xs">
                <Bars>{note}</Bars>
              </p>
            )}
            {source && (
              <p className="mt-2 text-xs">
                <Bars>{source}</Bars>
              </p>
            )}
            {disclosure && (
              <p className="mt-1 flex min-h-11 items-center justify-center px-1 text-sm">
                <Bars>{disclosure}</Bars>
              </p>
            )}
          </li>
        ))}
      </ul>
      {notes?.map((note) => (
        <p key={note} className="mt-4 text-sm">
          <Bars>{note}</Bars>
        </p>
      ))}
    </div>
  );
}

function Control({
  label,
  className,
  box,
}: Readonly<{ label: string; className: string; box: string }>) {
  return (
    <div className={className}>
      <p className="mb-1 text-sm">
        <Bars>{label}</Bars>
      </p>
      <div className={`rounded-lg ${box} ${PULSE_CLASS_NAME}`} />
    </div>
  );
}

function Explorer({
  heading,
  intro,
  chartTitle,
  subtitle,
  hasMeasureToggle,
  hasDonut,
  follows,
}: Readonly<Extract<SkeletonBlock, { kind: 'explorer' }>>) {
  return (
    <div className={`${follows ? 'mt-8 ' : ''}${CARD_CLASS_NAME}`}>
      <p className="mb-4 text-xl font-semibold">
        <Bars>{heading}</Bars>
      </p>
      {intro && (
        <p className="text-sm">
          <Bars>{intro}</Bars>
        </p>
      )}
      <div
        className={`${intro ? 'mt-4 ' : ''}flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`}
      >
        <Control label="Country" className="w-full max-w-sm" box="h-11" />
        {hasMeasureToggle && <Control label="Measure" className="w-52" box="h-13.5" />}
      </div>
      <p
        className={`mt-6 text-base font-semibold leading-snug sm:text-lg ${subtitle ? '' : 'mb-2'}`}
      >
        <Bars>{chartTitle}</Bars>
      </p>
      {subtitle && (
        <p className="my-2 text-sm">
          <Bars>{subtitle}</Bars>
        </p>
      )}
      <ChartSkeleton />
      {hasDonut && (
        <div className="mt-6">
          <ChartSkeleton variant="donut" />
        </div>
      )}
    </div>
  );
}

function MapCard({
  title,
  heading,
  subtitle,
  hasMeasureToggle,
  toggleRows = 2,
  hasYearSlider,
  legendLabels,
  hasTableDisclosure,
}: Readonly<Extract<SkeletonBlock, { kind: 'map' }>>) {
  return (
    <div className={`mt-8 ${CARD_CLASS_NAME}`}>
      {heading && (
        <p className="mb-4 text-xl font-semibold">
          <Bars>{heading}</Bars>
        </p>
      )}
      <p className="text-base font-semibold leading-snug sm:text-lg">
        <Bars>{title}</Bars>
      </p>
      {subtitle && (
        <p className="mt-1 text-sm">
          <Bars>{subtitle}</Bars>
        </p>
      )}
      {hasMeasureToggle && (
        <div className="mt-3">
          <Control
            label="Measure"
            className="w-full sm:w-lg"
            box={toggleRows === 1 ? 'h-13.5' : 'h-25.5 sm:h-13.5'}
          />
        </div>
      )}
      {hasYearSlider && <div className={`mt-9 h-11.5 rounded-lg ${PULSE_CLASS_NAME}`} />}
      <div className={heading ? 'mt-2' : 'mt-3'}>
        <ChartSkeleton variant="map" />
      </div>
      {legendLabels && (
        <ul className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-2 text-[11px] sm:gap-x-4 sm:text-xs">
          {legendLabels.map((label) => (
            <li key={label} className="flex flex-col items-center gap-1 leading-tight">
              <span className={`block h-2.5 w-7 rounded-sm ${PULSE_CLASS_NAME}`} />
              <span className="whitespace-nowrap">
                <Bars>{label}</Bars>
              </span>
            </li>
          ))}
        </ul>
      )}
      {hasTableDisclosure && (
        <div className="mt-4 border-t border-line-subtle pt-2">
          <div className="flex min-h-11 items-center px-1">
            <Bars>View data table</Bars>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartCard({
  heading,
  intro,
  chartTitle,
  variant,
  hasMeasureToggle,
  follows,
}: Readonly<Extract<SkeletonBlock, { kind: 'chart' }>>) {
  return (
    <div className={`${follows ? 'mt-8 ' : ''}${CARD_CLASS_NAME}`}>
      <p className="mb-4 text-xl font-semibold">
        <Bars>{heading}</Bars>
      </p>
      {intro && (
        <p className="text-sm">
          <Bars>{intro}</Bars>
        </p>
      )}
      {hasMeasureToggle && <Control label="View" className="mt-4 w-52" box="h-13.5" />}
      <p className="mb-2 mt-6 text-base font-semibold leading-snug sm:text-lg">
        <Bars>{chartTitle}</Bars>
      </p>
      <ChartSkeleton variant={variant} />
    </div>
  );
}

function ProductList({
  heading,
  status,
}: Readonly<Extract<SkeletonBlock, { kind: 'productList' }>>) {
  return (
    <>
      <p className="mb-4 text-xl font-semibold">
        <Bars>{heading}</Bars>
      </p>
      <div className="mb-6 flex flex-wrap gap-2">
        {PRODUCT_CHIPS.map((chip) => (
          <div key={chip}>
            <span
              className={`select-none rounded-full px-3 py-1 text-sm text-transparent ${PULSE_CLASS_NAME}`}
            >
              {chip}
            </span>
          </div>
        ))}
      </div>
      <p className="mb-4 text-sm">
        <Bars>{status}</Bars>
      </p>
      <div data-testid="product-list-skeleton" className="space-y-4 lg:space-y-2">
        {PRODUCT_ITEMS.map((item) => (
          <div key={item} className={`h-60 rounded-lg lg:h-10 ${PULSE_CLASS_NAME}`} />
        ))}
      </div>
    </>
  );
}

function Block({ block }: Readonly<{ block: SkeletonBlock }>) {
  switch (block.kind) {
    case 'intro':
      return <Intro {...block} />;
    case 'keyFigures':
      return <KeyFigures {...block} />;
    case 'figureGrid':
      return <FigureGrid {...block} />;
    case 'explorer':
      return <Explorer {...block} />;
    case 'map':
      return <MapCard {...block} />;
    case 'chart':
      return <ChartCard {...block} />;
    case 'productList':
      return <ProductList {...block} />;
  }
}

/** The data region of a category while it loads: its declared blocks, or nothing. */
export function CategoryDataSkeleton({ category }: Readonly<{ category: EcoCategory }>) {
  const blocks = CATEGORY_SKELETONS[category];
  if (!blocks) {
    return null;
  }

  const isList = blocks.some(({ kind }) => kind === 'productList');
  return (
    <div
      data-testid="category-data-skeleton"
      aria-hidden="true"
      className="mt-8 flex w-full justify-center"
    >
      <div className={`w-full pb-12 sm:px-4 ${isList ? 'max-w-6xl' : 'max-w-4xl'}`}>
        {blocks.map((block) => (
          // A category may repeat a kind (two cards), so the kind alone is not a key.
          <Block key={JSON.stringify(block)} block={block} />
        ))}
      </div>
    </div>
  );
}
