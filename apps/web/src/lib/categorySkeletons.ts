import {
  AIR_CLASS_LABELS,
  AIR_MEASURE_NOTES,
  AIR_POLLUTION_TITLE,
  AIR_QUALITY_INTRO,
  PM25_EXPLANATION,
} from '@/lib/airPollution';
import { BURNED_CLASS_LABELS, BURNED_MEASURE_NOTES, burnedAreaMapTitle } from '@/lib/burnedArea';
import { WASTE_INTRO } from '@/lib/wasteCopy';
import { WATER_FOOTPRINT_HEADINGS } from '@/lib/waterFootprintHeadings';
import { BURNED_AREA_TITLE, WILDFIRES_INTRO } from '@/lib/wildfiresCopy';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type { EcoCategory } from '@eco-metrics/shared';

/** The text of a block is sample copy, drawn as bars: it wraps like the real text at any width. */
export type SkeletonBlock =
  | {
      kind: 'intro';
      text: string;
      /** Heading of the note, when it has one. */
      noteHeading?: string;
      note?: string;
    }
  | { kind: 'keyFigures'; lead: string; details: readonly string[]; note?: string }
  /** A grid of headline figures: a label, a large value, short lines and a source each. */
  | {
      kind: 'figureGrid';
      /** Heading of the panel, when it has one. */
      heading?: string;
      /** Columns from the widest breakpoint: two from `sm` when omitted, three from `lg` for `3`. */
      columns?: 3;
      figures: readonly {
        label: string;
        value: string;
        lines: readonly string[];
        /** The note on the method of the figure, when it has one. */
        note?: string;
        /** The source line under the figure, when it has one. */
        source?: string;
        /** Sizing text of the one-line disclosure summary under the source, when it has one. */
        disclosure?: string;
      }[];
      /** Notes under the figures. */
      notes?: readonly string[];
    }
  | {
      kind: 'explorer';
      heading: string;
      /** Paragraph between the heading and the controls, when the section has one. */
      intro?: string;
      chartTitle: string;
      /** Text under the chart title, when the page has one. */
      subtitle?: string;
      hasMeasureToggle?: boolean;
      hasDonut?: boolean;
      /** Whether the card follows another card of the page, which sets it apart by a margin. */
      follows?: boolean;
    }
  | {
      kind: 'map';
      title: string;
      /** Card heading above the map title, when the card has one. */
      heading?: string;
      /** Text under the map title, when the card has one. */
      subtitle?: string;
      hasMeasureToggle?: boolean;
      /** Rows of the measure toggle below `sm`; two when omitted. */
      toggleRows?: 1 | 2;
      /** Whether a year slider separates the title from the map. */
      hasYearSlider?: boolean;
      /** Legend class labels, drawn as swatches under the map, when the map has a legend. */
      legendLabels?: readonly string[];
      /** Whether a collapsed "View data table" disclosure closes the card. */
      hasTableDisclosure?: boolean;
    }
  | {
      kind: 'chart';
      heading: string;
      /** Text under the heading, when the card has one. */
      intro?: string;
      chartTitle: string;
      /** Silhouette of the chart; a line chart when omitted. */
      variant?: 'series' | 'donut';
      /** Whether a measure toggle sits between the text and the chart title. */
      hasMeasureToggle?: boolean;
      /** Whether the card follows another card of the page, which sets it apart by a margin. */
      follows?: boolean;
    }
  | { kind: 'productList'; heading: string; status: string };

/**
 * The data region of each category with live data, top to bottom, down to the first chart or
 * list: what the visitor sees before scrolling must not move when the page arrives. It is
 * separate from `CATEGORY_PAGES`, which is server-only, because a pending navigation reads it on
 * the client. A category absent here is a placeholder: it has no data region and no skeleton.
 */
export const CATEGORY_SKELETONS: Partial<Record<EcoCategory, readonly SkeletonBlock[]>> = {
  [ECO_CATEGORIES.AIR_QUALITY]: [
    {
      kind: 'intro',
      text: AIR_QUALITY_INTRO,
    },
    {
      kind: 'keyFigures',
      lead: 'Dirty air takes 1.9 years off the average life.',
      details: [
        'In 2024, 99.5% of people breathed air above the level recommended by the World Health Organization (WHO). Only a few of the 242 places met it, and all of them are islands.',
        'There is progress: the air the average person breathes is 17% cleaner than at its worst, in 2015.',
      ],
      note: PM25_EXPLANATION,
    },
    {
      kind: 'map',
      heading: AIR_POLLUTION_TITLE,
      title: 'Fine particles in the air (PM2.5), 2024',
      subtitle: AIR_MEASURE_NOTES.pm25,
      hasMeasureToggle: true,
      toggleRows: 1,
      hasYearSlider: true,
      legendLabels: [...AIR_CLASS_LABELS.pm25, 'No data'],
      hasTableDisclosure: true,
    },
  ],
  [ECO_CATEGORIES.WASTE_RECYCLING]: [
    { kind: 'intro', text: WASTE_INTRO },
    {
      kind: 'keyFigures',
      // The real sentences with zeros for the values: same length, so the same wrapping, and no
      // data that could go stale when the dataset is regenerated.
      lead: 'In 2022 the world generated 0.00 billion tonnes of municipal waste, 0.00 kg per person per day.',
      details: [
        'By 2050 it is projected to reach 0.00 billion tonnes.',
        'Among the 000 countries that report recycling, home to about 00% of the world’s population, about 00% of municipal waste is recycled.',
      ],
    },
    { kind: 'map', title: 'Share of municipal waste recycled', hasMeasureToggle: true },
  ],
  [ECO_CATEGORIES.WATER_FOOTPRINT]: [
    {
      kind: 'intro',
      text: 'Compare the water footprint of everyday products — from food and textiles to technology, manufactured goods and computing.',
      noteHeading: WATER_FOOTPRINT_HEADINGS.comparability,
      note: 'Entries are measured on different bases — see the “Water type” column. Blue-water values count only fresh surface and groundwater (for most foods, the water withdrawn), green + blue values also count rainwater, green + blue + grey values add the water needed to dilute pollution, and life-cycle values differ by whether they include the water embodied in electricity. Values of different water types are not directly comparable.',
    },
    {
      kind: 'productList',
      heading: WATER_FOOTPRINT_HEADINGS.products,
      status: 'Showing 60 of 60 products — All categories, sorted by water footprint (high to low)',
    },
  ],
  [ECO_CATEGORIES.CO2_EMISSIONS]: [
    {
      kind: 'intro',
      text: 'How much CO2 does each country emit? Explore annual emissions since 1750, in total and per person.',
    },
    {
      kind: 'keyFigures',
      lead: 'In 2024 the world emitted 38,599 million tonnes of CO2, 4.73 tonnes per person.',
      details: [],
    },
    {
      kind: 'explorer',
      heading: 'Explore emissions by country',
      chartTitle: 'World: total CO2 emissions (million tonnes per year)',
      hasMeasureToggle: true,
    },
  ],
  [ECO_CATEGORIES.GLOBAL_TEMPERATURE]: [
    {
      kind: 'intro',
      text: 'How far is each year’s temperature from the recent average? Explore annual surface temperature by country since 1940.',
    },
    {
      kind: 'keyFigures',
      lead: 'In 2025 the world’s average surface temperature was +0.59 °C relative to the 1991–2020 average.',
      details: [
        'The warmest year since 1940 was 2024, at +0.72 °C.',
        'In 2025 the world was +1.41 °C warmer than the 1861–1890 (pre-industrial) average.',
      ],
    },
    {
      kind: 'explorer',
      heading: 'Explore temperature by country',
      chartTitle: 'World: annual temperature anomaly (°C, relative to the 1991–2020 average)',
    },
  ],
  [ECO_CATEGORIES.OCEAN_HEALTH]: [
    {
      kind: 'intro',
      text: 'Daily sea surface temperature, plus the ocean’s annual warming, stored heat, sea level and pH.',
    },
    {
      kind: 'figureGrid',
      figures: [
        {
          label: 'Latest daily sea surface temperature',
          value: '20.88 °C',
          lines: [
            '+0.76 °C vs the 1991–2020 average, ocean between 60°S–60°N, on 22 Nov 2026',
            'Daily record since 1979: 21.11 °C on 24 Aug 2026',
          ],
          note: 'The anomaly compares the day with the average of the same calendar day.',
          source: 'Source: Copernicus Climate Pulse',
        },
        {
          label: 'Ocean warming',
          value: '+1.10 °C',
          lines: [
            'World sea surface temperature in 2025, vs the 1861–1890 average',
            'Warmest year: 2024 (+1.21 °C)',
          ],
          note: 'Annual average, against the pre-industrial reference period of this dataset.',
          source: 'Source: Met Office Hadley Centre, via Our World in Data',
        },
        {
          label: 'Ocean heat is building up faster',
          value: 'Over 2×',
          lines: [
            'Since 2005 the ocean has gained heat more than twice as fast as in 1957–2005.',
            '2025 holds the most heat on record.',
          ],
          note: 'Average heat gained per year down to 2,000\u00a0m. Values before 2005 are five-year averages.',
          source:
            'Source: NOAA National Centers for Environmental Information, via Our World in Data',
        },
        {
          label: 'Sea level rise',
          value: '+10 cm',
          lines: ['Global mean sea level, 1993 average to 2024 average', 'Trend: 3.11 mm/year'],
          note: 'First and last complete years of satellite data, annual signal removed. Trend note: no glacial isostatic adjustment correction.',
          source: 'Source: NOAA Laboratory for Satellite Altimetry',
        },
        {
          label: 'Sea level is rising faster',
          value: '2.7 → 3.7',
          lines: [
            'mm per year, 1993–2002 compared with 2015–2024',
            'Each year the sea rises about 0.08 mm faster than the year before.',
          ],
          note: 'Calculated by this site from the yearly averages of NOAA’s satellite data.',
          source: 'Source: NOAA Laboratory for Satellite Altimetry',
        },
        {
          label: 'Ocean acidity',
          value: '+17%',
          lines: [
            'More acidic at Hawaii, 1989–2024',
            'pH fell from 8.11 to 8.04 (yearly averages)',
          ],
          note: 'Change in hydrogen ion concentration, which the pH scale measures logarithmically.',
          source: 'Source: Hawaii Ocean Time-series, via Our World in Data',
        },
      ],
      notes: [
        'The two temperature anomalies are not directly comparable: the daily one covers one day of the ocean between 60°S–60°N against the 1991–2020 average, and the annual one a whole year of the world’s ocean against the earlier 1861–1890 average.',
      ],
    },
    {
      kind: 'chart',
      heading: 'Daily sea surface temperature since 1979',
      intro:
        'Every line is one year of the daily average sea surface temperature, laid over the same calendar days, so the current year can be read against all the earlier ones.',
      chartTitle: 'Daily sea surface temperature, 60°S–60°N (°C)',
    },
  ],
  [ECO_CATEGORIES.GLACIER_MELTING]: [
    {
      kind: 'intro',
      text: 'Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 36% smaller than in 1979–1988.',
    },
    {
      kind: 'figureGrid',
      columns: 3,
      figures: [
        {
          label: 'Ice thickness lost by reference glaciers since 1970',
          value: '31 m',
          lines: [
            '28 m of water equivalent (m w.e.), 1970–2025, average of the WGMS reference glaciers (59 in 2025)',
            'The biggest loss in one year was 2023 (−1.2 m w.e.)',
          ],
          note: 'Annual mass balance added from 1971; ice thickness is the water equivalent divided by 0.9, the density of ice relative to water.',
          source: 'Source: World Glacier Monitoring Service',
        },
        {
          label: 'Ice lost by the world’s glaciers, 2000–2023',
          value: '6,542 Gt',
          lines: [
            'Equal to 18 mm of sea level rise (362 Gt is 1 mm)',
            '231 Gt a year in 2000–2011 and 314 Gt a year in 2012–2023',
          ],
          note: 'Sum of the annual estimates; sea level rise is the mass divided by 362 Gt per millimetre.',
          source: 'Source: GlaMBIE, published by World Glacier Monitoring Service',
        },
        {
          label: 'Arctic summer sea ice compared with 1979–1988',
          value: '−36%',
          lines: ['September average extent: 7.21 million km² in 1979–1988 and 4.61 in 2017–2026'],
          note: 'Each period is the average of 10 Septembers, each the average of its daily extents.',
          source: 'Source: National Snow and Ice Data Center',
        },
      ],
    },
    {
      kind: 'chart',
      heading: 'Global glacier loss',
      intro:
        'How much ice the world’s glaciers lose each year, in gigatonnes (one gigatonne is a billion tonnes). It counts every glacier outside the two ice sheets, with the estimates of many research teams and methods combined into one.',
      hasMeasureToggle: true,
      chartTitle: 'World glaciers: mass change each year, 2000–2023 (Gt)',
    },
  ],
  [ECO_CATEGORIES.PLASTIC_POLLUTION]: [
    {
      kind: 'intro',
      text: 'Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or leaked into nature, and some of it reaches the ocean.',
    },
    {
      kind: 'figureGrid',
      columns: 3,
      figures: [
        {
          label: 'Plastic waste that gets recycled, 2019',
          value: '9%',
          lines: ['32.8\u00a0Mt of 353\u00a0Mt of plastic waste in 2019', 'It was 4% in 2000'],
          note: 'The OECD’s estimate. It is the share that is recycled, not the share that is collected for recycling.',
          source: 'Source: OECD',
        },
        {
          label: 'Plastic leaked to nature each year, 2019',
          value: '22\u00a0Mt',
          lines: [
            '19.4\u00a0Mt larger pieces and 2.7\u00a0Mt microplastics',
            '6.1\u00a0Mt of it reaches rivers, lakes and the ocean',
          ],
          note: 'Modelled by the OECD: mismanaged and littered waste plus microplastic sources. It does not count plastic burned in the open.',
          source: 'Source: OECD',
        },
        {
          label: 'Plastic already in the ocean, 2019',
          value: '30\u00a0Mt',
          lines: [
            '109\u00a0Mt more in rivers and lakes',
            '1.7\u00a0Mt more reached the ocean in 2019',
          ],
          note: 'The stock the OECD model has accumulated by 2019. Other estimates differ.',
          source: 'Source: OECD',
        },
      ],
    },
    {
      kind: 'chart',
      heading: 'Plastics use',
      intro:
        'How much plastic the world uses each year, in millions of tonnes (Mt), and what it is used for. The OECD publishes the breakdown by application for the world only.',
      chartTitle: 'World plastics use, 1990–2019 (Mt)',
    },
  ],
  [ECO_CATEGORIES.ENERGY_SOURCES]: [
    {
      kind: 'intro',
      text: 'Where does a country’s electricity come from? Explore how much is generated from coal, gas, oil, nuclear, hydro, wind, solar and bioenergy since 2000.',
    },
    {
      kind: 'keyFigures',
      lead: 'In 2025, renewables generated 33.8% of the world’s electricity.',
      details: ['The largest single source was coal, at 33.0%.'],
    },
    {
      kind: 'explorer',
      heading: 'Explore the electricity mix by country',
      chartTitle: 'World: share of electricity by source (%)',
      hasMeasureToggle: true,
      hasDonut: true,
    },
  ],
  [ECO_CATEGORIES.DEFORESTATION]: [
    { kind: 'intro', text: 'How much forest is the world losing, where, and why?' },
    {
      kind: 'keyFigures',
      lead: 'Since 1990 the world has lost a net share of its forest, an area about the size of a large country. Forests now cover about a third of the world’s land.',
      details: [],
    },
    {
      kind: 'explorer',
      heading: 'Forest area',
      chartTitle: 'World: forest area (million hectares)',
      subtitle:
        'Forest area, plantations included. FAO reports at intervals of 5 to 10 years; the years in between are interpolated. The vertical axis does not start at zero.',
      hasMeasureToggle: true,
    },
    {
      kind: 'map',
      heading: 'Forest change since 1990',
      title: 'Change in forest area since 1990 (%)',
      legendLabels: [
        '< −50%',
        '−50 to −25%',
        '−25 to −5%',
        '−5 to +5%',
        '+5 to +25%',
        '+25 to +50%',
        '≥ +50%',
        'No data',
      ],
      hasTableDisclosure: true,
    },
    {
      kind: 'explorer',
      heading: 'Tree cover loss by cause',
      chartTitle: 'World: tree cover loss by cause (million hectares per year)',
      subtitle:
        'Tree cover loss detected by satellite each year, by dominant cause, in million hectares. It is not the same as deforestation: loss from fires and logging is often followed by regrowth.',
      follows: true,
    },
  ],
  [ECO_CATEGORIES.WILDFIRES]: [
    { kind: 'intro', text: WILDFIRES_INTRO },
    {
      kind: 'keyFigures',
      // A little longer than the real sentence, whose bold figure is wider: both wrap alike.
      lead: 'In 2025, 265.0 million hectares burned worldwide. In 2024, it was 351.0 million.',
      details: ['The highest year since 2012 was 2015, with 444 million hectares.'],
    },
    {
      kind: 'map',
      heading: BURNED_AREA_TITLE,
      title: burnedAreaMapTitle('share', 2025),
      subtitle: BURNED_MEASURE_NOTES.share,
      hasMeasureToggle: true,
      toggleRows: 1,
      hasYearSlider: true,
      legendLabels: [...BURNED_CLASS_LABELS.share, 'No data'],
      hasTableDisclosure: true,
    },
  ],
  [ECO_CATEGORIES.REFORESTATION]: [
    {
      kind: 'intro',
      text: 'Forests expand where trees are planted or regrow, and shrink where they are cleared. Official reports and satellites measure it differently, and this page shows both.',
    },
    {
      kind: 'figureGrid',
      figures: [
        {
          label: 'Forest expansion vs deforestation, 2015-2025',
          value: '6.78 vs 10.9 Mha',
          lines: ['A year; a net loss of 4.12 Mha a year'],
          note: 'Global figures of the FAO assessment, cited as published; averages per year.',
          // Sizing text only: the skeleton draws it as bars. The license name is declared only in
          // the API origin files, so the literal is never written here.
          source: 'Source: FAO, Global Forest Resources Assessment 2025 (CC-BY-4.0)',
          disclosure: 'Citation and terms',
        },
        {
          label: 'Planted forest since 1990',
          value: '+64%',
          lines: ['From 191.7 to 314.4 million hectares, 1990 to 2025'],
          note: 'Change of the World planted forest area between the first and the last year.',
          source: 'Source: FAOSTAT, Land Use',
        },
        {
          label: 'Restoration documented vs pledged',
          value: '25%',
          lines: ['252 of about 1,000 Mha pledged is documented', 'In 149 countries'],
          note: 'Areas from the UNEP, FAO and CBD report; the share is computed here.',
          source: 'Source: UNEP, FAO and the CBD Secretariat, 2026',
        },
        {
          label: 'Forests’ net carbon sink, 2001–2019',
          value: '7.6 GtCO2e a year',
          lines: ['Gross removals 15.6 and gross emissions 8.1 GtCO2e a year'],
          note: 'Average of the period; the gross removals are uncertain (plus or minus 49%).',
          source: 'Source: Harris et al. 2021, Nature Climate Change',
        },
      ],
    },
    {
      kind: 'explorer',
      heading: 'Planted vs natural',
      intro:
        'How much forest regenerates naturally and how much is planted, in the World and in every country, from 1990 to 2025. The share is of the two categories shown, which add up to 100%.',
      chartTitle: 'World: forest area (million hectares)',
      hasMeasureToggle: true,
    },
  ],
  [ECO_CATEGORIES.ENDANGERED_SPECIES]: [
    {
      kind: 'intro',
      text: 'How many species are threatened or extinct, by group and country, and how wildlife populations have changed since 1970.',
    },
    {
      kind: 'figureGrid',
      heading: 'Key figures',
      figures: [
        {
          label: 'Species assessed',
          value: '175,794',
          lines: ['28.2% of them are threatened'],
        },
        {
          label: 'Threatened species',
          value: '49,505',
          lines: ['Critically endangered, endangered or vulnerable'],
        },
        { label: 'Extinct species', value: '951', lines: ['Classed as extinct'] },
        {
          label: 'Extinct in the wild',
          value: '83',
          lines: ['Alive only in captivity or well outside their past range'],
        },
      ],
      notes: [
        'Counts cover only the species the IUCN has assessed, a small share of all described species. Checklist published on Jul 28, 2026.',
        'Data: GBIF (CC BY deed), updated Jul 30, 2026. International Union for Conservation of Nature (IUCN): The IUCN Red List of Threatened Species (CC BY deed). IUCN (2026). The IUCN Red List of Threatened Species. Checklist dataset https://doi.org/10.15468/0qnb58, accessed via GBIF.org. The counts and percentages shown are computed by eco-metrics earth from the IUCN Red List checklist. The IUCN does not endorse this site. All data sources',
      ],
    },
    {
      kind: 'chart',
      heading: 'IUCN Red List categories',
      chartTitle: 'Species assessed by Red List category (175,794 species)',
      variant: 'donut',
      follows: true,
    },
    {
      kind: 'chart',
      heading: 'Species groups',
      chartTitle: 'Estimated share of threatened species, by group',
      follows: true,
    },
    {
      kind: 'chart',
      heading: 'Living Planet Index',
      intro:
        'The Living Planet Index is the average change in the relative abundance of monitored vertebrate populations since 1970, set to 1. It is not a count of species or individuals.',
      chartTitle: 'Living Planet Index, 1970 to 2022 (1970 = 1)',
      follows: true,
    },
    {
      kind: 'map',
      heading: 'Threatened species by country',
      title: 'Threatened species by country in 2022: total',
      hasMeasureToggle: true,
      legendLabels: ['< 50', '50–100', '100–250', '250–600', '≥ 600', 'No data'],
      hasTableDisclosure: true,
    },
  ],
};
