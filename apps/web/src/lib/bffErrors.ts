/** The BFF answered, but with a body this version of the web does not accept. */
export class BffShapeError extends Error {
  override name = 'BffShapeError';
}

/** The BFF answered `502` with its own provider-error body: the data provider is down. */
export class BffProviderError extends Error {
  override name = 'BffProviderError';
}

/** The BFF answered with an error status that is not its provider `502`. */
export class BffStatusError extends Error {
  override name = 'BffStatusError';

  constructor(readonly status: number) {
    super(`BFF responded with HTTP ${status}`);
  }
}
