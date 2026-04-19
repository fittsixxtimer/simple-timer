import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Flame, Trophy, Trash2, Calendar, Clock, Dumbbell, ChevronRight, History } from 'lucide-react';
import { WorkoutSession, calculateWeeklyStreak } from '@/hooks/useWorkoutHistory';

interface WorkoutHistoryProps {
  history: WorkoutSession[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

const formatDuration = (totalSec: number) => {
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatTime = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

const WorkoutHistory: React.FC<WorkoutHistoryProps> = ({ history, onRemove, onClear }) => {
  const [selected, setSelected] = useState<WorkoutSession | null>(null);

  const streak = useMemo(() => calculateWeeklyStreak(history), [history]);
  const completedCount = useMemo(() => history.filter((s) => s.completed).length, [history]);
  const totalTime = useMemo(
    () => history.reduce((sum, s) => sum + s.totalTimeSec, 0),
    [history]
  );

  return (
    <section className="w-full max-w-3xl mx-auto mt-16 pb-16 px-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 text-zinc-300">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-zinc-100">Workout History</h2>
            <p className="text-xs text-zinc-400">
              {history.length === 0
                ? 'Complete your first workout to begin tracking'
                : `${history.length} saved ${history.length === 1 ? 'session' : 'sessions'}`}
            </p>
          </div>
        </div>
        {history.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300"
              >
                <Trash2 className="h-4 w-4 mr-1.5" />
                Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-zinc-100">Clear all workout history?</AlertDialogTitle>
                <AlertDialogDescription className="text-zinc-400">
                  This will permanently delete all {history.length} saved sessions. This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-100">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onClear()}
                  className="bg-red-600 hover:bg-red-500 text-white"
                >
                  Delete all
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <StatCard
          icon={<Flame className="h-5 w-5" />}
          label="Weekly streak"
          value={streak === 0 ? '0' : `${streak} ${streak === 1 ? 'wk' : 'wks'}`}
          color="#f97316"
          highlight={streak > 0}
        />
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label="Completed"
          value={String(completedCount)}
          color="#22c55e"
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Total time"
          value={formatDuration(totalTime)}
          color="#38bdf8"
        />
      </div>

      {/* List */}
      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center">
          <Dumbbell className="h-8 w-8 mx-auto text-zinc-600 mb-3" />
          <div className="text-zinc-300 font-medium">No workouts yet</div>
          <div className="text-sm text-zinc-500 mt-1">
            Complete a workout to start building your history.
          </div>
        </div>
      ) : (
        <ul className="space-y-2">
          {history.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSelected(s)}
                className="group w-full text-left rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700 transition-all p-4 flex items-center gap-4"
              >
                <div
                  className={[
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
                    s.completed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-300',
                  ].join(' ')}
                >
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-zinc-100">{formatDate(s.date)}</span>
                    <span className="text-xs text-zinc-500">{formatTime(s.date)}</span>
                    {!s.completed && (
                      <Badge
                        variant="outline"
                        className="border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px] py-0"
                      >
                        Partial
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-zinc-400 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(s.totalTimeSec)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {s.completedSets}/{s.sets} sets · {s.reps} reps
                    </span>
                    <span className="font-mono text-zinc-500">
                      {s.concentric}-0-{s.eccentric} tempo
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Details dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100 max-w-md">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-zinc-100">
                  <Dumbbell className="h-5 w-5 text-cyan-400" />
                  Workout details
                </DialogTitle>
                <DialogDescription className="text-zinc-400">
                  {formatDate(selected.date)} at {formatTime(selected.date)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 mt-2">
                <DetailRow
                  label="Status"
                  value={
                    selected.completed ? (
                      <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/20">
                        Completed
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/20">
                        Partial ({selected.completedSets}/{selected.sets} sets)
                      </Badge>
                    )
                  }
                />
                <DetailRow label="Total time" value={formatDuration(selected.totalTimeSec)} />
                <DetailRow label="Sets" value={`${selected.completedSets} of ${selected.sets}`} />
                <DetailRow label="Reps per set" value={String(selected.reps)} />
                <div className="h-px bg-zinc-800 my-1" />
                <DetailRow label="Countdown" value={`${selected.countdown}s`} />
                <DetailRow label="Concentric (lift)" value={`${selected.concentric}s`} />
                <DetailRow label="Eccentric (lower)" value={`${selected.eccentric}s`} />
                <DetailRow label="Rest between sets" value={`${selected.rest}s`} />
                <DetailRow
                  label="Tempo"
                  value={
                    <span className="font-mono">
                      {selected.concentric}-0-{selected.eccentric}
                    </span>
                  }
                />
                <DetailRow
                  label="Total volume"
                  value={`${selected.completedSets * selected.reps} reps`}
                />
              </div>

              <DialogFooter className="mt-4 gap-2 sm:gap-2">
                <Button
                  variant="outline"
                  className="border-red-900/60 bg-red-950/40 hover:bg-red-900/40 text-red-300"
                  onClick={() => {
                    onRemove(selected.id);
                    setSelected(null);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" />
                  Delete
                </Button>
                <Button
                  className="bg-zinc-100 text-black hover:bg-white"
                  onClick={() => setSelected(null)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  highlight?: boolean;
}> = ({ icon, label, value, color, highlight }) => (
  <div
    className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 backdrop-blur"
    style={highlight ? { boxShadow: `0 0 24px ${color}33`, borderColor: `${color}55` } : undefined}
  >
    <div className="flex items-center gap-2 mb-1.5">
      <div
        className="flex h-7 w-7 items-center justify-center rounded-md"
        style={{ backgroundColor: `${color}22`, color }}
      >
        {icon}
      </div>
      <div className="text-[11px] uppercase tracking-wider text-zinc-400">{label}</div>
    </div>
    <div className="text-xl font-bold tabular-nums text-zinc-100">{value}</div>
  </div>
);

const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="text-sm text-zinc-400">{label}</span>
    <span className="text-sm font-medium text-zinc-100">{value}</span>
  </div>
);

export default WorkoutHistory;
