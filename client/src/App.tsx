// Корневой модуль клиентской части приложения LiftGuard.
// Ниже находится реализация этого модуля; названия функций и типов показывают его связи с остальной системой.

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Redirect } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider, useAuthContext } from "./contexts/AuthContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BasicWorkoutForm from "./pages/BasicWorkoutForm";
import BasicCoachDashboard from "./pages/BasicCoachDashboard";
import WorkoutDetails from "./pages/WorkoutDetails";
import type { ReactNode } from "react";

function RequireAuth({ children, roles }: { children: ReactNode; roles?: Array<"coach" | "trainee" | "admin"> }) {
  const { user, loading } = useAuthContext();
  if (loading) return null;
  if (!user) return <Redirect to="/login" />;
  if (roles && !roles.includes(user.role)) return <Redirect to={user.role === "coach" || user.role === "admin" ? "/coach/dashboard" : "/trainee/workout/new"} />;
  return <>{children}</>;
}
function HomeRedirect() { const { user, isCoach } = useAuthContext(); if (!user) return <Landing />; return <Redirect to={isCoach ? "/coach/dashboard" : "/trainee/workout/new"} />; }
function Router() { return <Switch><Route path="/" component={HomeRedirect} /><Route path="/login" component={Login} /><Route path="/register" component={Register} /><Route path="/coach" component={() => <Redirect to="/coach/dashboard" />} /><Route path="/coach/dashboard" component={() => <RequireAuth roles={["coach", "admin"]}><BasicCoachDashboard /></RequireAuth>} /><Route path="/trainee" component={() => <Redirect to="/trainee/workout/new" />} /><Route path="/trainee/dashboard" component={() => <Redirect to="/trainee/workout/new" />} /><Route path="/trainee/workout/new" component={() => <RequireAuth roles={["trainee", "admin"]}><BasicWorkoutForm /></RequireAuth>} /><Route path="/workout/:id" component={() => <RequireAuth><WorkoutDetails /></RequireAuth>} /><Route path="/404" component={NotFound} /><Route component={NotFound} /></Switch>; }
export default function App() { return <ErrorBoundary><ThemeProvider defaultTheme="light" switchable><AuthProvider><TooltipProvider><Toaster position="top-right" richColors /><Router /></TooltipProvider></AuthProvider></ThemeProvider></ErrorBoundary>; }
