/**
 * Base class for every failure caused by an external data provider: the
 * provider was unreachable, answered with an error, or sent something
 * unusable. The global exception filter maps any `ProviderError` to
 * `502 Bad Gateway`, so a new provider only has to extend this class.
 */
export class ProviderError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ProviderError';
  }
}

/**
 * The provider answered, but the content is semantically unusable
 * (e.g. the World entity is missing, there are no rows).
 */
export class ProviderDataError extends ProviderError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ProviderDataError';
  }
}

/** A provider load took longer than the total time a load may take. */
export class ProviderLoadTimeoutError extends ProviderError {
  constructor(readonly limitMs: number) {
    super(`Provider load timed out after ${limitMs} ms`);
    this.name = 'ProviderLoadTimeoutError';
  }
}

/** A provider failed and no stored snapshot of the key could be served in its place. */
export class ProviderUnavailableError extends ProviderError {
  constructor(
    readonly snapshotKey: string,
    cause: unknown,
  ) {
    const reason = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
    super(`No data to serve for "${snapshotKey}": ${reason}`, { cause });
    this.name = 'ProviderUnavailableError';
  }
}
