import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { resetAllApplicationData } from '../services/journalService';
import { db } from '../db/database';

describe('OnboardingFlow UI', () => {
  beforeEach(async () => {
    await resetAllApplicationData();
  });

  it('walks through all 6 steps and persists user journal to IndexedDB', async () => {
    const user = userEvent.setup({ delay: null });
    const onComplete = vi.fn();

    render(<OnboardingFlow onComplete={onComplete} />);

    // Step 1: Select Baby Blue theme
    await user.click(screen.getByRole('button', { name: /Baby Blue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Personal profile
    const nameInput = await screen.findByLabelText(/Your Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Zainab');
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Qaza start date (choose custom recent date so test runs fast)
    await user.click(await screen.findByRole('button', { name: /Choose a custom starting date/i }));
    const customDate = await screen.findByLabelText(/Custom Starting Date/i);
    await user.clear(customDate);
    await user.type(customDate, '2026-12-01');
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 4: Confirm historical estimation
    await user.click(
      await screen.findByRole('checkbox', { name: /I have reviewed this personal estimate/i })
    );
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 5: Goal selection (choose Gentle Pace)
    await user.click(await screen.findByRole('button', { name: /Gentle Pace/i }));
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
