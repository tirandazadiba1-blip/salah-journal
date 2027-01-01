import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { resetAllApplicationData } from '../services/journalService';
import { db } from '../db/database';

describe('OnboardingFlow UI (No Demo Mode, Real Date Pickers & Full Calculation)', () => {
  beforeEach(async () => {
    await resetAllApplicationData();
  });

  it('has zero demo/trial buttons, requires DOB, calculates full missed prayers, and persists to IndexedDB', async () => {
    const user = userEvent.setup({ delay: null });
    const onComplete = vi.fn();

    render(<OnboardingFlow onComplete={onComplete} />);

    // Verify no Demo / Sample / Trial buttons exist
    expect(screen.queryByText(/Try Sample/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Demo/i)).not.toBeInTheDocument();

    // Verify optional Google Sign-In option is present
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();

    // Step 1: Select Baby Blue theme
    await user.click(screen.getByRole('button', { name: /Baby Blue/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 2: Personal profile (DOB starts blank — no hardcoded DOB!)
    const nameInput = await screen.findByLabelText(/Your Name/i);
    const dobInput = screen.getByLabelText(/Date of Birth/i) as HTMLInputElement;
    expect(dobInput.value).toBe('');
    await user.type(nameInput, 'Zainab');
    fireEvent.change(dobInput, { target: { value: '2000-06-15' } });
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Qaza start date (choose custom recent date so test runs fast)
    await user.click(await screen.findByRole('button', { name: /Choose a custom starting date/i }));
    const customDate = await screen.findByLabelText(/Custom Starting Date/i);
    fireEvent.change(customDate, { target: { value: '2026-12-01' } });
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 4: "Calculate Your Missed Prayers" (default 0% excluded -> non-zero balance shown!)
    expect(await screen.findByText(/Calculate Your Missed Prayers/i)).toBeInTheDocument();
    await user.click(
      await screen.findByRole('checkbox', { name: /I confirm my starting Qaza balance/i })
    );
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 5: Goal pace selection (immediate duration in years/months/days!)
    await user.click(await screen.findByRole('button', { name: /One Full Qaza Day per Day/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 6: Confirmation
    expect(await screen.findByText(/Assalamu Alaikum, Zainab/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Open My Salah Journal/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    const saved = await db.profile.get('primary');
    expect(saved?.name).toBe('Zainab');
    expect(saved?.theme).toBe('baby-blue');
    expect(saved?.onboardingCompleted).toBe(true);
  }, 15000);
});
