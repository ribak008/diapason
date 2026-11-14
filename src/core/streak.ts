/** The streak after an answer: it grows on a right one and resets on a wrong one. */
export function nextStreak(current: number, correct: boolean): number {
  return correct ? current + 1 : 0;
}
