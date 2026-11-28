import { describe, expect, it } from "vitest";

import { buildUnitQuestions, getUnit } from "@/data/kana";
import { advanceLessonQueue, createLessonQueue, pendingRetryCount, recordLessonAnswer } from "@/lib/lesson-queue";

describe("repetição de questões erradas no final da lição", () => {
  const sample = buildUnitQuestions("hiragana", getUnit("hiragana", "h-u1")!).slice(0, 3);

  it("requeues missed questions at the end and does not count retries as first-try Acertos", () => {
    let s = createLessonQueue(sample);

    // Q0: correct on first try
    s = recordLessonAnswer(s, true);
    expect(s.correct).toBe(1);
    expect(s.mastered).toBe(1);
    expect(pendingRetryCount(s)).toBe(0);
    s = advanceLessonQueue(s).next;

    // Q1: wrong on first try -> appended at end
    s = recordLessonAnswer(s, false);
    expect(s.correct).toBe(1);
    expect(s.mastered).toBe(1);
    expect(s.queue).toHaveLength(4);
    expect(s.queue[3]?.isRetry).toBe(true);
    expect(s.queue[3]?.question).toEqual(sample[1]);
    expect(pendingRetryCount(s)).toBe(1);
    s = advanceLessonQueue(s).next;

    // Q2: correct on first try
    s = recordLessonAnswer(s, true);
    expect(s.correct).toBe(2);
    expect(s.mastered).toBe(2);
    const toRetry = advanceLessonQueue(s);
    expect(toRetry.done).toBe(false);
    s = toRetry.next;

    // Now on retry of Q1: explicitly marked as retry
    expect(s.queue[s.index]?.isRetry).toBe(true);

    // Miss Q1 again on retry -> appended again, still not finished!
    s = recordLessonAnswer(s, false);
    expect(s.correct).toBe(2);
    expect(s.mastered).toBe(2);
    expect(s.queue).toHaveLength(5);
    const secondRetry = advanceLessonQueue(s);
    expect(secondRetry.done).toBe(false);
    s = secondRetry.next;

    // Finally get Q1 right on second retry -> finishes lesson, Acertos stays 2/3!
    s = recordLessonAnswer(s, true);
    expect(s.correct).toBe(2);
    expect(s.mastered).toBe(3);
    expect(advanceLessonQueue(s).done).toBe(true);
  });

  it("finishes immediately without retries when all questions are answered correctly", () => {
    let s = createLessonQueue(sample);
    for (let i = 0; i < sample.length; i++) {
      s = recordLessonAnswer(s, true);
      const step = advanceLessonQueue(s);
      expect(step.done).toBe(i === sample.length - 1);
      s = step.next;
    }
    expect(s.correct).toBe(3);
    expect(s.mastered).toBe(3);
    expect(s.queue).toHaveLength(3);
  });
});
