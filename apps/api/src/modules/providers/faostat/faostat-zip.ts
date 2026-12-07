import { Unzip, UnzipInflate, UnzipPassThrough } from 'fflate';

import { ProviderDataError } from '../../../common/errors/provider-error';

import {
  FAOSTAT_AREA_CODES_FILE,
  FAOSTAT_DATA_FILE,
  FAOSTAT_MAX_INFLATED_BYTES,
} from './faostat.constants';
import { FaostatCsvReader, type FaostatRows, assertAreaCodes } from './faostat.parser';

/** Size of the pieces the zip is fed in: the inflated output is then produced piece by piece. */
const FEED_CHUNK_BYTES = 64 * 1024;

/** Limits that default to the constants; a test lowers them to fit a small fixture. */
export interface FaostatZipLimits {
  maxInflatedBytes?: number;
  minCountries?: number;
}

/**
 * Reads the two files the provider needs out of the zip with the streaming reader of `fflate`:
 * the normalized CSV (decoded as latin-1 chunk by chunk, and parsed by `FaostatCsvReader` without
 * ever holding the whole text) and the area codes (UTF-8, 6 KB). The other three files of the zip
 * are skipped without being inflated. The CSV may not inflate past the limit. A zip without
 * either file, or with a file that cannot be read, is a `ProviderDataError`.
 */
export function readFaostatZip(
  zip: Uint8Array,
  { maxInflatedBytes = FAOSTAT_MAX_INFLATED_BYTES, minCountries }: FaostatZipLimits = {},
): FaostatRows {
  const reader = new FaostatCsvReader(minCountries);
  const dataDecoder = new TextDecoder('latin1');
  const codesDecoder = new TextDecoder('utf-8');
  let areaCodes = '';
  let sawData = false;
  let sawCodes = false;
  let failure: Error | undefined;
  let inflated = 0;

  const fail = (error: unknown): void => {
    failure ??=
      error instanceof ProviderDataError
        ? error
        : new ProviderDataError('FAOSTAT zip could not be read', { cause: error });
  };

  const unzip = new Unzip((file) => {
    if (file.name === FAOSTAT_DATA_FILE) {
      sawData = true;
      file.ondata = (error, chunk, final): void => {
        if (failure !== undefined) {
          return;
        }
        try {
          if (error !== null) {
            throw error;
          }
          inflated += chunk.byteLength;
          if (inflated > maxInflatedBytes) {
            file.terminate();
            throw new ProviderDataError(
              `FAOSTAT CSV inflates past the limit of ${maxInflatedBytes} bytes`,
            );
          }
          reader.push(dataDecoder.decode(chunk, { stream: !final }));
        } catch (caught) {
          fail(caught);
        }
      };
      file.start();
    } else if (file.name === FAOSTAT_AREA_CODES_FILE) {
      sawCodes = true;
      file.ondata = (error, chunk, final): void => {
        if (failure !== undefined) {
          return;
        }
        if (error !== null) {
          fail(error);
          return;
        }
        areaCodes += codesDecoder.decode(chunk, { stream: !final });
      };
      file.start();
    } else {
      file.ondata = (): void => undefined;
    }
  });
  unzip.register(UnzipInflate);
  unzip.register(UnzipPassThrough);

  try {
    for (
      let offset = 0;
      offset < zip.byteLength && failure === undefined;
      offset += FEED_CHUNK_BYTES
    ) {
      const end = Math.min(offset + FEED_CHUNK_BYTES, zip.byteLength);
      unzip.push(zip.subarray(offset, end), end === zip.byteLength);
    }
  } catch (error) {
    fail(error);
  }

  if (failure !== undefined) {
    throw failure;
  }
  if (!sawData || !sawCodes) {
    throw new ProviderDataError(
      `FAOSTAT zip lacks ${!sawData ? FAOSTAT_DATA_FILE : FAOSTAT_AREA_CODES_FILE}`,
    );
  }

  assertAreaCodes(areaCodes);
  return reader.finish();
}
