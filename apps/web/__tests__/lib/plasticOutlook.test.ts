import {
  buildOutlookSentence,
  buildStartingLeakageNote,
  deriveUseGrowth,
  formatStartingGap,
  outlookTableYears,
} from '@/lib/plasticOutlook';

import { OUTLOOK } from '../fixtures/plasticPollution';

describe('outlook texts', () => {
  it('should list the 2060 values of the default metric: 44.2, 20.1 and 6.4 Mt', () => {
    expect(buildOutlookSentence(OUTLOOK, 'leakage')).toBe(
      'Plastic leaked to nature in 2060: Baseline 44.2\u00a0Mt, Regional Action 20.1\u00a0Mt and Global Ambition 6.4\u00a0Mt.',
    );
  });

  it('should follow the metric: waste 1,014.1, 836.7 and 679.5 Mt', () => {
    const sentence = buildOutlookSentence(OUTLOOK, 'waste');

    expect(sentence).toContain('1,014.1\u00a0Mt');
    expect(sentence).toContain('836.7\u00a0Mt');
    expect(sentence).toContain('679.5\u00a0Mt');
  });

  it('should state the Baseline growth of use: 460 to 1,231 Mt, 2.7 times', () => {
    expect(deriveUseGrowth(OUTLOOK)).toMatchObject({ from: '460', to: '1,231', factor: '2.7' });
  });

  it('should give 2019 and every fifth year to 2060 for the table', () => {
    expect(outlookTableYears(OUTLOOK)).toEqual([
      2019, 2020, 2025, 2030, 2035, 2040, 2045, 2050, 2055, 2060,
    ]);
  });

  it('should quote both policy starts, 22.08 Mt, against the Baseline 22.06 Mt', () => {
    expect(OUTLOOK.scenarios[1].leakage[0]).toBeCloseTo(22.081, 3);
    expect(OUTLOOK.scenarios[2].leakage[0]).toBeCloseTo(22.081, 3);
    expect(buildStartingLeakageNote(OUTLOOK)).toBe(
      'Both policy scenarios start from 22.08\u00a0Mt in 2019, which differs from the Baseline (22.06\u00a0Mt) by 0.09%, a model artifact.',
    );
  });

  it('should list both starts when the policy scenarios start apart', () => {
    const apart = {
      ...OUTLOOK,
      scenarios: OUTLOOK.scenarios.map((scenario, index) =>
        index === 2 ? { ...scenario, leakage: [22.2, ...scenario.leakage.slice(1)] } : scenario,
      ),
    };

    expect(buildStartingLeakageNote(apart)).toContain(
      'The policy scenarios start from 22.08\u00a0Mt and 22.20\u00a0Mt in 2019',
    );
  });

  it('should leave the note out without a policy scenario', () => {
    expect(buildStartingLeakageNote({ ...OUTLOOK, scenarios: OUTLOOK.scenarios.slice(0, 1) })).toBe(
      undefined,
    );
  });

  it('should compute the gap of the starts from the payload', () => {
    expect(formatStartingGap({ baseline: 22, policy: 22.022 })).toBe('0.1%');
    expect(formatStartingGap({ baseline: 22, policy: 22.0001 })).toBe('less than 0.01%');
    expect(formatStartingGap({ baseline: 20, policy: 22 })).toBe('10%');
    expect(formatStartingGap({ baseline: 22, policy: 22 })).toBe('0%');
    expect(formatStartingGap({ baseline: 0, policy: 1 })).toBeUndefined();
  });
});
