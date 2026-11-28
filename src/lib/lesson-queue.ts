import type { LessonQuestion } from "@/data/kana";

export type LessonQueueItem = {
  question: LessonQuestion;
  isRetry: boolean;
  attemptKey: string;
};

export type LessonQueueState = {
  queue: LessonQueueItem[];
  index: number;
  baseTotal: number;
  /** First-try correct answers only (retried questions never increment this). */
  correct: number;
  /** Total distinct base questions cleared correctly (including after retries). */
  mastered: number;
};

export function createLessonQueue(questions: LessonQuestion[]): LessonQueueState {
  return {
    queue: questions.map((question, i) => ({
      question,
      isRetry: false,
      attemptKey: `q-${i}-0`,
    })),
    index: 0,
    baseTotal: questions.length,
    correct: 0,
    mastered: 0,
  };
}

/** Record an answer for the current queue item. Wrong answers are appended to the end as retries. */
export function recordLessonAnswer(state: LessonQueueState, ok: boolean): LessonQueueState {
  const current = state.queue[state.index];
  if (!current) return state;

  if (ok) {
    return {
      ...state,
      correct: current.isRetry ? state.correct : state.correct + 1,
      mastered: Math.min(state.baseTotal, state.mastered + 1),
    };
  }

  return {
    ...state,
    queue: [
      ...state.queue,
      {
        question: current.question,
        isRetry: true,
        attemptKey: `${current.attemptKey}-r${state.queue.length}`,
      },
    ],
  };
}

export function advanceLessonQueue(state: LessonQueueState): { next: LessonQueueState; done: boolean } {
  if (state.index >= state.queue.length - 1) {
    return { next: state, done: true };
  }
  return {
    next: { ...state, index: state.index + 1 },
    done: false,
  };
}

export function pendingRetryCount(state: LessonQueueState): number {
  let count = 0;
  for (let i = state.index; i < state.queue.length; i++) {
    if (state.queue[i]?.isRetry) count++;
  }
  return count;
}
