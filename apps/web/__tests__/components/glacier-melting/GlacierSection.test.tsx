import { render, screen } from '@testing-library/react';

import { GlacierSection } from '@/components/glacier-melting/GlacierSection';
import { GlambieCredit } from '@/components/glacier-melting/GlambieCredit';
import type { SectionState } from '@/components/ProviderBackedContent';

import { GLOBAL_MASS_CHANGE_META } from '../../fixtures/glacierMelting';

interface Payload {
  meta: typeof GLOBAL_MASS_CHANGE_META;
}

const payload: Payload = { meta: GLOBAL_MASS_CHANGE_META };
const Body = () => <p>Section body</p>;
const renderSection = (state: SectionState<Payload>, follows?: boolean) =>
  render(
    <GlacierSection
      headingId="x-heading"
      title="Section title"
      state={state}
      Body={Body}
      follows={follows}
    />,
  );

describe('GlacierSection', () => {
  it('should render a labelled region with its own h2 and the body for fresh data', () => {
    renderSection({ kind: 'fresh', payload });

    expect(screen.getByRole('region', { name: 'Section title' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Section title' })).toBeInTheDocument();
    expect(screen.getByText('Section body')).toBeInTheDocument();
  });

  it('should show the stale notice under the heading and keep the body', () => {
    renderSection({
      kind: 'stale-notice',
      payload,
      providerName: 'Some Provider',
      fetchedAt: '2026-11-01T00:00:00.000Z',
    });

    expect(screen.getByTestId('stale-data-notice')).toHaveTextContent(
      'Some Provider is currently unreachable',
    );
    expect(screen.getByText('Section body')).toBeInTheDocument();
  });

  it('should show the unavailable state in place of the body, under the same heading', () => {
    renderSection({ kind: 'unavailable', providerName: 'Some Provider' });

    expect(screen.getByRole('heading', { level: 2, name: 'Section title' })).toBeInTheDocument();
    expect(screen.queryByText('Section body')).not.toBeInTheDocument();
  });

  it('should render nothing for a failed section', () => {
    const { container } = renderSection({ kind: 'failed' });

    expect(container).toBeEmptyDOMElement();
  });

  it('should set a later card apart by a margin and the first one not', () => {
    const { container, rerender } = renderSection({ kind: 'fresh', payload });
    expect(container.firstElementChild).toHaveClass('mt-8');

    rerender(
      <GlacierSection
        headingId="x-heading"
        title="Section title"
        state={{ kind: 'fresh', payload }}
        Body={Body}
        follows={false}
      />,
    );
    expect(container.firstElementChild).not.toHaveClass('mt-8');
  });
});

describe('GlambieCredit', () => {
  it('should print the citation and link the WGMS data policy in a new tab', () => {
    render(<GlambieCredit citation="The GlaMBIE Team (2024)." testId="credit" />);

    expect(screen.getByTestId('credit')).toHaveTextContent(
      'Citation: The GlaMBIE Team (2024).Terms of use: WGMS data policy.',
    );
    const link = screen.getByRole('link', { name: 'WGMS data policy' });
    expect(link).toHaveAttribute('href', 'https://wgms.ch/data_policy/');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
