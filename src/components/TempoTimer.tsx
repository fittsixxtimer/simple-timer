import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, SkipForward, ArrowDown, ArrowUp, Timer, Dumbbell } from 'lucide-react';
import ProgressRing from './ProgressRing';
import SetIndicators from './SetIndicators';
import SettingsPanel, { TempoSettings } from './SettingsPanel';
import { beepCountdown, beepHigh, beepLow, beepFinish, unlockAudio } from '@/lib/audio';

type Phase = 'idle' | 'countdown' | 'concentric' | 'eccentric' | 'rest' | 'complete';

interface PhaseConfig {
  label: string;
  sublabel: string;
  color: string;
  bgGradient: string;
  icon: React.ReactNode;
}

const defaultSettings: TempoSettings = {
  countdown: 5,
  concentric: 5,
  eccentric: 5,
  rest: 60,
  reps: 10,
  sets: 6,
  soundEnabled: true,
};

const TempoTimer: React.FC = () => {
  const [settings, setSettings] = useState<TempoSettings>(defaultSettings);

  const [phase, setPhase] = useState<Phase>('idle');
  const [isRunning, setIsRunning] = useState(false);
  const [remaining, setRemaining] = useState(0); // seconds (float)
  const [phaseDuration, setPhaseDuration] = useState(0);
  const [currentSet, setCurrentSet] = useState(1); // 1-based
  const [currentRep, setCurrentRep] = useState(1); // 1-based within set
  const [completedSets, setCompletedSets] = useState(0);
  const [elapsedTotal, setElapsedTotal] = useState(0); // seconds

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const lastBeepSecondRef = useRef<number>(-1);
  const remainingRef = useRef<number>(0);
  const advancingRef = useRef<boolean>(false);
  const elapsedTotalRef = useRef<number>(0);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    remainingRef.current = remaining;
  }, [remaining]);

  useEffect(() => {
    elapsedTotalRef.current = elapsedTotal;
  }, [elapsedTotal]);



  const playPhaseStartSound = useCallback(
    (p: Phase) => {
      if (!settings.soundEnabled) return;
      switch (p) {
        case 'countdown':
          beepCountdown();
          break;
        case 'concentric':
          beepHigh();
          break;
        case 'eccentric':
          beepLow();
          break;
        case 'rest':
          beepLow();
          break;
        case 'complete':
          beepFinish();
          break;
      }
    },
    [settings.soundEnabled]
  );

  const startPhase = useCallback(
    (p: Phase, set: number, rep: number) => {
      let duration = 0;
      switch (p) {
        case 'countdown':
          duration = settings.countdown;
          break;
        case 'concentric':
          duration = settings.concentric;
          break;
        case 'eccentric':
          duration = settings.eccentric;
          break;
        case 'rest':
          duration = settings.rest;
          break;
        default:
          duration = 0;
      }
      setPhase(p);
      phaseRef.current = p;
      setPhaseDuration(duration);
      setRemaining(duration);
      remainingRef.current = duration;
      setCurrentSet(set);
      setCurrentRep(rep);
      lastBeepSecondRef.current = -1;
      playPhaseStartSound(p);
    },
    [settings, playPhaseStartSound]
  );


  const advancePhase = useCallback(() => {
    const p = phaseRef.current;
    if (p === 'countdown') {
      startPhase('concentric', currentSet, 1);
      return;
    }
    if (p === 'concentric') {
      startPhase('eccentric', currentSet, currentRep);
      return;
    }
    if (p === 'eccentric') {
      // rep complete
      if (currentRep >= settings.reps) {
        // set complete
        const newCompletedSets = currentSet; // currentSet equals completed set count since set is 1-based
        setCompletedSets(newCompletedSets);
        if (currentSet >= settings.sets) {
          // workout complete
          setPhase('complete');
          phaseRef.current = 'complete';
          setIsRunning(false);
          setRemaining(0);
          remainingRef.current = 0;
          setPhaseDuration(0);
          if (settings.soundEnabled) beepFinish();
          return;
        }
        startPhase('rest', currentSet, currentRep);
      } else {
        startPhase('concentric', currentSet, currentRep + 1);
      }
      return;
    }
    if (p === 'rest') {
      startPhase('countdown', currentSet + 1, 1);
      return;
    }
  }, [currentSet, currentRep, settings, startPhase]);


  // Main ticker
  useEffect(() => {
    if (!isRunning) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current == null) lastTickRef.current = now;
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      const prev = remainingRef.current;
      const next = prev - dt;

      // Per-second beep during countdown (3, 2, 1) and both lifting phases
      const currentSecond = Math.ceil(next);
      if (
        settings.soundEnabled &&
        currentSecond > 0 &&
        currentSecond !== lastBeepSecondRef.current &&
        currentSecond < Math.ceil(prev)
      ) {
        lastBeepSecondRef.current = currentSecond;
        if (phaseRef.current === 'countdown' && currentSecond <= 5) {
          beepCountdown();
        } else if (phaseRef.current === 'concentric') {
          beepHigh();
        } else if (phaseRef.current === 'eccentric') {
          beepLow();
        }
      }

      setElapsedTotal((e) => e + dt);

      if (next <= 0 && !advancingRef.current) {
        advancingRef.current = true;
        remainingRef.current = 0;
        setRemaining(0);
        // Schedule phase advance; reset lock after it runs
        queueMicrotask(() => {
          advancePhase();
          advancingRef.current = false;
        });
      } else if (!advancingRef.current) {
        remainingRef.current = next;
        setRemaining(next);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTickRef.current = null;
    };
  }, [isRunning, advancePhase, settings.soundEnabled]);


  const handleStart = () => {
    unlockAudio();
    if (phase === 'idle' || phase === 'complete') {
      setCompletedSets(0);
      setElapsedTotal(0);
      startPhase('countdown', 1, 1);
      setIsRunning(true);
    } else {
      setIsRunning(true);
    }
  };

  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    setPhase('idle');
    phaseRef.current = 'idle';
    setRemaining(0);
    remainingRef.current = 0;
    setPhaseDuration(0);
    setCurrentSet(1);
    setCurrentRep(1);
    setCompletedSets(0);
    setElapsedTotal(0);
    lastBeepSecondRef.current = -1;
    advancingRef.current = false;
  };



  const handleSkip = () => {
    if (phase === 'idle' || phase === 'complete') return;
    setRemaining(0);
    // force advance
    queueMicrotask(() => advancePhase());
  };

  const phaseConfig: Record<Phase, PhaseConfig> = {
    idle: {
      label: 'Ready',
      sublabel: 'Press start to begin your workout',
      color: '#a1a1aa',
      bgGradient: 'from-zinc-900 via-zinc-950 to-black',
      icon: <Dumbbell className="h-6 w-6" />,
    },
    countdown: {
      label: 'Get Ready',
      sublabel: 'Starting in...',
      color: '#38bdf8',
      bgGradient: 'from-sky-950/60 via-zinc-950 to-black',
      icon: <Timer className="h-6 w-6" />,
    },
    concentric: {
      label: 'LIFT',
      sublabel: 'Concentric phase',
      color: '#22c55e',
      bgGradient: 'from-emerald-950/60 via-zinc-950 to-black',
      icon: <ArrowUp className="h-6 w-6" />,
    },
    eccentric: {
      label: 'LOWER',
      sublabel: 'Eccentric phase',
      color: '#f97316',
      bgGradient: 'from-orange-950/60 via-zinc-950 to-black',
      icon: <ArrowDown className="h-6 w-6" />,
    },
    rest: {
      label: 'REST',
      sublabel: 'Recover for the next set',
      color: '#ef4444',
      bgGradient: 'from-rose-950/60 via-zinc-950 to-black',
      icon: <Timer className="h-6 w-6" />,
    },
    complete: {
      label: 'DONE',
      sublabel: 'Workout complete — great job!',
      color: '#a78bfa',
      bgGradient: 'from-violet-950/60 via-zinc-950 to-black',
      icon: <Dumbbell className="h-6 w-6" />,
    },
  };

  const cfg = phaseConfig[phase];
  const progress = phaseDuration > 0 ? 1 - remaining / phaseDuration : phase === 'complete' ? 1 : 0;
  const displaySeconds = phase === 'idle' ? settings.countdown : phase === 'complete' ? 0 : Math.ceil(remaining);

  const formatTime = (totalSec: number) => {
    const s = Math.floor(totalSec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, '0')}`;
  };

  const ringSize = useMemo(() => {
    if (typeof window === 'undefined') return 420;
    const w = Math.min(window.innerWidth, 900);
    return Math.max(280, Math.min(460, w - 80));
  }, []);

  const isActive = phase !== 'idle' && phase !== 'complete';
  const pulseClass =
    isRunning && (phase === 'concentric' || phase === 'eccentric' || phase === 'countdown')
      ? 'animate-[pulse_1s_ease-in-out_infinite]'
      : '';

  return (
    <div
      className={`min-h-screen w-full bg-gradient-to-b ${cfg.bgGradient} transition-all duration-700 text-zinc-100`}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-5 md:px-10">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{ borderColor: cfg.color, color: cfg.color, boxShadow: `0 0 16px ${cfg.color}55` }}
          >
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">TempoTrainer</div>
            <div className="text-xs text-zinc-400">Tempo-controlled strength training</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-4 py-2 text-sm">
            <Timer className="h-4 w-4 text-zinc-400" />
            <span className="font-mono tabular-nums">{formatTime(elapsedTotal)}</span>
            <span className="text-zinc-500">total</span>
          </div>
          <SettingsPanel settings={settings} onChange={setSettings} disabled={isRunning || isActive} />
        </div>
      </header>

      {/* Main */}
      <main className="flex flex-col items-center justify-center px-6 pb-10">
        {/* Status badge */}
        <div
          className="mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium backdrop-blur"
          style={{
            borderColor: cfg.color,
            color: cfg.color,
            background: `${cfg.color}14`,
          }}
        >
          {cfg.icon}
          <span>{cfg.sublabel}</span>
        </div>

        {/* Timer ring */}
        <div className={pulseClass}>
          <ProgressRing progress={progress} size={ringSize} strokeWidth={16} color={cfg.color}>
            <div className="flex flex-col items-center justify-center">
              <div
                className="text-xs uppercase tracking-[0.4em] font-semibold"
                style={{ color: cfg.color }}
              >
                {cfg.label}
              </div>
              <div
                className="font-bold tabular-nums leading-none mt-2"
                style={{
                  fontSize: Math.floor(ringSize * 0.42),
                  color: cfg.color,
                  textShadow: `0 0 30px ${cfg.color}80`,
                }}
              >
                {displaySeconds}
              </div>
              {isActive && phase !== 'rest' && phase !== 'countdown' && (
                <div className="mt-3 text-sm text-zinc-300">
                  Rep <span className="font-bold text-white">{currentRep}</span> of {settings.reps}
                </div>
              )}
              {phase === 'rest' && (
                <div className="mt-3 text-sm text-zinc-300">Next: Set {currentSet + 1}</div>
              )}
              {phase === 'idle' && (
                <div className="mt-3 text-sm text-zinc-400">
                  {settings.sets} sets · {settings.reps} reps
                </div>
              )}
              {phase === 'complete' && (
                <div className="mt-3 text-sm text-zinc-300">
                  Total time: <span className="font-mono">{formatTime(elapsedTotal)}</span>
                </div>
              )}
            </div>
          </ProgressRing>
        </div>

        {/* Set info */}
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="text-sm uppercase tracking-widest text-zinc-400">
            Set <span className="text-white font-bold">{Math.min(currentSet, settings.sets)}</span> of{' '}
            <span className="text-white font-bold">{settings.sets}</span>
          </div>
          <SetIndicators
            totalSets={settings.sets}
            currentSet={phase === 'idle' ? 0 : phase === 'complete' ? 0 : currentSet}
            completedSets={completedSets}
          />
        </div>

        {/* Controls */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {!isRunning ? (
            <Button
              onClick={handleStart}
              size="lg"
              className="h-14 px-8 text-base font-bold rounded-full bg-white text-black hover:bg-zinc-200 shadow-[0_0_30px_rgba(255,255,255,0.25)]"
            >
              <Play className="h-5 w-5 mr-2 fill-current" />
              {phase === 'idle' ? 'Start Workout' : phase === 'complete' ? 'Start Again' : 'Resume'}
            </Button>
          ) : (
            <Button
              onClick={handlePause}
              size="lg"
              className="h-14 px-8 text-base font-bold rounded-full bg-white text-black hover:bg-zinc-200"
            >
              <Pause className="h-5 w-5 mr-2 fill-current" />
              Pause
            </Button>
          )}
          <Button
            onClick={handleSkip}
            size="lg"
            variant="outline"
            disabled={!isActive}
            className="h-14 px-6 rounded-full border-zinc-700 bg-zinc-900/60 backdrop-blur hover:bg-zinc-800 text-zinc-100 disabled:opacity-40"
          >
            <SkipForward className="h-5 w-5 mr-2" />
            Skip
          </Button>
          <Button
            onClick={handleReset}
            size="lg"
            variant="outline"
            className="h-14 px-6 rounded-full border-zinc-700 bg-zinc-900/60 backdrop-blur hover:bg-zinc-800 text-zinc-100"
          >
            <RotateCcw className="h-5 w-5 mr-2" />
            Reset
          </Button>
        </div>

        {/* Mobile total time */}
        <div className="md:hidden mt-6 flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-4 py-2 text-sm">
          <Timer className="h-4 w-4 text-zinc-400" />
          <span className="font-mono tabular-nums">{formatTime(elapsedTotal)}</span>
          <span className="text-zinc-500">total</span>
        </div>

        {/* Tempo legend */}
        <div className="mt-12 grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
          <LegendCard color="#38bdf8" label="Countdown" value={`${settings.countdown}s`} icon={<Timer className="h-4 w-4" />} />
          <LegendCard color="#22c55e" label="Lift" value={`${settings.concentric}s`} icon={<ArrowUp className="h-4 w-4" />} />
          <LegendCard color="#f97316" label="Lower" value={`${settings.eccentric}s`} icon={<ArrowDown className="h-4 w-4" />} />
          <LegendCard color="#ef4444" label="Rest" value={`${settings.rest}s`} icon={<Timer className="h-4 w-4" />} />
        </div>
      </main>

    </div>
  );
};

const LegendCard: React.FC<{ color: string; label: string; value: string; icon: React.ReactNode }> = ({
  color,
  label,
  value,
  icon,
}) => (
  <div
    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 backdrop-blur"
    style={{ boxShadow: `inset 0 0 0 1px ${color}22` }}
  >
    <div className="flex items-center gap-2">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${color}22`, color }}
      >
        {icon}
      </div>
      <div className="text-xs uppercase tracking-wider text-zinc-400">{label}</div>
    </div>
    <div className="font-mono font-bold text-zinc-100">{value}</div>
  </div>
);

export default TempoTimer;
