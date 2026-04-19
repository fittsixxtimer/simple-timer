import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Settings as SettingsIcon } from 'lucide-react';

export interface TempoSettings {
  countdown: number;
  concentric: number;
  eccentric: number;
  rest: number;
  reps: number;
  sets: number;
  soundEnabled: boolean;
}

interface SettingsPanelProps {
  settings: TempoSettings;
  onChange: (s: TempoSettings) => void;
  disabled?: boolean;
}

const NumberField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  suffix?: string;
  disabled?: boolean;
}> = ({ label, value, min = 1, max = 999, onChange, suffix, disabled }) => (
  <div className="space-y-2">
    <Label className="text-sm text-zinc-300">{label}{suffix ? ` (${suffix})` : ''}</Label>
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100"
      >
        −
      </Button>
      <Input
        type="number"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          if (!Number.isNaN(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
        className="text-center bg-zinc-900 border-zinc-700 text-zinc-100"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100"
      >
        +
      </Button>
    </div>
  </div>
);

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange, disabled }) => {
  const update = (patch: Partial<TempoSettings>) => onChange({ ...settings, ...patch });

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="border-zinc-700 bg-zinc-900/70 backdrop-blur hover:bg-zinc-800 text-zinc-100"
          aria-label="Settings"
        >
          <SettingsIcon className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="bg-zinc-950 border-zinc-800 text-zinc-100 overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-zinc-100">Workout Settings</SheetTitle>
          <SheetDescription className="text-zinc-400">
            Customize tempo, reps, and sets. Changes apply to the next workout.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <NumberField
            label="Countdown"
            suffix="sec"
            value={settings.countdown}
            min={1}
            max={30}
            onChange={(n) => update({ countdown: n })}
            disabled={disabled}
          />
          <NumberField
            label="Concentric (lift)"
            suffix="sec"
            value={settings.concentric}
            min={1}
            max={30}
            onChange={(n) => update({ concentric: n })}
            disabled={disabled}
          />
          <NumberField
            label="Eccentric (lower)"
            suffix="sec"
            value={settings.eccentric}
            min={1}
            max={30}
            onChange={(n) => update({ eccentric: n })}
            disabled={disabled}
          />
          <NumberField
            label="Rest between sets"
            suffix="sec"
            value={settings.rest}
            min={5}
            max={600}
            onChange={(n) => update({ rest: n })}
            disabled={disabled}
          />
          <NumberField
            label="Reps per set"
            value={settings.reps}
            min={1}
            max={50}
            onChange={(n) => update({ reps: n })}
            disabled={disabled}
          />
          <NumberField
            label="Number of sets"
            value={settings.sets}
            min={1}
            max={20}
            onChange={(n) => update({ sets: n })}
            disabled={disabled}
          />

          <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
            <div>
              <div className="text-sm font-medium">Sound cues</div>
              <div className="text-xs text-zinc-400">Beeps on phase transitions</div>
            </div>
            <Switch
              checked={settings.soundEnabled}
              onCheckedChange={(v) => update({ soundEnabled: v })}
            />
          </div>

          <Button
            variant="outline"
            className="w-full border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100"
            onClick={() =>
              onChange({
                countdown: 5,
                concentric: 5,
                eccentric: 5,
                rest: 60,
                reps: 10,
                sets: 6,
                soundEnabled: true,
              })
            }
            disabled={disabled}
          >
            Reset to defaults
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SettingsPanel;
