import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenText,
  CheckCircle2,
  Edit3,
  Pause,
  Play,
  Square,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useJournalOverview } from '../../hooks/useJournalData';
import {
  computeLiveSessionSeconds,
  deleteQuranSession,
  finishQuranSession,
  pauseQuranSession,
  resumeQuranSession,
  startQuranSession,
  updateQuranSessionDetails,
} from '../../services/ibadahService';
import { updateProfileFields } from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import { formatShortDate, shiftDateKey } from '../../utils/dates';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export const QuranPage: React.FC = () => {
  const { profile, quranSessions, todayKey } = useJournalOverview();
  const { enqueueCelebrations, pushToast } = useAppStore();

  const theme = profile?.theme ?? 'matcha';
  const colors = THEMES[theme].chartColors;
  const dailyGoalMins = profile?.dailyQuranGoalMinutes ?? 15;

  const activeSession = useMemo(
    () =>
      quranSessions.find((s) => s.status === 'active' || s.status === 'paused') ?? null,
    [quranSessions]
  );

  const completedSessions = useMemo(
    () => quranSessions.filter((s) => s.status === 'completed'),
    [quranSessions]
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [surahNote, setSurahNote] = useState(activeSession?.surah ?? '');
  const [ayahNote, setAyahNote] = useState(activeSession?.ayahNotes ?? '');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMinutes, setEditMinutes] = useState(0);
  const [editSurah, setEditSurah] = useState('');
  const [editAyah, setEditAyah] = useState('');

  // Re-sync live tick every second while active (timestamp-based calculation remains exact even after sleep/reload!)
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession?.id, activeSession?.status]);

  useEffect(() => {
    if (activeSession) {
      if (activeSession.surah && !surahNote) setSurahNote(activeSession.surah);
      if (activeSession.ayahNotes && !ayahNote) setAyahNote(activeSession.ayahNotes);
    }
  }, [activeSession?.id]);

  const liveSeconds = activeSession
    ? computeLiveSessionSeconds(activeSession, nowMs)
    : 0;

  const todayTotalSeconds = useMemo(() => {
    return (
      completedSessions
        .filter((s) => s.dateKey === todayKey)
        .reduce((acc, s) => acc + s.durationSeconds, 0) +
      (activeSession && activeSession.dateKey === todayKey ? liveSeconds : 0)
    );
  }, [completedSessions, todayKey, activeSession, liveSeconds]);

  const todayMinutes = Math.floor(todayTotalSeconds / 60);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMins)) * 100));

  const totalAllTimeMinutes = useMemo(
    () =>
      Math.floor(
        completedSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
      ),
    [completedSessions]
  );

  // Weekly 7-day reading minutes chart (100% real data!)
  const weeklyChartData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const s of completedSessions) {
      byDate.set(s.dateKey, (byDate.get(s.dateKey) ?? 0) + s.durationSeconds);
    }
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      rows.push({
        day: dk.slice(5),
        minutes: Math.round((byDate.get(dk) ?? 0) / 60),
      });
    }
    return rows;
  }, [completedSessions, todayKey]);

  const handleStart = async () => {
    await startQuranSession({ surah: surahNote, ayahNotes: ayahNote, todayKey });
    setNowMs(Date.now());
  };

  const handlePause = async () => {
    if (!activeSession) return;
    await pauseQuranSession(activeSession.id, Date.now());
  };

  const handleResume = async () => {
    if (!activeSession) return;
    await resumeQuranSession(activeSession.id, Date.now());
    setNowMs(Date.now());
  };

  const handleFinish = async () => {
    if (!activeSession) return;
    const { xpAwarded, newlyUnlocked } = await finishQuranSession(activeSession.id, {
      surah: surahNote,
      ayahNotes: ayahNote,
      nowMs: Date.now(),
    });
    setSurahNote('');
    setAyahNote('');
    pushToast({
      title: 'Quran reading session saved',
      description:
        xpAwarded > 0
          ? `Recorded automatically (+${xpAwarded} XP).`
          : 'Session saved to your reading log.',
    });
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
  };

  const handleSaveEdit = async (sessionId: string) => {
    const { newlyUnlocked } = await updateQuranSessionDetails(sessionId, {
      durationMinutes: editMinutes,
      surah: editSurah,
      ayahNotes: editAyah,
    });
    setEditingId(null);
    pushToast({ title: 'Session updated', description: 'Duration and XP recalculated automatically.' });
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookOpenText className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Quran Reading
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Calm timestamp-based reading timer — active sessions stay preserved even if you close or minimize the app.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] journal-card px-3.5 py-2">
          <Target className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>Daily Goal:</span>
          <input
            type="number"
            aria-label="Daily Quran reading goal in minutes"
            min={5}
            max={240}
            value={dailyGoalMins}
            onChange={(e) =>
              void updateProfileFields({
                dailyQuranGoalMinutes: Math.max(5, Math.min(240, Number(e.target.value) || 15)),
              })
            }
            className="w-16 text-center font-rounded font-bold bg-[var(--bg-surface-alt)] rounded-lg py-1 border border-[var(--border-subtle)]"
          />
          <span>min</span>
        </label>
      </div>

      {/* Main Timer Card */}
      <section className="journal-card p-6 sm:p-8 text-center space-y-5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            {activeSession?.status === 'active'
              ? 'Reading Session Active (Auto-Saved)'
              : activeSession?.status === 'paused'
                ? 'Session Paused'
                : 'Ready to Read'}
          </span>
          <p className="font-rounded text-5xl sm:text-6xl font-bold tracking-tight pt-2 text-[var(--text-primary)]">
            {formatClock(liveSeconds)}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Today&apos;s reading: <strong>{todayMinutes} min</strong> of {dailyGoalMins} min goal ({goalPct}%)
          </p>
        </div>

        {/* Daily Goal Progress Bar */}
        <div className="max-w-md mx-auto h-2 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${goalPct}%` }}
          />
        </div>

        {/* Optional Surah / Ayah Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto text-left">
          <label className="text-xs">
            <span className="block text-[var(--text-muted)] mb-1">Surah (optional)</span>
            <input
              type="text"
              value={surahNote}
              onChange={(e) => setSurahNote(e.target.value)}
              placeholder="e.g., Surah Al-Kahf"
              className="journal-input !min-h-[40px] text-sm"
            />
          </label>
          <label className="text-xs">
            <span className="block text-[var(--text-muted)] mb-1">Ayah / Page Notes (optional)</span>
            <input
              type="text"
              value={ayahNote}
              onChange={(e) => setAyahNote(e.target.value)}
              placeholder="e.g., Ayah 1–30"
              className="journal-input !min-h-[40px] text-sm"
            />
          </label>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {!activeSession && (
            <button type="button" onClick={handleStart} className="btn-primary min-w-[200px]">
              <Play className="w-4 h-4" /> Start Reading Session
            </button>
          )}
          {activeSession?.status === 'active' && (
            <>
              <button type="button" onClick={handlePause} className="btn-secondary min-w-[140px]">
                <Pause className="w-4 h-4" /> Pause
              </button>
              <button type="button" onClick={handleFinish} className="btn-primary min-w-[160px]">
                <Square className="w-4 h-4" /> Finish Session
              </button>
            </>
          )}
          {activeSession?.status === 'paused' && (
            <>
              <button type="button" onClick={handleResume} className="btn-primary min-w-[140px]">
                <Play className="w-4 h-4" /> Resume
              </button>
              <button type="button" onClick={handleFinish} className="btn-secondary min-w-[160px]">
                <CheckCircle2 className="w-4 h-4" /> Finish &amp; Save
              </button>
            </>
          )}
        </div>
      </section>

      {/* Summary KPIs + 7-Day Real Reading History Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="journal-card p-5 lg:col-span-7 space-y-3">
          <div>
            <h2 className="text-2xl font-bold">Weekly Reading Minutes</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Actual completed Quran reading time over the last 7 days
            </p>
          </div>
          {completedSessions.length === 0 ? (
            <div className="h-48 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
              Complete your first reading session to visualize your weekly Quran minutes.
            </div>
          ) : (
            <div className="h-48 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes Read" fill={colors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="journal-card p-5 lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold">Reading Summary</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="journal-card-soft p-3.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Today</p>
                <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
                  {todayMinutes}m
                </p>
              </div>
              <div className="journal-card-soft p-3.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">All-Time Total</p>
                <p className="font-rounded text-2xl font-bold">
                  {totalAllTimeMinutes >= 60
                    ? `${Math.floor(totalAllTimeMinutes / 60)}h ${totalAllTimeMinutes % 60}m`
                    : `${totalAllTimeMinutes}m`}
                </p>
              </div>
              <div className="journal-card-soft p-3.5 text-center col-span-2">
                <p className="text-[11px] text-[var(--text-muted)]">Completed Sessions</p>
                <p className="font-rounded text-xl font-bold">
                  {completedSessions.length}
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Completed sessions earn 2 habit-tracking XP per full minute read. You can edit any session duration below.
          </p>
        </section>
      </div>

      {/* Session History with Inline Duration Review & Editing */}
      <section className="journal-card p-5 sm:p-6 space-y-3">
        <h2 className="text-2xl font-bold">Reading Session History</h2>
        {completedSessions.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No completed Quran reading sessions recorded yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {completedSessions.slice(0, 25).map((s) => {
              const mins = Math.max(0, Math.round(s.durationSeconds / 60));
              const isEditing = editingId === s.id;
              return (
                <div
                  key={s.id}
                  className="journal-card-soft p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                      <label>
                        <span className="block text-[var(--text-muted)] mb-1">Minutes</span>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={editMinutes}
                          onChange={(e) => setEditMinutes(Math.max(0, Number(e.target.value) || 0))}
                          className="journal-input !min-h-[38px] text-xs"
                        />
                      </label>
                      <label>
                        <span className="block text-[var(--text-muted)] mb-1">Surah</span>
                        <input
                          type="text"
                          value={editSurah}
                          onChange={(e) => setEditSurah(e.target.value)}
                          className="journal-input !min-h-[38px] text-xs"
                        />
                      </label>
                      <label>
                        <span className="block text-[var(--text-muted)] mb-1">Ayah Notes</span>
                        <input
                          type="text"
                          value={editAyah}
                          onChange={(e) => setEditAyah(e.target.value)}
                          className="journal-input !min-h-[38px] text-xs"
                        />
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(s.id)}
                          className="btn-primary !min-h-[38px] !py-1 !px-3 text-xs"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-ghost !min-h-[38px] !py-1 !px-2.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="font-semibold text-sm">
                          {mins} min ({formatClock(s.durationSeconds)}) · {formatShortDate(s.dateKey)}
                        </p>
                        <p className="text-[var(--text-secondary)] mt-0.5">
                          {s.surah || 'General recitation'}
                          {s.ayahNotes ? ` — ${s.ayahNotes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(s.id);
                            setEditMinutes(mins);
                            setEditSurah(s.surah ?? '');
                            setEditAyah(s.ayahNotes ?? '');
                          }}
                          className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteQuranSession(s.id)}
                          aria-label="Delete reading session"
                          className="btn-ghost !min-h-[34px] !px-2 text-[var(--status-missed)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
