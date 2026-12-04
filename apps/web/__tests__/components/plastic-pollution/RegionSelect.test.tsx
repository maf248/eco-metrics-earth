import { fireEvent, render, screen } from '@testing-library/react';

import { RegionSelect } from '@/components/plastic-pollution/RegionSelect';

const OPTIONS = [
  { id: 'world', name: 'World' },
  { id: 'IND', name: 'India' },
];

describe('RegionSelect', () => {
  it('should show a visible label and add the screen reader words to the name', () => {
    render(
      <RegionSelect
        label="Region"
        hiddenLabel="for plastic waste"
        options={OPTIONS}
        value="world"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByLabelText('Region for plastic waste')).toHaveValue('world');
    expect(screen.getByText('Region', { selector: 'label' })).toBeVisible();
  });

  it('should name the select by its label alone without the extra words', () => {
    render(<RegionSelect label="Region" options={OPTIONS} value="world" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Region')).toBeInTheDocument();
  });

  it('should have a 44 px target and list every option', () => {
    render(<RegionSelect label="Region" options={OPTIONS} value="world" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Region')).toHaveClass('min-h-11');
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('should report the chosen id and announce the selected region politely', () => {
    const onChange = jest.fn();
    render(<RegionSelect label="Region" options={OPTIONS} value="IND" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Region'), { target: { value: 'world' } });

    expect(onChange).toHaveBeenCalledWith('world');
    expect(screen.getByText('Showing India')).toHaveAttribute('role', 'status');
  });

  it('should announce nothing for a value that is not an option', () => {
    render(<RegionSelect label="Region" options={OPTIONS} value="XXX" onChange={jest.fn()} />);

    expect(screen.getByRole('status')).toHaveTextContent('');
  });
});
