// Форма отправки тренировки ученика с несколькими упражнениями и подходами.
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type SetDraft = { weight: string; reps: string; isWarmup: boolean };
type ExerciseDraft = { name: string; sets: SetDraft[] };

const emptySet = (): SetDraft => ({ weight: "", reps: "", isWarmup: false });
const defaultSet = (): SetDraft => ({ weight: "60", reps: "8", isWarmup: false });
const emptyExercise = (): ExerciseDraft => ({ name: "", sets: [emptySet()] });

export default function BasicWorkoutForm() {
  const [, navigate] = useLocation();
  const { data: workouts } = trpc.trainee.listWorkouts.useQuery({ limit: 10 });
  const [title, setTitle] = useState("Тренировка");
  const [wellness, setWellness] = useState("7");
  const [sleepHours, setSleepHours] = useState("7");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [bodyWeight, setBodyWeight] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<ExerciseDraft[]>([
    { name: "Жим лёжа", sets: [defaultSet()] },
  ]);

  const submit = trpc.trainee.submitWorkout.useMutation({
    onSuccess: (result) => {
      toast.success("Тренировка отправлена");
      navigate(`/workout/${result.workout.id}`);
    },
    onError: (error) => toast.error(error.message),
  });

  const updateExerciseName = (exerciseIndex: number, name: string) => {
    setExercises((current) => current.map((exercise, index) => index === exerciseIndex ? { ...exercise, name } : exercise));
  };

  const updateSet = (exerciseIndex: number, setIndex: number, patch: Partial<SetDraft>) => {
    setExercises((current) => current.map((exercise, index) => index !== exerciseIndex ? exercise : {
      ...exercise,
      sets: exercise.sets.map((set, currentSetIndex) => currentSetIndex === setIndex ? { ...set, ...patch } : set),
    }));
  };

  const addSet = (exerciseIndex: number) => {
    setExercises((current) => current.map((exercise, index) => index === exerciseIndex ? { ...exercise, sets: [...exercise.sets, emptySet()] } : exercise));
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    setExercises((current) => current.map((exercise, index) => index === exerciseIndex ? { ...exercise, sets: exercise.sets.filter((_, currentSetIndex) => currentSetIndex !== setIndex) } : exercise));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedTitle = title.trim();
    const wellnessValue = Number(wellness);
    const sleepValue = Number(sleepHours);
    const durationValue = Number(durationMinutes);
    const bodyWeightValue = bodyWeight.trim() ? Number(bodyWeight) : undefined;
    if (!normalizedTitle || !exercises.length || exercises.some((exercise) => !exercise.name.trim() || !exercise.sets.length)) {
      toast.error("Укажите название тренировки, упражнения и хотя бы один подход для каждого упражнения");
      return;
    }
    if (![wellnessValue, sleepValue, durationValue].every(Number.isFinite)) {
      toast.error("Проверьте числовые поля тренировки");
      return;
    }
    if (bodyWeightValue !== undefined && (!Number.isFinite(bodyWeightValue) || bodyWeightValue < 20 || bodyWeightValue > 500)) {
      toast.error("Вес тела должен быть от 20 до 500 кг");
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
      sets: exercise.sets.map((set, index) => ({
        set: index + 1,
        weight: Number(set.weight),
        reps: Number(set.reps),
        isWarmup: set.isWarmup,
      })),
    }));
    const allSets = normalizedExercises.flatMap((exercise) => exercise.sets);
    if (allSets.some((set) => !Number.isFinite(set.weight) || !Number.isFinite(set.reps))) {
      toast.error("Проверьте вес и количество повторений во всех подходах");
      return;
    }
    if (allSets.some((set) => set.weight < 0 || set.weight > 2000 || !Number.isInteger(set.reps) || set.reps < 1 || set.reps > 1000)) {
      toast.error("Вес должен быть от 0 до 2000 кг, повторения — целым числом от 1 до 1000");
      return;
    }
    submit.mutate({
      title: normalizedTitle,
      wellness: wellnessValue,
      sleepHours: sleepValue,
      durationMinutes: durationValue,
      bodyWeight: bodyWeightValue,
      notes: notes.trim() || undefined,
      exercises: normalizedExercises,
    });
  };

  return <AppLayout title="Отправить тренировку" subtitle="Заполните показатели и всю выполненную программу">
    <div className="mx-auto max-w-2xl space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border p-5">
        <div className="space-y-2"><Label htmlFor="title">Название</Label><Input id="title" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} required /></div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-2"><Label htmlFor="wellness">Самочувствие (1–10)</Label><Input id="wellness" type="number" min="1" max="10" value={wellness} onChange={e => setWellness(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="sleep">Сон, часов</Label><Input id="sleep" type="number" min="0" max="24" step="0.1" value={sleepHours} onChange={e => setSleepHours(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="duration">Длительность, мин</Label><Input id="duration" type="number" min="1" max="1440" value={durationMinutes} onChange={e => setDurationMinutes(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="bodyWeight">Вес тела, кг</Label><Input id="bodyWeight" type="number" min="20" max="500" step="0.1" value={bodyWeight} onChange={e => setBodyWeight(e.target.value)} placeholder="Необязательно" /></div>
        </div>
        <div className="space-y-4 rounded-xl bg-muted/50 p-4">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Выполненная программа</h2><Button type="button" variant="outline" size="sm" onClick={() => setExercises((current) => [...current, emptyExercise()])}>Добавить упражнение</Button></div>
          {exercises.map((exercise, exerciseIndex) => <div key={exerciseIndex} className="space-y-3 rounded-lg border bg-background p-4">
            <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">Упражнение {exerciseIndex + 1}</p>{exercises.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setExercises((current) => current.filter((_, index) => index !== exerciseIndex))}>Удалить</Button>}</div>
            <div className="space-y-2"><Label htmlFor={`exercise-${exerciseIndex}`}>Название</Label><Input id={`exercise-${exerciseIndex}`} value={exercise.name} onChange={e => updateExerciseName(exerciseIndex, e.target.value)} maxLength={120} required /></div>
            <div className="space-y-3"><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">Подходы</p><Button type="button" variant="outline" size="sm" onClick={() => addSet(exerciseIndex)}>Добавить подход</Button></div>
              {exercise.sets.map((set, setIndex) => <div key={setIndex} className="rounded-md border p-3"><div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Подход {setIndex + 1}</p>{exercise.sets.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => removeSet(exerciseIndex, setIndex)}>Удалить</Button>}</div><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor={`weight-${exerciseIndex}-${setIndex}`}>Вес, кг</Label><Input id={`weight-${exerciseIndex}-${setIndex}`} type="number" min="0" max="2000" step="0.1" value={set.weight} onChange={e => updateSet(exerciseIndex, setIndex, { weight: e.target.value })} required /></div><div className="space-y-2"><Label htmlFor={`reps-${exerciseIndex}-${setIndex}`}>Повторения</Label><Input id={`reps-${exerciseIndex}-${setIndex}`} type="number" min="1" max="1000" step="1" value={set.reps} onChange={e => updateSet(exerciseIndex, setIndex, { reps: e.target.value })} required /></div></div><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={set.isWarmup} onChange={e => updateSet(exerciseIndex, setIndex, { isWarmup: e.target.checked })} /> Разминочный подход</label></div>)}
            </div>
          </div>)}
        </div>
        <div className="space-y-2"><Label htmlFor="notes">Сообщение тренеру</Label><Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} maxLength={5000} placeholder="Необязательное описание тренировки" /></div>
        <Button type="submit" className="w-full" disabled={submit.isPending}>{submit.isPending ? "Отправка…" : "Отправить тренировку"}</Button>
      </form>
      {workouts?.length ? <section className="space-y-3"><h2 className="text-base font-semibold">Мои последние тренировки</h2>{workouts.map(({ workout }) => <Link key={workout.id} href={`/workout/${workout.id}`} className="block rounded-xl border p-4 transition hover:shadow-md"><p className="font-semibold">{workout.title}</p><p className="text-sm text-muted-foreground">{new Date(workout.workoutDate).toLocaleDateString("ru-RU")} · Открыть алгоритмический вывод →</p></Link>)}</section> : null}
    </div>
  </AppLayout>;
}
