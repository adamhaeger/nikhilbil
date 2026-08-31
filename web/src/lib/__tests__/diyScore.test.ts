import { describe, expect, it } from 'vitest'

import { scoreTask } from '@/lib/diyScore'
import { makeProfile, makeTask } from '@/test/factories'
import type { DiyProfile, DiyVerdict, ServiceTask } from '@/types/domain'

interface Case {
  name: string
  task: Partial<ServiceTask>
  profile: Partial<DiyProfile>
  expected: DiyVerdict
  reasonIncludes?: string
}

const FULL_KIT = [
  'socket set',
  'torque wrench',
  'trolley jack',
  'axle stands',
  'oil drain pan',
  'OBD reader',
]

const cases: Case[] = [
  {
    name: 'workshop_only beats a level-5 profile with every tool',
    task: { workshop_only: true, difficulty: 1 },
    profile: { skill_level: 5, owned_tools: FULL_KIT, has_workspace: 'garage' },
    expected: 'workshop',
    reasonIncludes: 'workshop',
  },
  {
    name: 'workshop_only beats prior experience with the same task',
    task: { key: 'annual_inspection', workshop_only: true, difficulty: 1 },
    profile: {
      skill_level: 5,
      owned_tools: FULL_KIT,
      has_workspace: 'garage',
      completed_task_keys: ['annual_inspection'],
    },
    expected: 'workshop',
  },
  {
    name: 'a missing required tool forces workshop and names the tool',
    task: { difficulty: 1, required_tools: ['torque wrench'] },
    profile: { skill_level: 5, owned_tools: ['socket set'], has_workspace: 'garage' },
    expected: 'workshop',
    reasonIncludes: 'torque wrench',
  },
  {
    name: 'several missing tools are all named',
    task: {
      difficulty: 5,
      required_tools: ['engine support bar', 'torque wrench'],
    },
    profile: { skill_level: 5, owned_tools: ['socket set'], has_workspace: 'garage' },
    expected: 'workshop',
    reasonIncludes: 'engine support bar',
  },
  {
    name: 'a missing tool is not overridden by prior experience',
    task: { key: 'cambelt', difficulty: 1, required_tools: ['torque wrench'] },
    profile: {
      skill_level: 5,
      owned_tools: [],
      has_workspace: 'garage',
      completed_task_keys: ['cambelt'],
    },
    expected: 'workshop',
    reasonIncludes: 'torque wrench',
  },
  {
    name: 'tool matching is case- and whitespace-insensitive',
    task: { difficulty: 1, required_tools: ['Torque Wrench'] },
    profile: { skill_level: 2, owned_tools: ['  torque wrench '], has_workspace: 'garage' },
    expected: 'diy_ok',
  },
  {
    name: 'no workspace forces workshop',
    task: { difficulty: 1, required_tools: [] },
    profile: { skill_level: 5, owned_tools: FULL_KIT, has_workspace: 'none' },
    expected: 'workshop',
    reasonIncludes: 'workspace',
  },
  {
    name: 'no workspace is not overridden by prior experience',
    task: { key: 'engine_oil', difficulty: 1 },
    profile: {
      skill_level: 5,
      has_workspace: 'none',
      completed_task_keys: ['engine_oil'],
    },
    expected: 'workshop',
  },
  {
    name: 'difficulty below skill level -> diy_ok',
    task: { difficulty: 1 },
    profile: { skill_level: 3 },
    expected: 'diy_ok',
  },
  {
    name: 'difficulty equal to skill level -> diy_ok',
    task: { difficulty: 3 },
    profile: { skill_level: 3 },
    expected: 'diy_ok',
  },
  {
    name: 'difficulty one above skill level -> diy_stretch',
    task: { difficulty: 4 },
    profile: { skill_level: 3 },
    expected: 'diy_stretch',
  },
  {
    name: 'difficulty two above skill level -> workshop',
    task: { difficulty: 5 },
    profile: { skill_level: 3 },
    expected: 'workshop',
  },
  {
    name: 'prior experience promotes workshop -> diy_stretch',
    task: { key: 'gearbox_oil_manual', difficulty: 5 },
    profile: { skill_level: 3, completed_task_keys: ['gearbox_oil_manual'] },
    expected: 'diy_stretch',
    reasonIncludes: 'done this before',
  },
  {
    name: 'prior experience promotes diy_stretch -> diy_ok',
    task: { key: 'brake_fluid', difficulty: 4 },
    profile: { skill_level: 3, completed_task_keys: ['brake_fluid'] },
    expected: 'diy_ok',
  },
  {
    name: 'promotion is capped at diy_ok',
    task: { key: 'engine_oil', difficulty: 1 },
    profile: { skill_level: 5, completed_task_keys: ['engine_oil'] },
    expected: 'diy_ok',
  },
  {
    name: 'a novice facing a level-5 job stays workshop even after promotion',
    task: { key: 'cambelt', difficulty: 5 },
    profile: { skill_level: 1 },
    expected: 'workshop',
  },
  {
    name: 'owning every required tool at matching skill -> diy_ok',
    task: { difficulty: 2, required_tools: ['socket set', 'oil drain pan'] },
    profile: { skill_level: 2, owned_tools: ['socket set', 'oil drain pan'] },
    expected: 'diy_ok',
  },
  {
    name: 'the demo profile (skill 2, no torque wrench) sends brake pads to a workshop',
    task: {
      key: 'brake_pads_front',
      difficulty: 3,
      required_tools: ['socket set', 'trolley jack', 'axle stands', 'torque wrench'],
    },
    profile: {
      skill_level: 2,
      owned_tools: ['socket set', 'trolley jack', 'axle stands', 'oil drain pan'],
      has_workspace: 'driveway',
    },
    expected: 'workshop',
    reasonIncludes: 'torque wrench',
  },
  {
    name: 'raising skill 2 -> 4 flips a level-4 job from workshop to diy_ok',
    task: {
      key: 'gearbox_oil_manual',
      difficulty: 4,
      required_tools: ['socket set', 'oil drain pan'],
    },
    profile: {
      skill_level: 4,
      owned_tools: ['socket set', 'oil drain pan'],
      has_workspace: 'driveway',
    },
    expected: 'diy_ok',
  },
]

describe('scoreTask', () => {
  it('covers at least 15 cases (PRD line 173)', () => {
    expect(cases.length).toBeGreaterThanOrEqual(15)
  })

  it.each(cases)('$name', ({ task, profile, expected, reasonIncludes }) => {
    const result = scoreTask(makeTask(task), makeProfile(profile))
    expect(result.verdict).toBe(expected)
    expect(result.reason.length).toBeGreaterThan(0)
    if (reasonIncludes) {
      expect(result.reason.toLowerCase()).toContain(reasonIncludes.toLowerCase())
    }
  })

  it('always returns a non-empty reason', () => {
    for (const c of cases) {
      const { reason } = scoreTask(makeTask(c.task), makeProfile(c.profile))
      expect(reason.trim()).not.toBe('')
    }
  })

  it('is a pure function — same inputs, same output', () => {
    const task = makeTask({ difficulty: 3 })
    const profile = makeProfile({ skill_level: 3 })
    expect(scoreTask(task, profile)).toEqual(scoreTask(task, profile))
  })
})
