import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { resetAllApplicationData, updateProfileFields } from '../services/journalService';
import { computeQazaSummary } from '../services/monthSlots';
import { db } from '../db/database';

describe('Personalized Conditional Onboarding Flow (All Combinations)', () => {
  beforeEach(async () => {
    await resetAllApplicationData();
  });

  it('Female user with Qaza enabled: shows friendly Google notice, skips DOB on profile, shows exemptions on Qaza estimate, and persists cleanly', async () => {
    const user = userEvent.setup({ delay: null });
    const onComplete = vi.fn();

    render(<OnboardingFlow onComplete={onComplete} />);

    // Zero demo/trial buttons and zero technical OAuth Client ID inputs
    expect(screen.queryByText(/Try Sample/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Client ID/i)).not.toBeInTheDocument();

    // Friendly non-technical message if Google Sign-In is not configured
    await user.click(screen.getByRole('button', { name: /Continue with Google/i }));
    expect(
      await screen.findByText(/Google Sign-In is not available right now/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Google Cloud Console/i)).not.toBeInTheDocument();

    // Step 1: Select Baby Blue theme & Continue without an account
    await user.click(screen.getByRole('button', { name: /Baby Blue/i }));
    await user.click(screen.getByRole('button', { name: /Continue without an account/i }));

    // Step 2: About You (Name + Female — NO Date of Birth asked here!)
    const nameInput = await screen.findByLabelText(/Your Name/i);
    expect(screen.queryByLabelText(/Date of Birth/i)).not.toBeInTheDocument();
    await user.type(nameInput, 'Zainab');
    await user.click(screen.getByRole('button', { name: /^Female/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 3: Tracking features (keep all 4 enabled including Qaza)
    expect(await screen.findByText(/What Would You Like to Track\?/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Qaza Step A: Date of Birth & Start Date
    const dobInput = (await screen.findByLabelText(/Date of Birth/i)) as HTMLInputElement;
    expect(dobInput.value).toBe('');
    fireEvent.change(dobInput, { target: { value: '2000-06-15' } });
    await user.click(screen.getByRole('button', { name: /Choose a custom starting date/i }));
    const customDate = await screen.findByLabelText(/Custom Starting Date/i);
    fireEvent.change(customDate, { target: { value: '2026-12-01' } });
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Qaza Step B: Calculate Missed Prayers — Female user sees Menstruation & Postpartum Nifas toggles!
    expect(await screen.findByText(/Calculate Your Missed Prayers/i)).toBeInTheDocument();
    expect(screen.getByText(/Adjust your missed prayer estimate/i)).toBeInTheDocument();
    await user.click(
      await screen.findByRole('checkbox', { name: /I confirm my starting Qaza balance/i })
    );
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Qaza Step C: Goal Pace
    await user.click(await screen.findByRole('button', { name: /One Full Qaza Day per Day/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Final Confirm
    expect(await screen.findByText(/Assalamu Alaikum, Zainab/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Open My Salah Journal/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    const saved = await db.profile.get('primary');
    expect(saved?.name).toBe('Zainab');
    expect(saved?.gender).toBe('female');
    expect(saved?.exemptionTrackingEnabled).toBe(true);
    expect(saved?.enabledModules.qaza).toBe(true);
    expect(saved?.theme).toBe('baby-blue');

    // Disabling Qaza later preserves existing historical Qaza data!
    const beforeOutstanding = computeQazaSummary(await db.prayerMonths.toArray()).totalOutstanding;
    expect(beforeOutstanding).toBeGreaterThan(0);
    await updateProfileFields({
      enabledModules: { dailySalah: true, qaza: false, adhkar: true, quran: true },
    });
    const afterDisableOutstanding = computeQazaSummary(
      await db.prayerMonths.toArray()
    ).totalOutstanding;
    expect(afterDisableOutstanding).toBe(beforeOutstanding);
  }, 15000);

  it('Male user with Qaza disabled: skips DOB & all Qaza steps completely and creates ZERO Qaza backlog', async () => {
    const user = userEvent.setup({ delay: null });
    const onComplete = vi.fn();

    render(<OnboardingFlow onComplete={onComplete} />);

    // Step 1: Continue without an account
    await user.click(screen.getByRole('button', { name: /Continue without an account/i }));

    // Step 2: Name + Male (hides exemption toggle!)
    await user.type(await screen.findByLabelText(/Your Name/i), 'Yusuf');
    await user.click(screen.getByRole('button', { name: /^Male/i }));
    expect(screen.queryByRole('switch', { name: /Enable prayer exemption tracking/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 3: Turn OFF Qaza Prayers and Adhkar (track Daily Salah + Quran only)
    await user.click(await screen.findByRole('checkbox', { name: /Qaza Prayers/i }));
    await user.click(screen.getByRole('checkbox', { name: /Adhkar & Dhikr/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Skips ALL Qaza steps & DOB and lands directly on Confirmation!
    expect(await screen.findByText(/Assalamu Alaikum, Yusuf/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Date of Birth/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Estimated Starting Qaza/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open My Salah Journal/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    const saved = await db.profile.get('primary');
    expect(saved?.name).toBe('Yusuf');
    expect(saved?.gender).toBe('male');
    expect(saved?.exemptionTrackingEnabled).toBe(false);
    expect(saved?.dateOfBirth).toBe('');
    expect(saved?.enabledModules).toEqual({
      dailySalah: true,
      qaza: false,
      adhkar: false,
      quran: true,
    });

    // ZERO historical Qaza backlog created!
    const summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.totalOutstanding).toBe(0);
    expect(summary.remainingFullDays).toBe(0);
  }, 15000);

  it('Male user with Qaza enabled: hides menstrual & postpartum exemptions on Qaza estimate screen', async () => {
    const user = userEvent.setup({ delay: null });
    const onComplete = vi.fn();

    render(<OnboardingFlow onComplete={onComplete} />);

    await user.click(screen.getByRole('button', { name: /Continue without an account/i }));
    await user.type(await screen.findByLabelText(/Your Name/i), 'Omar');
    await user.click(screen.getByRole('button', { name: /^Male/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Keep Qaza enabled
    await user.click(await screen.findByRole('button', { name: /^Continue$/i }));

    // Qaza Start Date
    await user.click(await screen.findByRole('button', { name: /Choose a custom starting date/i }));
    const customDate = await screen.findByLabelText(/Custom Starting Date/i);
    fireEvent.change(customDate, { target: { value: '2026-12-20' } });
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Qaza Estimate: menstrual & postpartum exemption section MUST NOT be shown for male user!
    expect(await screen.findByText(/Calculate Your Missed Prayers/i)).toBeInTheDocument();
    expect(screen.queryByText(/Postpartum bleeding/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Menstruation/i })).not.toBeInTheDocument();
  }, 15000);
});
