import { useState } from 'react'

import { DiyBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { scoreTask } from '@/lib/diyScore'
import { CATEGORY_LABELS } from '@/lib/format'
import {
  useDiyProfile,
  useMockActions,
  useNotificationPrefs,
  useServiceTasks,
} from '@/mocks/hooks'
import { ALL_TOOLS } from '@/mocks/seed/buildSeed'
import type { Workspace } from '@/types/domain'

const SKILL_LABELS = [
  '',
  'Novice — bulbs and wipers',
  'Confident — oil, filters, pads with a guide',
  'Competent — brakes, fluids, suspension',
  'Advanced — gearboxes, timing, diagnostics',
  'Expert — anything with the right tools',
]

const WORKSPACES: Array<{ value: Workspace; label: string; hint: string }> = [
  { value: 'garage', label: 'Garage', hint: 'Indoors, lit, lockable' },
  { value: 'driveway', label: 'Driveway', hint: 'Outdoors but yours' },
  { value: 'none', label: 'None', hint: 'Street parking only — everything goes to a shop' },
]

export function SettingsPage() {
  const profile = useDiyProfile()
  const prefs = useNotificationPrefs()
  const tasks = useServiceTasks()
  const actions = useMockActions()
  const [unit, setUnit] = useState<'km' | 'mi'>('km')

  function toggleTool(tool: string) {
    const owned = profile.owned_tools.includes(tool)
      ? profile.owned_tools.filter((t) => t !== tool)
      : [...profile.owned_tools, tool]
    actions.updateDiyProfile({ owned_tools: owned })
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Your DIY profile drives every verdict on the timeline. Change it and watch the
          badges below move.
        </p>
      </header>

      <Card>
        <CardHeader
          title="DIY profile"
          subtitle="Skill, workspace and tools — the three inputs to the scorer."
        />
        <CardBody className="space-y-8">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="skill" className="text-sm font-medium">
                Skill level
              </label>
              <span className="text-sm text-brand-300 tabnum">{profile.skill_level} / 5</span>
            </div>
            <input
              id="skill"
              type="range"
              min={1}
              max={5}
              step={1}
              value={profile.skill_level}
              onChange={(e) =>
                actions.updateDiyProfile({ skill_level: Number(e.target.value) })
              }
              className="mt-3 w-full accent-brand-400"
            />
            <p className="mt-2 text-sm text-muted">{SKILL_LABELS[profile.skill_level]}</p>
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">Workspace</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {WORKSPACES.map((w) => (
                <label
                  key={w.value}
                  className={cn(
                    'cursor-pointer rounded-xl px-3 py-2.5 ring-1 ring-inset transition-colors',
                    profile.has_workspace === w.value
                      ? 'bg-brand-400/15 ring-brand-400/40'
                      : 'bg-white/5 ring-white/10 hover:bg-white/10',
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="radio"
                      name="workspace"
                      value={w.value}
                      checked={profile.has_workspace === w.value}
                      onChange={() => actions.updateDiyProfile({ has_workspace: w.value })}
                      className="accent-brand-400"
                    />
                    {w.label}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{w.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">Tools you own</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {ALL_TOOLS.map((tool) => (
                <label
                  key={tool}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm ring-1 ring-inset transition-colors',
                    profile.owned_tools.includes(tool)
                      ? 'bg-diy-diy_ok/10 ring-diy-diy_ok/30'
                      : 'bg-white/5 ring-white/10 hover:bg-white/10',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={profile.owned_tools.includes(tool)}
                    onChange={() => toggleTool(tool)}
                    className="h-4 w-4 accent-brand-400"
                  />
                  {tool}
                </label>
              ))}
            </div>
          </fieldset>

          {profile.completed_task_keys.length > 0 ? (
            <p className="text-xs text-muted">
              Jobs you have logged yourself, which promote a verdict one step:{' '}
              <span className="text-ink/80">{profile.completed_task_keys.join(', ')}</span>
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="DIY verdicts right now"
          subtitle="The whole catalogue, scored against the profile above. Change the skill slider and these move."
        />
        <CardBody>
          <ul className="grid gap-2 sm:grid-cols-2">
            {tasks.map((task) => {
              const score = scoreTask(task, profile)
              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5 ring-1 ring-inset ring-white/[0.06]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{task.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {CATEGORY_LABELS[task.category]} · difficulty {task.difficulty}
                    </span>
                  </span>
                  <DiyBadge
                    verdict={score.verdict}
                    reason={score.reason}
                    taskKey={task.key}
                  />
                </li>
              )
            })}
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Notifications"
          subtitle="Wired up in a later sprint — these switches are a mock."
        />
        <CardBody className="space-y-3 opacity-70">
          <MockSwitch
            label="Email reminders"
            checked={prefs.email_enabled}
            onChange={(v) => actions.updatePrefs({ email_enabled: v })}
          />
          <MockSwitch
            label="Web push"
            checked={prefs.push_enabled}
            onChange={(v) => actions.updatePrefs({ push_enabled: v })}
          />
          <label className="block">
            <span className="mb-1.5 block text-sm">
              Lead time — {prefs.lead_time_days} days
            </span>
            <input
              type="range"
              min={0}
              max={60}
              aria-label="Notification lead time in days"
              value={prefs.lead_time_days}
              onChange={(e) =>
                actions.updatePrefs({ lead_time_days: Number(e.target.value) })
              }
              className="w-full accent-brand-400"
            />
          </label>
          <p className="rounded-xl bg-white/5 px-3 py-2 text-xs text-muted">
            No email or push is sent by this prototype. There is no backend and no network
            request leaves your machine.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Units & demo data" />
        <CardBody className="space-y-5">
          <div>
            <span className="mb-2 block text-sm font-medium">Distance unit</span>
            <div className="inline-flex rounded-xl bg-white/5 p-1 ring-1 ring-inset ring-white/10">
              {(['km', 'mi'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  aria-pressed={unit === u}
                  className={cn(
                    'rounded-lg px-4 py-1.5 text-sm',
                    unit === u ? 'bg-brand-400/20 text-brand-300' : 'text-muted',
                  )}
                >
                  {u}
                </button>
              ))}
            </div>
            {unit === 'mi' ? (
              <p className="mt-2 text-xs text-muted">
                Miles display arrives with the unit-preference work in a later sprint —
                everything is still stored and shown in kilometres.
              </p>
            ) : null}
          </div>

          <div>
            <Button variant="danger" onClick={() => actions.reset()}>
              Reset demo data
            </Button>
            <p className="mt-2 text-xs text-muted">
              Puts the three demo cars, their plans and history back exactly as they were
              seeded. A page refresh does the same thing.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function MockSwitch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-inset ring-white/10">
      <span className="text-sm">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-9 accent-brand-400"
      />
    </label>
  )
}
