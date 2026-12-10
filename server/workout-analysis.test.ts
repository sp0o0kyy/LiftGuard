import { describe, expect, it } from "vitest";
import { buildWorkoutAnalysis, calculateWorkoutTotals, type Exercise } from "./db";
import type { WorkoutLog } from "../drizzle/schema";

const exercise = (name: string, weight: number, reps = 8): Exercise => ({
  name,
  sets: [{ set: 1, weight, reps }],
});

const previous = (volume: number, wellness = 7, sleepHours = "7"): WorkoutLog => ({
  id: 1,
  userId: 1,
  workoutDate: new Date("2026-12-01"),
  title: "Предыдущая тренировка",
  wellness,
  sleepHours,
  bodyWeight: null,
  notes: null,
  energyLevel: null,
  stressLevel: null,
  durationMinutes: 60,
  exercises: JSON.stringify([exercise("Жим лёжа", 60)]),
  totalVolume: String(volume),
  totalSets: 1,
  totalReps: 8,
  analysisSummary: null,
  createdAt: new Date("2026-12-01"),
  updatedAt: new Date("2026-12-01"),
});

describe("buildWorkoutAnalysis", () => {
  it("marks the first workout as a baseline", () => {
    const summary = buildWorkoutAnalysis({ wellness: 8, sleepHours: 7.5, exercises: [exercise("Жим лёжа", 60)], totalVolume: 480 });
    expect(summary).toContain("первая сохранённая тренировка");
  });

  it("reports positive dynamics", () => {
    const summary = buildWorkoutAnalysis({ wellness: 8, sleepHours: 7.5, exercises: [exercise("Жим лёжа", 65)], totalVolume: 520 }, previous(480));
    expect(summary).toContain("увеличился");
    expect(summary).toContain("Динамика нагрузки положительная");
    expect(summary).toContain("постепенное увеличение нагрузки");
  });

  it("reports no significant changes", () => {
    const summary = buildWorkoutAnalysis({ wellness: 7, sleepHours: 7, exercises: [exercise("Жим лёжа", 60)], totalVolume: 480 }, previous(480));
    expect(summary).toContain("Существенных изменений");
    expect(summary).toContain("без автоматического изменения");
  });

  it("does not report a working-weight change below the 2.5% threshold", () => {
    const summary = buildWorkoutAnalysis({ wellness: 7, sleepHours: 7, exercises: [exercise("Жим лёжа", 61)], totalVolume: 488 }, previous(480));
    expect(summary).not.toContain("Максимальный вес");
    expect(summary).not.toContain("Динамика нагрузки положительная");
  });

  it("flags a combined negative signal without making a diagnosis", () => {
    const summary = buildWorkoutAnalysis({ wellness: 3, sleepHours: 5, exercises: [exercise("Жим лёжа", 50)], totalVolume: 380 }, previous(480));
    expect(summary).toContain("следует обсудить с тренером");
    expect(summary).toContain("не следует автоматически увеличивать");
    expect(summary).not.toMatch(/диагноз|перетренированность|травм/i);
  });
});


describe("calculateWorkoutTotals", () => {
  it("excludes warmup sets from volume but includes them in set and rep counts", () => {
    const totals = calculateWorkoutTotals([{
      name: "Жим лёжа",
      sets: [
        { set: 1, weight: 20, reps: 15, isWarmup: true },
        { set: 2, weight: 60, reps: 8 },
      ],
    }]);
    expect(totals).toEqual({ totalVolume: 480, totalSets: 2, totalReps: 23 });
  });
});
