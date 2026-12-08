// Подробная карточка тренировки с алгоритмическим выводом и сообщением ученика.
import { Link, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuthContext } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function WorkoutDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthContext();
  const backHref = user?.role === "coach" ? "/coach/dashboard" : "/trainee/workout/new";
  const workoutId = Number(id);
  const { data, isLoading, error } = trpc.trainee.getWorkout.useQuery(
    { workoutId },
    { enabled: Number.isInteger(workoutId) && workoutId > 0 }
  );

  if (isLoading) return <AppLayout title="Тренировка"><Skeleton className="mx-auto h-96 max-w-2xl rounded-xl" /></AppLayout>;
  if (error || !data) return <AppLayout title="Тренировка"><div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Тренировка не найдена или недоступна.</div></AppLayout>;

  let exercises: Array<{ name: string; sets?: Array<{ weight: number; reps: number; isWarmup?: boolean }> }> = [];
  try { exercises = JSON.parse(data.workout.exercises); } catch { exercises = []; }

  return <AppLayout title={data.workout.title} subtitle={`Дата: ${new Date(data.workout.workoutDate).toLocaleDateString("ru-RU")}`}>
    <div className="mx-auto max-w-3xl space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader><CardTitle>Алгоритмический вывод</CardTitle></CardHeader>
        <CardContent><p className="leading-7">{data.workout.analysisSummary || "Вывод для этой записи ещё формируется."}</p></CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Самочувствие</p><p className="text-xl font-semibold">{data.workout.wellness}/10</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Сон</p><p className="text-xl font-semibold">{data.workout.sleepHours} ч</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Длительность</p><p className="text-xl font-semibold">{data.workout.durationMinutes ?? "—"} мин</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Тоннаж</p><p className="text-xl font-semibold">{data.workout.totalVolume}</p></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>Выполненная программа</CardTitle></CardHeader><CardContent className="space-y-3">
        {exercises.map((exercise, index) => <div key={`${exercise.name}-${index}`} className="rounded-lg border p-3"><p className="font-medium">{exercise.name}</p><p className="text-sm text-muted-foreground">{(exercise.sets || []).map((set) => `${set.weight} кг × ${set.reps}${set.isWarmup ? " (разминка)" : ""}`).join("; ")}</p></div>)}
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Сообщение подопечного</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm">{data.workout.notes || "Сообщение не добавлено."}</p></CardContent></Card>
      <p className="text-sm text-muted-foreground">Комментарии тренера к тренировке будут добавлены в следующем этапе.</p>
      <Link href={backHref} className="text-sm text-primary underline">Вернуться назад</Link>
    </div>
  </AppLayout>;
}
