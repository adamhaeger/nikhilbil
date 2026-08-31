/**
 * DIY-vs-workshop scoring — PRD §P0-6.
 *
 * Pure module, no React, no clock: this is the function Sprint 2 ports to
 * `pb_hooks/lib/diyScore.js` unchanged. The rule ladder below is evaluated in
 * the PRD's precedence order and the first three gates are hard — the
 * prior-experience promotion can never override them.
 */

import type { DiyProfile, DiyVerdict, ServiceTask } from '@/types/domain'

export interface DiyScore {
  verdict: DiyVerdict
  reason: string
}

const normalise = (tool: string) => tool.trim().toLowerCase()

function listMissingTools(task: ServiceTask, profile: DiyProfile): string[] {
  const owned = new Set(profile.owned_tools.map(normalise))
  return task.required_tools.filter((tool) => !owned.has(normalise(tool)))
}

/** Joins ['a', 'b', 'c'] as "a, b and c". */
function humanList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const PROMOTION: Record<DiyVerdict, DiyVerdict> = {
  workshop: 'diy_stretch',
  diy_stretch: 'diy_ok',
  diy_ok: 'diy_ok', // capped
}

export function scoreTask(task: ServiceTask, profile: DiyProfile): DiyScore {
  // 1. Legally or practically workshop work — always workshop.
  if (task.workshop_only) {
    return {
      verdict: 'workshop',
      reason: 'Workshop only — this job needs a licensed shop or equipment you cannot rent.',
    }
  }

  // 2. Missing tools — the reason must name them.
  const missing = listMissingTools(task, profile)
  if (missing.length > 0) {
    return {
      verdict: 'workshop',
      reason: `You are missing ${humanList(missing)}. Add the tools to your profile and this may become a DIY job.`,
    }
  }

  // 3. Nowhere to work.
  if (profile.has_workspace === 'none') {
    return {
      verdict: 'workshop',
      reason: 'You have no workspace — a driveway or garage is needed before this is DIY-able.',
    }
  }

  // 4–6. Difficulty against declared skill level.
  const gap = task.difficulty - profile.skill_level
  let verdict: DiyVerdict
  let reason: string

  if (gap <= 0) {
    verdict = 'diy_ok'
    reason = `Difficulty ${task.difficulty} is within your skill level ${profile.skill_level} and you own every required tool.`
  } else if (gap === 1) {
    verdict = 'diy_stretch'
    reason = `Difficulty ${task.difficulty} is one step above your skill level ${profile.skill_level} — doable, but give yourself time.`
  } else {
    verdict = 'workshop'
    reason = `Difficulty ${task.difficulty} is well above your skill level ${profile.skill_level}.`
  }

  // Bonus: prior experience with this exact task promotes one step, never past
  // `diy_ok` and never past the three gates above (which already returned).
  if (task.key && profile.completed_task_keys.includes(task.key)) {
    const promoted = PROMOTION[verdict]
    if (promoted !== verdict) {
      verdict = promoted
      reason = `${reason} You have done this before, so it is promoted one step.`
    } else {
      reason = `${reason} You have done this before.`
    }
  }

  return { verdict, reason }
}
