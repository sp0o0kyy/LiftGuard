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
    expect(summary).toContain("Решение о дальнейшей нагрузке принимает тренер");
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
    const summary = buildWorkoutAnalysis({ wellness: 3, sleepHours: 5, exercises: [exercise("Жим лёжа", 50)], totalVolume: 400 }, previous(480));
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

describe("comparison safeguards", () => {
  function compare(weight = 60, reps = 8, sleepHours = 7, wellness = 7, name = "Жим лёжа", prior = previous(480)) {
    const exercises = [exercise(name, weight, reps)];
    return buildWorkoutAnalysis({wellness, sleepHours, exercises, ...calculateWorkoutTotals(exercises)}, prior);
  }
  it("does not divide by zero", () => expect(compare(60,8,7,7,"Жим лёжа",previous(0))).toContain("Недостаточно данных"));
  it("skips a new exercise", () => expect(compare(85,8,7,7,"Приседание")).toContain("Сравнение пропущено"));
  it("normalizes whitespace and case", () => expect(compare(60,8,7,7,"  ЖИМ  лёжа ")).toContain("Существенных изменений"));
  it("requires the same number of working sets", () => {
    const exercises = [exercise("Жим лёжа",60),exercise("Жим лёжа",60)];
    expect(buildWorkoutAnalysis({wellness:7,sleepHours:7,exercises,totalVolume:960},previous(480))).toContain("Сравнение пропущено");
  });
  it("skips a damaged history entry", () => expect(compare(60,8,7,7,"Жим лёжа",{...previous(480),exercises:"?"})).toContain("Недостаточно данных"));
  it.each([63,57])("includes exactly ±5 percent in the volume band at %i kg", (w) => expect(compare(w)).toContain("в пределах ±5%"));
  it.each([61.5,58.5])("detects exactly ±2.5 percent at %f kg", (w) => expect(compare(w)).toContain("Максимальный вес"));
  it("reports divergent signals", () => expect(compare(65,6)).toContain("требуют уточнения"));
  it("qualifies growth after short sleep", () => expect(compare(65,8,5.9)).toContain("требуют уточнения"));
  it("qualifies growth with low wellness", () => expect(compare(65,8,8,3)).toContain("требуют уточнения"));
  it("does not treat six hours as below six", () => expect(compare(50,8,6,3)).toContain("требуют уточнения"));
  it("detects the combined signal just below six hours", () => expect(compare(50,8,5.9,3)).toContain("следует обсудить с тренером"));
  it("does not infer progress from a warmup", () => {
    const ex = exercise("Жим лёжа",60);
    ex.sets.unshift({set:1,weight:70,reps:2,isWarmup:true});
    expect(buildWorkoutAnalysis({wellness:7,sleepHours:7,exercises:[ex], totalVolume:480},previous(480))).toContain("Существенных изменений");
  });
});
