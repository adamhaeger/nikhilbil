import clsx, { type ClassValue } from 'clsx'

/** Tiny class-name helper; same idiom shadcn/ui generates, minus tailwind-merge. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs)
}
