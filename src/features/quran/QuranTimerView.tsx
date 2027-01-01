import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Edit3,
  Pause,
  Play,
  PlusCircle,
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
import type { QuranSession, ThemeId } from '../../domain/types';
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
import { logPhysicalQuranReading } from '../../services/quranProgressService';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import { DatePicker } from '../../components/ui/DatePickerInput';
import { formatShortDate, shiftDateKey } from '../../utils/dates';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

interface QuranTimerViewProps {
  theme: ThemeId;
  dailyGoalMins: number;
  quranSessions: QuranSession[];
  todayKey: string;
}

export const QuranTimerView: React.FC<QuranTimerViewProps> = ({
  theme,
  dailyGoalMins,
  quranSessions,
  todayKey,
}) => {
  const { enqueueCelebrations, pushToast } = useAppStore();
  const colors = THEMES[theme].chartColors;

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

  // Physical Mushaf quick log form
  const [physDate, setPhysDate] = useState(todayKey);
  const [physMinutes, setPhysMinutes] = useState(15);
  const [physSurah, setPhysSurah] = useState('');
  const [physAyah, setPhysAyah] = useState('');
  const [historyFilterDate, setHistoryFilterDate] = useState('');

  const filteredSessions = useMemo(() => {
    if (!historyFilterDate) return completedSessions;
    return completedSessions.filter((s) => s.dateKey === historyFilterDate);
  }, [completedSessions, historyFilterDate]);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMinutes, setEditMinutes] = useState(0);
  const [editSurah, setEditSurah] = useState('');
  const [editAyah, setEditAyah] = useState('');

  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession?.id, activeSession?.status]);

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

  const handleLogPhysical = async (e: React.FormEvent) => {
    e.preventDefault();
    const { xpAwarded, newlyUnlocked } = await logPhysicalQuranReading({
      durationMinutes: physMinutes,
      surah: physSurah,
      ayahNotes: physAyah,
      dateKey: physDate || todayKey,
    });
    setPhysSurah('');
    setPhysAyah('');
    pushToast({
      title: 'Physical Mushaf session logged',
      description: `${physMinutes} min recorded automatically (+${xpAwarded} XP).`,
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
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Timestamp-Based Timer Card */}
        <section className="journal-card p-6 lg:col-span-7 text-center space-y-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              {activeSession?.status === 'active'
                ? 'Reading Session Active (Auto-Saved)'
                : activeSession?.status === 'paused'
                  ? 'Session Paused'
                  : 'Timestamp-Based Timer'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Target className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Daily min:</span>
              <input
                type="number"
                aria-label="Daily Quran reading goal in minutes"
                min={5}
                max={240}
                value={dailyGoalMins}
                onChange={(e) =>
                  void updateProfileFields({
                    dailyQuranGoalMinutes: Math.max(
                      5,
                      Math.min(240, Number(e.target.value) || 15)
                    ),
                  })
                }
                className="w-14 text-center font-rounded font-bold bg-[var(--bg-surface-alt)] rounded-lg py-0.5 border border-[var(--border-subtle)]"
              />
            </label>
          </div>

          <p className="font-rounded text-5xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatClock(liveSeconds)}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Today&apos;s reading time: <strong>{todayMinutes} min</strong> of {dailyGoalMins} min
            goal ({goalPct}%)
          </p>

          <div className="max-w-md mx-auto h-2 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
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
              <span className="block text-[var(--text-muted)] mb-1">Ayah / Page Notes</span>
              <input
                type="text"
                value={ayahNote}
                onChange={(e) => setAyahNote(e.target.value)}
                placeholder="e.g., Ayah 1–30"
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!activeSession && (
              <button type="button" onClick={handleStart} className="btn-primary min-w-[200px]">
                <Play className="w-4 h-4" /> Start Reading Session
              </button>
            )}
            {activeSession?.status === 'active' && (
              <>
                <button
                  type="button"
                  onClick={() => void pauseQuranSession(activeSession.id, Date.now())}
                  className="btn-secondary min-w-[130px]"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button type="button" onClick={handleFinish} className="btn-primary min-w-[150px]">
                  <Square className="w-4 h-4" /> Finish Session
                </button>
              </>
            )}
            {activeSession?.status === 'paused' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void resumeQuranSession(activeSession.id, Date.now());
                    setNowMs(Date.now());
                  }}
                  className="btn-primary min-w-[130px]"
                >
                  <Play className="w-4 h-4" /> Resume
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="btn-secondary min-w-[150px]"
                >
                  <CheckCircle2 className="w-4 h-4" /> Finish &amp; Save
                </button>
              </>
            )}
          </div>
        </section>

        {/* Log Reading from a Physical Mushaf */}
        <section className="journal-card p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[var(--accent-primary)]" />
            <div>
              <h2 className="text-xl font-bold leading-tight">Log Physical Quran Reading</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Read from a printed Mushaf? Record your reading time here.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogPhysical} className="space-y-3 text-xs">
            <DatePicker
              label="Reading Date"
              value={physDate}
              max={todayKey}
              onChange={(dk) => dk && setPhysDate(dk)}
              required
            />
            <label className="block">
              <span className="block font-semibold text-[var(--text-secondary)] mb-1">
                Minutes Read
              </span>
              <input
                type="number"
                min={1}
                max={600}
                required
                value={physMinutes}
                onChange={(e) => setPhysMinutes(Math.max(1, Number(e.target.value) || 1))}
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>
            <label className="block">
              <span className="block font-semibold text-[var(--text-secondary)] mb-1">
                Surah (optional)
              </span>
              <input
                type="text"
                value={physSurah}
                onChange={(e) => setPhysSurah(e.target.value)}
                placeholder="e.g., Surah Ya-Sin"
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>
            <label className="block">
              <span className="block font-semibold text-[var(--text-secondary)] mb-1">
                Pages or Ayahs (optional)
              </span>
              <input
                type="text"
                value={physAyah}
                onChange={(e) => setPhysAyah(e.target.value)}
                placeholder="e.g., Pages 440–445"
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>
            <button type="submit" className="btn-secondary w-full">
              <PlusCircle className="w-4 h-4" /> Log Physical Reading
            </button>
          </form>
        </section>
      </div>

      {/* Weekly Minutes Chart */}
      <section className="journal-card p-5 space-y-3">
        <div>
          <h2 className="text-2xl font-bold">Weekly Reading Minutes</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Confirmed reading sessions over the last 7 days (kept distinct from audio-only listening)
          </p>
        </div>
        {completedSessions.length === 0 ? (
          <div className="h-44 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
            Complete a reading session or log physical Mushaf reading to see your weekly chart.
          </div>
        ) : (
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyChartData}
                margin={{ top: 6, right: 10, left: -16, bottom: 0 }}
              >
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
                <Bar
                  dataKey="minutes"
                  name="Minutes Read"
                  fill={colors.primary}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Session History */}
      <section className="journal-card p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">Reading Session History</h2>
          <div className="w-full sm:w-56">
            <DatePicker
              ariaLabel="Filter Quran reading history by date"
              value={historyFilterDate}
              max={todayKey}
              placeholder="Filter by date…"
              clearable
              onChange={setHistoryFilterDate}
            />
          </div>
        </div>
        {filteredSessions.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {historyFilterDate
              ? 'No Quran reading sessions recorded on that date.'
              : 'No completed Quran reading sessions recorded yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredSessions.slice(0, 25).map((s) => {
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
                          onChange={(e) =>
                            setEditMinutes(Math.max(0, Number(e.target.value) || 0))
                          }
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
                        <p className="font-semibold text-sm flex items-center gap-2">
                          <span>
                            {mins} min ({formatClock(s.durationSeconds)}) ·{' '}
                            {formatShortDate(s.dateKey)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                            {s.source === 'physical' ? 'Physical Mushaf' : 'Reader Timer'}
                          </span>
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
