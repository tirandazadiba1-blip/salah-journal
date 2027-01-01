import React, { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker } from '../components/ui/DatePickerInput';
import { formatDayMonthYear, parseFlexibleDateInput } from '../utils/dates';

const ControlledWrapper: React.FC<{
  initial?: string;
  min?: string;
  max?: string;
  clearable?: boolean;
}> = ({ initial = '', min, max, clearable }) => {
  const [val, setVal] = useState(initial);
  return (
    <div>
      <DatePicker
        id="test-dp"
        label="Date of Birth"
        value={val}
        min={min}
        max={max}
        clearable={clearable}
        onChange={setVal}
      />
      <output data-testid="stored-value">{val}</output>
    </div>
  );
};

describe('Custom Reusable Theme-Aware DatePicker', () => {
  it('parses flexible human-readable & ISO dates and rejects invalid calendar dates', () => {
    expect(formatDayMonthYear('1997-07-31')).toBe('31 July 1997');
    expect(parseFlexibleDateInput('31 July 1997')).toBe('1997-07-31');
    expect(parseFlexibleDateInput('31 Jul 1997')).toBe('1997-07-31');
    expect(parseFlexibleDateInput('July 31, 1997')).toBe('1997-07-31');
    expect(parseFlexibleDateInput('1997-07-31')).toBe('1997-07-31');
    expect(parseFlexibleDateInput('31/07/1997')).toBe('1997-07-31');

    // Invalid calendar dates must return null!
    expect(parseFlexibleDateInput('31 February 1997')).toBeNull();
    expect(parseFlexibleDateInput('2026-02-29')).toBeNull(); // 2026 is not a leap year
    expect(parseFlexibleDateInput('2024-02-29')).toBe('2024-02-29'); // 2024 IS a leap year
    expect(parseFlexibleDateInput('not a date')).toBeNull();
  });

  it('never renders a native browser type="date" input and displays readable dates like 31 July 1997', () => {
    const { container } = render(<ControlledWrapper initial="1997-07-31" />);
    expect(container.querySelector('input[type="date"]')).toBeNull();
    const input = screen.getByLabelText('Date of Birth') as HTMLInputElement;
    expect(input.type).toBe('text');
    expect(input.value).toBe('31 July 1997');
  });

  it('allows direct month & year selection decades in the past via dropdowns and year grid', async () => {
    const user = userEvent.setup({ delay: null });
    render(<ControlledWrapper initial="" min="1920-01-01" max="2027-01-01" />);

    await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = screen.getByRole('dialog', { name: /Date of Birth calendar/i });
    expect(dialog).toBeInTheDocument();

    // Select Year 1997 directly via Year dropdown
    await user.selectOptions(screen.getByLabelText('Select year'), '1997');
    // Select Month July via Month dropdown
    await user.selectOptions(screen.getByLabelText('Select month'), '7');
    // Click day 31
    await user.click(screen.getByRole('gridcell', { name: /31 July 1997/i }));

    expect(screen.getByTestId('stored-value').textContent).toBe('1997-07-31');
    expect((screen.getByLabelText('Date of Birth') as HTMLInputElement).value).toBe('31 July 1997');

    // Reopen and verify Quick Year Grid works cleanly
    await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    await user.click(screen.getByRole('button', { name: /Browse years grid/i }));
    await user.click(screen.getByRole('button', { name: '1995' }));
    expect((screen.getByLabelText('Select year') as HTMLSelectElement).value).toBe('1995');
  });

  it('supports manual typing, blocks out-of-range dates, and shows accessible validation errors', async () => {
    const user = userEvent.setup({ delay: null });
    render(<ControlledWrapper initial="2026-05-10" min="2026-05-01" max="2026-05-20" />);

    const input = screen.getByLabelText('Date of Birth') as HTMLInputElement;

    // Valid manual entry in human-readable format
    await user.clear(input);
    await user.type(input, '15 May 2026');
    fireEvent.blur(input);
    expect(screen.getByTestId('stored-value').textContent).toBe('2026-05-15');

    // Out-of-range manual entry MUST be rejected & alert shown
    await user.clear(input);
    await user.type(input, '25 May 2026');
    fireEvent.blur(input);
    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 May 2026 and 20 May 2026/i);
    // Stored value remains untouched at last valid date
    expect(screen.getByTestId('stored-value').textContent).toBe('2026-05-15');

    // Calendar grid cells outside min..max must be disabled
    if (!screen.queryByRole('dialog')) {
      await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    }
    const outOfRangeBtn = screen.getByRole('gridcell', { name: /25 May 2026/i });
    expect(outOfRangeBtn).toBeDisabled();
    expect(outOfRangeBtn).toHaveAttribute('aria-disabled', 'true');
  });

  it('supports keyboard navigation (ArrowRight, Enter, Escape) inside the calendar grid', async () => {
    const user = userEvent.setup({ delay: null });
    render(<ControlledWrapper initial="2026-05-10" min="2026-05-01" max="2026-05-31" />);

    await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    const cell10 = screen.getByRole('gridcell', { name: /10 May 2026/i });
    expect(cell10).toHaveAttribute('aria-selected', 'true');

    cell10.focus();
    fireEvent.keyDown(cell10, { key: 'ArrowRight' });
    fireEvent.keyDown(cell10, { key: 'Enter' });

    expect(screen.getByTestId('stored-value').textContent).toBe('2026-05-11');

    // Open again and press Escape to close
    await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
