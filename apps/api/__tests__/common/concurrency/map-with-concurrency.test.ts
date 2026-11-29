import { mapWithConcurrency } from '../../../src/common/concurrency/map-with-concurrency';

function pause(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}

describe('mapWithConcurrency', () => {
  it('should never run more than the limit in flight', async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    await mapWithConcurrency(
      Array.from({ length: 10 }, (_, index) => index),
      3,
      async () => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await pause();
        inFlight -= 1;
      },
    );

    expect(maxInFlight).toBe(3);
  });

  it('should keep the order of the items whatever order the tasks finish in', async () => {
    const delays = [30, 1, 15, 2];

    const results = await mapWithConcurrency(delays, 4, async (delay, index) => {
      await new Promise((resolve) => {
        setTimeout(resolve, delay);
      });
      return `${index}:${delay}`;
    });

    expect(results).toEqual(['0:30', '1:1', '2:15', '3:2']);
  });

  it('should start the tasks in the order of the items', async () => {
    const started: number[] = [];

    await mapWithConcurrency([0, 1, 2, 3, 4], 2, async (item) => {
      started.push(item);
      await pause();
    });

    expect(started).toEqual([0, 1, 2, 3, 4]);
  });

  it('should reject with the first failure and start nothing after it', async () => {
    const started: number[] = [];
    const failure = new Error('boom');

    const attempt = mapWithConcurrency([0, 1, 2, 3, 4, 5], 2, async (item) => {
      started.push(item);
      await pause();
      if (item === 1) {
        throw failure;
      }
    });

    await expect(attempt).rejects.toBe(failure);
    expect(started.length).toBeLessThan(6);
  });

  it('should resolve an empty list without running a task', async () => {
    const task = jest.fn();

    await expect(mapWithConcurrency([], 3, task)).resolves.toEqual([]);
    expect(task).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, Number.NaN])('should reject the limit %s', async (limit) => {
    await expect(mapWithConcurrency([1], limit, async () => 1)).rejects.toBeInstanceOf(RangeError);
  });
});
