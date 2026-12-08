// Форма отправки тренировки ученика с несколькими упражнениями.
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type ExerciseDraft = { name: string; weight: string; reps: string };

const emptyExercise = (): ExerciseDraft => ({ name: "", weight: "", reps: "" });

export default function BasicWorkoutForm() {
  const [, navigate] = useLocation();
  const { data: workouts } = trpc.trainee.listWorkouts.useQuery({ limit: 10 });
  const [title, setTitle] = useState("Тренировка");
  const [wellness, setWellness] = useState("7");
  const [sleepHours, setSleepHours] = useState("7");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<ExerciseDraft[]>([
    { name: "Жим лёжа", weight: "60", reps: "8" },
  ]);

  const submit = trpc.trainee.submitWorkout.useMutation({
    onSuccess: (result) => {
      toast.success("Тренировка отправлена");
      navigate(`/workout/${result.workout.id}`);
    },
    onError: (error) => toast.error(error.message),
  });

  const updateExercise = (index: number, field: keyof ExerciseDraft, value: string) => {
    setExercises((current) => current.map((exercise, i) => i === index ? { ...exercise, [field]: value } : exercise));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedTitle = title.trim();
    const wellnessValue = Number(wellness);
    const sleepValue = Number(sleepHours);
    const durationValue = Number(durationMinutes);
    if (!normalizedTitle || !exercises.length || exercises.some((exercise) => !exercise.name.trim())) {
      toast.error("Укажите название тренировки и названия всех упражнений");
      return;
    }
    if (![wellnessValue, sleepValue, durationValue].every(Number.isFinite)) {
      toast.error("Проверьте числовые поля тренировки");
      return;
    }
    if (wellnessValue < 1 || wellnessValue > 10 || sleepValue < 0 || sleepValue > 24) {
      toast.error("Самочувствие должно быть от 1 до 10, сон — от 0 до 24 часов");
      return;
    }
    if (!Number.isInteger(durationValue) || durationValue < 1 || durationValue > 1440) {
      toast.error("Длительность должна быть целым числом от 1 до 1440 минут");
      return;
    }
    const normalizedExercises = exercises.map((exercise) => ({
      name: exercise.name.trim(),
      sets: [{ set: 1, weight: Number(exercise.weight), reps: Number(exercise.reps) }],
    }));
    if (normalizedExercises.some((exercise) => !Number.isFinite(exercise.sets[0].weight) || !Number.isFinite(exercise.sets[0].reps))) {
      toast.error("Проверьте вес и количество повторений во всех упражнениях");
      return;
    }
    if (normalizedExercises.some((exercise) => {
      const set = exercise.sets[0];
      return set.weight < 0 || set.weight > 2000 || !Number.isInteger(set.reps) || set.reps < 1 || set.reps > 1000;
    })) {
      toast.error("Вес должен быть от 0 до 2000 кг, повторения — целым числом от 1 до 1000");
      return;
    }
    submit.mutate({
      title: normalizedTitle,
      wellness: wellnessValue,
      sleepHours: sleepValue,
      durationMinutes: durationValue,
      notes: notes.trim() || undefined,
      exercises: normalizedExercises,
    });
  };

  return <AppLayout title="Отправить тренировку" subtitle="Заполните показатели и всю выполненную программу">
    <div className="mx-auto max-w-2xl space-y-5">
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border p-5">
      <div className="space-y-2"><Label htmlFor="title">Название</Label><Input id="title" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} required /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2"><Label htmlFor="wellness">Самочувствие (1–10)</Label><Input id="wellness" type="number" min="1" max="10" value={wellness} onChange={e => setWellness(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="sleep">Сон, часов</Label><Input id="sleep" type="number" min="0" max="24" step="0.1" value={sleepHours} onChange={e => setSleepHours(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="duration">Длительность, мин</Label><Input id="duration" type="number" min="1" max="1440" value={durationMinutes} onChange={e => setDurationMinutes(e.target.value)} required /></div>
      </div>
      <div className="space-y-4 rounded-xl bg-muted/50 p-4">
        <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Выполненная программа</h2><Button type="button" variant="outline" size="sm" onClick={() => setExercises((current) => [...current, emptyExercise()])}>Добавить упражнение</Button></div>
        {exercises.map((exercise, index) => <div key={index} className="space-y-3 rounded-lg border bg-background p-4">
          <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">Упражнение {index + 1}</p>{exercises.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setExercises((current) => current.filter((_, i) => i !== index))}>Удалить</Button>}</div>
          <div className="space-y-2"><Label htmlFor={`exercise-${index}`}>Название</Label><Input id={`exercise-${index}`} value={exercise.name} onChange={e => updateExercise(index, "name", e.target.value)} maxLength={120} required /></div>
          <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor={`weight-${index}`}>Вес, кг</Label><Input id={`weight-${index}`} type="number" min="0" max="2000" step="0.1" value={exercise.weight} onChange={e => updateExercise(index, "weight", e.target.value)} required /></div><div className="space-y-2"><Label htmlFor={`reps-${index}`}>Повторения</Label><Input id={`reps-${index}`} type="number" min="1" max="1000" step="1" value={exercise.reps} onChange={e => updateExercise(index, "reps", e.target.value)} required /></div></div>
        </div>)}
      </div>
      <div className="space-y-2"><Label htmlFor="notes">Сообщение тренеру</Label><Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} maxLength={5000} placeholder="Необязательное описание тренировки" /></div>
      <Button type="submit" className="w-full" disabled={submit.isPending}>{submit.isPending ? "Отправка…" : "Отправить тренировку"}</Button>
    </form>
    {workouts?.length ? <section className="space-y-3"><h2 className="text-base font-semibold">Мои последние тренировки</h2>{workouts.map(({ workout }) => <Link key={workout.id} href={`/workout/${workout.id}`} className="block rounded-xl border p-4 transition hover:shadow-md"><p className="font-semibold">{workout.title}</p><p className="text-sm text-muted-foreground">{new Date(workout.workoutDate).toLocaleDateString("ru-RU")} · Открыть алгоритмический вывод →</p></Link>)}</section> : null}
    </div>
  </AppLayout>;
}
