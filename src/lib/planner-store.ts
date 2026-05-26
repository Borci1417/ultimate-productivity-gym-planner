"use client";

import { addDays, addMonths, addWeeks, format, isSameDay, parseISO } from "date-fns";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Category = "Gym" | "Sola" | "Sluzba" | "Side Projects" | "Domaca opravila";
export type TaskStatus = "done" | "undone";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";
export type CalendarView = "month" | "week" | "day";

export type PlannerTask = {
  id: string;
  userId?: string;
  title: string;
  category: Category;
  date: string;
  time: string;
  status: TaskStatus;
  priority: number;
  recurring: Recurrence;
  quick: boolean;
  important: boolean;
  notes: string;
  remind: boolean;
  createdAt: string;
  completedAt?: string;
};

export type PlannerUser = {
  id: string;
  name: string;
  password: string;
  createdAt: string;
};

export const categories: Record<
  Category,
  { label: string; color: string; soft: string; border: string; ring: string }
> = {
  Gym: {
    label: "Gym",
    color: "#ef4444",
    soft: "bg-red-500/15 text-red-100",
    border: "border-red-500/40",
    ring: "ring-red-500/30",
  },
  Sola: {
    label: "Sola",
    color: "#3b82f6",
    soft: "bg-blue-500/15 text-blue-100",
    border: "border-blue-500/40",
    ring: "ring-blue-500/30",
  },
  Sluzba: {
    label: "Sluzba",
    color: "#a855f7",
    soft: "bg-purple-500/15 text-purple-100",
    border: "border-purple-500/40",
    ring: "ring-purple-500/30",
  },
  "Side Projects": {
    label: "Side Projects",
    color: "#22c55e",
    soft: "bg-emerald-500/15 text-emerald-100",
    border: "border-emerald-500/40",
    ring: "ring-emerald-500/30",
  },
  "Domaca opravila": {
    label: "Domaca opravila",
    color: "#f97316",
    soft: "bg-orange-500/15 text-orange-100",
    border: "border-orange-500/40",
    ring: "ring-orange-500/30",
  },
};

export type Filters = {
  category: "all" | Category;
  date: string;
  priority: "all" | number;
  status: "all" | TaskStatus;
  flag: "all" | "quick" | "important";
};

type PlannerState = {
  users: PlannerUser[];
  currentUserId: string | null;
  tasks: PlannerTask[];
  activeDate: string;
  view: CalendarView;
  filters: Filters;
  theme: "dark" | "midnight";
  authToken: string;
  addTask: (task: Omit<PlannerTask, "id" | "createdAt">) => void;
  updateTask: (id: string, patch: Partial<PlannerTask>) => void;
  deleteTask: (id: string) => void;
  toggleDone: (id: string) => void;
  duplicateRecurring: (id: string) => void;
  moveTask: (id: string, date: string) => void;
  importTasks: (tasks: Omit<PlannerTask, "id" | "createdAt">[]) => void;
  setActiveDate: (date: string) => void;
  setView: (view: CalendarView) => void;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  clearFilters: () => void;
  toggleTheme: () => void;
  login: (name: string, password: string) => boolean;
  register: (name: string, password: string) => { ok: boolean; message: string };
  changePassword: (oldPassword: string, newPassword: string) => { ok: boolean; message: string };
  logout: () => void;
};

const today = format(new Date(), "yyyy-MM-dd");
const nextMonday = "2026-06-01";
const seededAt = "2026-05-26T00:00:00.000Z";
const borisUserId = "boris";

const defaultUsers: PlannerUser[] = [
  {
    id: borisUserId,
    name: "Boris",
    password: "boris",
    createdAt: seededAt,
  },
];

const borisGymRoutine = [
  {
    id: "boris-gym-push",
    title: "Boris gym: Push",
    date: nextMonday,
    time: "18:30",
    priority: 5,
    notes:
      "Prsa, rame, triceps. Bench press 4x6-8, shoulder press 3x8, incline dumbbell press 3x10, lateral raises 3x12, triceps pushdown 3x12.",
  },
  {
    id: "boris-gym-pull",
    title: "Boris gym: Pull",
    date: format(addDays(parseISO(nextMonday), 1), "yyyy-MM-dd"),
    time: "18:30",
    priority: 5,
    notes:
      "Hrbet, zadnja rama, biceps. Pull-ups ali lat pulldown 4x8, barbell row 4x8, seated row 3x10, face pulls 3x15, curls 3x12.",
  },
  {
    id: "boris-gym-legs",
    title: "Boris gym: Legs",
    date: format(addDays(parseISO(nextMonday), 2), "yyyy-MM-dd"),
    time: "18:30",
    priority: 5,
    notes: "Noge in core. Squat 4x6-8, Romanian deadlift 3x8, leg press 3x10, lunges 3x12, calves 4x12, plank 3 serije.",
  },
  {
    id: "boris-gym-back-chest",
    title: "Boris gym: Hrbet + prsa",
    date: format(addDays(parseISO(nextMonday), 3), "yyyy-MM-dd"),
    time: "18:30",
    priority: 4,
    notes:
      "Superset zgornji del. Incline bench 4x8, chest-supported row 4x8, cable fly 3x12, lat pulldown 3x10, push-ups do odpovedi.",
  },
  {
    id: "boris-gym-arms",
    title: "Boris gym: Roke",
    date: format(addDays(parseISO(nextMonday), 4), "yyyy-MM-dd"),
    time: "18:30",
    priority: 4,
    notes:
      "Biceps, triceps, podlakti. Close-grip bench 3x8, skull crushers 3x10, barbell curls 3x10, hammer curls 3x12, farmer carry 4 runde.",
  },
  {
    id: "boris-gym-legs-mobility",
    title: "Boris gym: Legs + mobility",
    date: format(addDays(parseISO(nextMonday), 5), "yyyy-MM-dd"),
    time: "11:00",
    priority: 3,
    notes: "Lazji spodnji del. Front squat 3x8, hamstring curl 3x12, split squat 3x10, hip mobility 10 min, lahek cardio 15 min.",
  },
  {
    id: "boris-gym-recovery",
    title: "Boris gym: Recovery",
    date: format(addDays(parseISO(nextMonday), 6), "yyyy-MM-dd"),
    time: "11:00",
    priority: 2,
    notes: "Pocitek, sprehod, raztezanje. 20-30 min lahkega gibanja, mobilnost kolkov/ramen in priprava plana za naslednji teden.",
  },
] satisfies Array<Pick<PlannerTask, "id" | "title" | "date" | "time" | "priority" | "notes">>;

const legacyBorisGymIds = [
  "boris-gym-push",
  "boris-gym-pull",
  "boris-gym-legs",
  "boris-gym-back-chest",
  "boris-gym-arms",
  "boris-gym-recovery",
  "boris-gym-legs-mobility",
];

const legacyBorisDailyStudyId = /^boris-study-\d{4}-\d{2}-\d{2}$/;

const borisStudyPlan = [
  ["2026-06-09", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 5.5, "DISKRETNA MATEMATIKA: snov + naloge (2.5 h); PODATKOVNE BAZE I: osnova/stare naloge (1.5 h); MATEMATIKA II: osnova (1 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: hiter pregled (0.5 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-10", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 5.5, "DISKRETNA MATEMATIKA: naloge (2.5 h); MATEMATIKA II: snov (2 h); VARNOST IN ZAŠČITA: pregled (1 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-11", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 5.5, "PODATKOVNE BAZE I: snov + naloge (2 h); DISKRETNA MATEMATIKA: ponavljanje (2 h); MATEMATIKA II: naloge (1 h); ORODJA ZA RAZVOJ APLIKACIJ: pregled (0.5 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-12", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 5.5, "DISKRETNA MATEMATIKA: težka poglavja (2.5 h); VARNOST IN ZAŠČITA: osnova (1.5 h); MATEMATIKA II: osnova (1 h); DINAMIČNE SPLETNE REŠITVE: minimum (0.5 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-13", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 5.5, "MATEMATIKA II: snov + naloge (2.5 h); PODATKOVNE BAZE I: naloge (1.5 h); DISKRETNA MATEMATIKA: ponavljanje (1 h); SISTEMI ODLOČANJA: minimum (0.5 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-14", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 7, "DISKRETNA MATEMATIKA: stare naloge (2.5 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: osnova (2 h); MATEMATIKA II: naloge (1.5 h); VARNOST IN ZAŠČITA: pregled (1 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-15", "Osnova + prioriteta DISKRETNA MATEMATIKA/MATEMATIKA II", 7, "DISKRETNA MATEMATIKA: ponavljanje (2 h); MATEMATIKA II: ponavljanje (2 h); PODATKOVNE BAZE I: ponavljanje (1 h); VARNOST IN ZAŠČITA: ponavljanje (1 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (1 h)", "Ne delaj lepih zapiskov; rešuj tipične naloge."],
  ["2026-06-16", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 5.5, "PODATKOVNE BAZE I: snov + naloge (2 h); DISKRETNA MATEMATIKA: naloge (2.5 h); MATEMATIKA II: ponavljanje (1 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-17", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 5.5, "DISKRETNA MATEMATIKA: snov + naloge (3 h); PODATKOVNE BAZE I: ponavljanje (1.5 h); VARNOST IN ZAŠČITA: pregled (1 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-18", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 5.5, "DISKRETNA MATEMATIKA: težka poglavja (3.5 h); PODATKOVNE BAZE I: stare naloge (1 h); MATEMATIKA II: osnova (1 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-19", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 5.5, "PODATKOVNE BAZE I: testno reševanje (2.5 h); DISKRETNA MATEMATIKA: ponavljanje napak (2 h); VARNOST IN ZAŠČITA: osnova (1 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-20", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 7, "DISKRETNA MATEMATIKA: testno reševanje (3 h); PODATKOVNE BAZE I: ponavljanje (2 h); MATEMATIKA II: naloge (1.5 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (0.5 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-21", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 7, "DISKRETNA MATEMATIKA: ponavljanje (2.5 h); PODATKOVNE BAZE I: simulacija/pregled (2 h); MATEMATIKA II: ponavljanje (1.5 h); VARNOST IN ZAŠČITA: pregled (1 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-22", "Finalno PODATKOVNE BAZE I/DISKRETNA MATEMATIKA", 5.5, "PODATKOVNE BAZE I: finalno ponavljanje (2 h); DISKRETNA MATEMATIKA: finalno ponavljanje (3 h); MATEMATIKA II: formule (0.5 h)", "DISKRETNA MATEMATIKA ima več časa kot PODATKOVNE BAZE I."],
  ["2026-06-23", "Izpit PODATKOVNE BAZE I + DISKRETNA MATEMATIKA", 2.5, "DISKRETNA MATEMATIKA: finalno ponavljanje po izpitu (2.5 h)", "Po izpitu samo DISKRETNA MATEMATIKA."],
  ["2026-06-24", "Izpit DISKRETNA MATEMATIKA + začetek VARNOST IN ZAŠČITA/MATEMATIKA II", 2.5, "VARNOST IN ZAŠČITA: lahek pregled (1.5 h); MATEMATIKA II: formule/osnova (1 h)", "Najprej počitek, nato lahek pregled."],
  ["2026-06-25", "VARNOST IN ZAŠČITA + vsak dan MATEMATIKA II", 5.5, "VARNOST IN ZAŠČITA: snov + naloge (3 h); MATEMATIKA II: naloge (2 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (0.5 h)", "MATEMATIKA II ne sme čakati na 30.6."],
  ["2026-06-26", "VARNOST IN ZAŠČITA + vsak dan MATEMATIKA II", 5.5, "VARNOST IN ZAŠČITA: stare naloge (3 h); MATEMATIKA II: snov (2 h); ORODJA ZA RAZVOJ APLIKACIJ: pregled (0.5 h)", "MATEMATIKA II ne sme čakati na 30.6."],
  ["2026-06-27", "VARNOST IN ZAŠČITA + vsak dan MATEMATIKA II", 7, "VARNOST IN ZAŠČITA: testno reševanje (3 h); MATEMATIKA II: naloge (2.5 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: osnova (1 h); DINAMIČNE SPLETNE REŠITVE: minimum (0.5 h)", "MATEMATIKA II ne sme čakati na 30.6."],
  ["2026-06-28", "VARNOST IN ZAŠČITA + vsak dan MATEMATIKA II", 7, "VARNOST IN ZAŠČITA: finalno ponavljanje (3 h); MATEMATIKA II: formule/naloge (2 h); SISTEMI ODLOČANJA: minimum (1 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (1 h)", "MATEMATIKA II ne sme čakati na 30.6."],
  ["2026-06-29", "Izpit VARNOST IN ZAŠČITA + MATEMATIKA II", 2.5, "MATEMATIKA II: lahek pregled + naloge (2.5 h)", "MATEMATIKA II ima težavnost 5."],
  ["2026-06-30", "Finalno MATEMATIKA II", 5.5, "MATEMATIKA II: intenzivno: stare naloge (4 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (1 h); DINAMIČNE SPLETNE REŠITVE: minimum (0.5 h)", "Brez širjenja snovi; samo izpitne naloge in napake."],
  ["2026-07-01", "Finalno MATEMATIKA II", 5.5, "MATEMATIKA II: finalno ponavljanje (4 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled (1 h); ORODJA ZA RAZVOJ APLIKACIJ: pregled (0.5 h)", "Brez širjenja snovi; samo izpitne naloge in napake."],
  ["2026-07-02", "Izpit MATEMATIKA II + julijski blok", 2.5, "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: osnova/naloge (1.5 h); DINAMIČNE SPLETNE REŠITVE: minimum (1 h)", "Začni blok 7.-10.7."],
  ["2026-07-03", "Blok 7.-10.7", 5.5, "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: snov + naloge (3 h); DINAMIČNE SPLETNE REŠITVE: minimum (1.5 h); ORODJA ZA RAZVOJ APLIKACIJ: pregled (1 h)", "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV je najtežji v bloku, zato ima največ časa."],
  ["2026-07-04", "Blok 7.-10.7", 7, "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: stare naloge (3 h); ORODJA ZA RAZVOJ APLIKACIJ: snov + naloge (2 h); SISTEMI ODLOČANJA: minimum (1 h); DINAMIČNE SPLETNE REŠITVE: ponavljanje (1 h)", "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV je najtežji v bloku, zato ima največ časa."],
  ["2026-07-05", "Blok 7.-10.7", 7, "ORODJA ZA RAZVOJ APLIKACIJ: stare naloge (3 h); SISTEMI ODLOČANJA: minimum (1.5 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: ponavljanje (1.5 h); DINAMIČNE SPLETNE REŠITVE: finalno (1 h)", "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV je najtežji v bloku, zato ima največ časa."],
  ["2026-07-06", "Blok 7.-10.7", 6, "DINAMIČNE SPLETNE REŠITVE: finalno ponavljanje (2.5 h); RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: pregled napak (2 h); ORODJA ZA RAZVOJ APLIKACIJ: ponavljanje (1 h); SISTEMI ODLOČANJA: pregled (0.5 h)", "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV je najtežji v bloku, zato ima največ časa."],
  ["2026-07-07", "Izpit DINAMIČNE SPLETNE REŠITVE + RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV", 2.5, "RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV: finalno ponavljanje (2.5 h)", "Po izpitu samo RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV."],
  ["2026-07-08", "Izpit RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV + ORODJA ZA RAZVOJ APLIKACIJ", 2.5, "ORODJA ZA RAZVOJ APLIKACIJ: finalno ponavljanje (2.5 h)", "Po izpitu samo ORODJA ZA RAZVOJ APLIKACIJ."],
  ["2026-07-09", "Izpit ORODJA ZA RAZVOJ APLIKACIJ + SISTEMI ODLOČANJA", 2.5, "SISTEMI ODLOČANJA: finalno ponavljanje (2.5 h)", "Po izpitu samo SISTEMI ODLOČANJA."],
  ["2026-07-10", "Izpit SISTEMI ODLOČANJA", 0, "", "Konec izpitnega bloka."],
] satisfies Array<[string, string, number, string, string]>;

const borisExamPlan = [
  ["PODATKOVNE BAZE I", "2026-06-23", "10:00", 3, "prvi izpit; ne sme pojesti časa DISKRETNA MATEMATIKA"],
  ["DISKRETNA MATEMATIKA", "2026-06-24", "10:00", 5, "najtežji in takoj po PODATKOVNE BAZE I"],
  ["VARNOST IN ZAŠČITA", "2026-06-29", "10:00", 4, "malo časa po prvih dveh"],
  ["MATEMATIKA II", "2026-07-02", "08:00", 5, "najtežji; mora biti začet pred 29.6"],
  ["DINAMIČNE SPLETNE REŠITVE", "2026-07-07", "11:00", 3, "minimum + stare naloge"],
  ["RAZVOJ IN GRADNJA INFORMACIJSKIH SISTEMOV", "2026-07-08", "15:00", 4, "težek predmet v bloku 4 dni zapored"],
  ["ORODJA ZA RAZVOJ APLIKACIJ", "2026-07-09", "15:00", 3, "srednja prioriteta"],
  ["SISTEMI ODLOČANJA", "2026-07-10", "08:00", 3, "minimum + ponavljanje"],
] satisfies Array<[string, string, string, number, string]>;

const borisGymTasks: PlannerTask[] = borisGymRoutine.map((task) => ({
  ...task,
  userId: borisUserId,
  category: "Gym",
  status: "undone",
  recurring: "weekly",
  quick: false,
  important: task.priority >= 4,
  remind: true,
  createdAt: seededAt,
}));

/*
const oldBorisStudyTasks: PlannerTask[] = borisStudyPlan.map(([date, focus, total, details, note], index) => ({
  id: `boris-study-${date}`,
  title: total > 0 ? `Učenje: ${focus} (${total} h)` : `Učenje: ${focus}`,
  category: "Sola",
  date,
  time: "09:00",
  status: "undone",
  priority: focus.includes("Izpit") || total >= 7 ? 5 : total >= 5.5 ? 4 : 3,
  recurring: "none",
  quick: false,
  important: focus.includes("Izpit") || total >= 5.5,
  notes: [details ? `Plan iz Excela: ${details}` : "", note ? `Opomba: ${note}` : ""].filter(Boolean).join(" "),
  remind: index < borisStudyPlan.length - 1,
  createdAt: seededAt,
}));

*/

const parseStudySegments = (details: string) =>
  details
    .split(";")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => {
      const match = segment.match(/^(.+?):\s*(.+?)\s*\(([\d.]+)\s*h\)$/);
      if (!match) return null;
      return {
        subject: match[1].trim(),
        work: match[2].trim(),
        hours: Number(match[3]),
      };
    })
    .filter((segment): segment is { subject: string; work: string; hours: number } => Boolean(segment));

const studyBlockTime = (dayIndex: number, itemIndex: number, previousHours: number) => {
  const startHour = dayIndex % 7 === 5 || dayIndex % 7 === 6 ? 10 : 9;
  const minutes = startHour * 60 + Math.round(previousHours * 60) + itemIndex * 10;
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const borisStudyTasks: PlannerTask[] = borisStudyPlan.flatMap(([date, focus, total, details, note], dayIndex) => {
  let previousHours = 0;
  return parseStudySegments(details).map((segment, itemIndex) => {
    const time = studyBlockTime(dayIndex, itemIndex, previousHours);
    previousHours += segment.hours;
    return {
      id: `boris-study-${date}-${itemIndex + 1}-${segment.subject.toLowerCase().replaceAll(" ", "-")}`,
      userId: borisUserId,
      title: `${segment.subject}: ${segment.work} (${segment.hours} h)`,
      category: "Sola",
      date,
      time,
      status: "undone",
      priority: focus.includes("Izpit") || segment.hours >= 3 ? 5 : segment.hours >= 1.5 ? 4 : 3,
      recurring: "none",
      quick: segment.hours <= 0.5,
      important: focus.includes("Izpit") || segment.hours >= 2,
      notes: [`Fokus dneva: ${focus}.`, `Skupaj planirano: ${total} h.`, note ? `Opomba: ${note}` : ""]
        .filter(Boolean)
        .join(" "),
      remind: true,
      createdAt: seededAt,
    };
  });
});

const borisExamTasks: PlannerTask[] = borisExamPlan.map(([subject, date, time, priority, note]) => ({
  id: `boris-exam-${date}-${subject.toLowerCase().replaceAll(" ", "-")}`,
  userId: borisUserId,
  title: `IZPIT: ${subject}`,
  category: "Sola",
  date,
  time,
  status: "undone",
  priority,
  recurring: "none",
  quick: false,
  important: true,
  notes: `Iz Excel plana. Strategija: ${note}`,
  remind: true,
  createdAt: seededAt,
}));

const seedTasks: PlannerTask[] = [
  ...borisGymTasks,
  ...borisStudyTasks,
  ...borisExamTasks,
  {
    id: "seed-gym",
    userId: borisUserId,
    title: "Push day: prsa, rame, triceps",
    category: "Gym",
    date: today,
    time: "18:30",
    status: "undone",
    priority: 5,
    recurring: "weekly",
    quick: false,
    important: true,
    notes: "Ogrevanje 10 min, potem progresivne serije.",
    remind: true,
    createdAt: seededAt,
  },
  {
    id: "seed-sola",
    userId: borisUserId,
    title: "Oddaj nalogo iz matematike",
    category: "Sola",
    date: today,
    time: "21:00",
    status: "undone",
    priority: 4,
    recurring: "none",
    quick: false,
    important: true,
    notes: "Preveri se zadnjo stran PDF-ja.",
    remind: true,
    createdAt: seededAt,
  },
  {
    id: "seed-side",
    userId: borisUserId,
    title: "30 min coding sprint za app",
    category: "Side Projects",
    date: format(addDays(new Date(), 1), "yyyy-MM-dd"),
    time: "19:00",
    status: "done",
    priority: 3,
    recurring: "daily",
    quick: true,
    important: false,
    notes: "Samo ena funkcija, brez overengineeringa.",
    remind: false,
    createdAt: seededAt,
    completedAt: seededAt,
  },
];

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const nextRecurringDate = (date: string, recurring: Recurrence) => {
  const parsed = parseISO(date);
  if (recurring === "daily") return format(addDays(parsed, 1), "yyyy-MM-dd");
  if (recurring === "weekly") return format(addWeeks(parsed, 1), "yyyy-MM-dd");
  if (recurring === "monthly") return format(addMonths(parsed, 1), "yyyy-MM-dd");
  return date;
};

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set, get) => ({
      users: defaultUsers,
      currentUserId: null,
      tasks: seedTasks,
      activeDate: today,
      view: "month",
      filters: {
        category: "all",
        date: "",
        priority: "all",
        status: "all",
        flag: "all",
      },
      theme: "dark",
      authToken: "boris.jwt.local-session",
      addTask: (task) =>
        set((state) => ({
          tasks: [
            {
              ...task,
              userId: state.currentUserId ?? borisUserId,
              id: makeId(),
              createdAt: new Date().toISOString(),
            },
            ...state.tasks,
          ],
        })),
      updateTask: (id, patch) =>
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
        })),
      deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
      toggleDone: (id) => {
        const task = get().tasks.find((item) => item.id === id);
        set((state) => ({
          tasks: state.tasks.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: item.status === "done" ? "undone" : "done",
                  completedAt: item.status === "done" ? undefined : new Date().toISOString(),
                }
              : item,
          ),
        }));
        if (task?.recurring && task.recurring !== "none" && task.status === "undone") {
          get().duplicateRecurring(id);
        }
      },
      duplicateRecurring: (id) => {
        const task = get().tasks.find((item) => item.id === id);
        if (!task || task.recurring === "none") return;
        const nextDate = nextRecurringDate(task.date, task.recurring);
        const exists = get().tasks.some(
          (item) => item.title === task.title && item.date === nextDate && item.category === task.category,
        );
        if (exists) return;
        get().addTask({
          ...task,
          date: nextDate,
          status: "undone",
          completedAt: undefined,
        });
      },
      moveTask: (id, date) =>
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? { ...task, date } : task)),
          activeDate: date,
        })),
      importTasks: (tasks) =>
        set((state) => ({
          tasks: [
            ...tasks.map((task) => ({
              ...task,
              userId: state.currentUserId ?? borisUserId,
              id: makeId(),
              createdAt: new Date().toISOString(),
            })),
            ...state.tasks,
          ],
        })),
      setActiveDate: (date) => set({ activeDate: date }),
      setView: (view) => set({ view }),
      setFilter: (key, value) =>
        set((state) => ({
          filters: { ...state.filters, [key]: value },
        })),
      clearFilters: () =>
        set({
          filters: {
            category: "all",
            date: "",
            priority: "all",
            status: "all",
            flag: "all",
          },
        }),
      toggleTheme: () => set((state) => ({ theme: state.theme === "dark" ? "midnight" : "dark" })),
      login: (name, password) => {
        const normalized = name.trim().toLowerCase();
        const user = get().users.find(
          (item) => item.name.toLowerCase() === normalized || item.id.toLowerCase() === normalized,
        );
        if (!user || user.password !== password) return false;
        set({ currentUserId: user.id, authToken: `${user.id}.jwt.local-session` });
        return true;
      },
      register: (name, password) => {
        const trimmedName = name.trim();
        if (trimmedName.length < 2) return { ok: false, message: "Ime mora imeti vsaj 2 znaka." };
        if (password.length < 4) return { ok: false, message: "Geslo mora imeti vsaj 4 znake." };
        const id = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || makeId();
        const exists = get().users.some(
          (user) => user.id === id || user.name.toLowerCase() === trimmedName.toLowerCase(),
        );
        if (exists) return { ok: false, message: "Uporabnik s tem imenom ze obstaja." };
        set((state) => ({
          users: [...state.users, { id, name: trimmedName, password, createdAt: new Date().toISOString() }],
          currentUserId: id,
          authToken: `${id}.jwt.local-session`,
        }));
        return { ok: true, message: "Registracija uspela." };
      },
      changePassword: (oldPassword, newPassword) => {
        const currentUserId = get().currentUserId;
        if (!currentUserId) return { ok: false, message: "Najprej se prijavi." };
        if (newPassword.length < 4) return { ok: false, message: "Novo geslo mora imeti vsaj 4 znake." };
        const user = get().users.find((item) => item.id === currentUserId);
        if (!user || user.password !== oldPassword) return { ok: false, message: "Staro geslo ni pravilno." };
        set((state) => ({
          users: state.users.map((item) => (item.id === currentUserId ? { ...item, password: newPassword } : item)),
        }));
        return { ok: true, message: "Geslo je spremenjeno." };
      },
      logout: () => set({ currentUserId: null, authToken: "" }),
    }),
    {
      name: "ultimate-planner-store",
      merge: (persisted, current) => {
        const persistedState = persisted as Partial<PlannerState>;
        const persistedUsers = persistedState.users ?? [];
        const users = [
          ...persistedUsers,
          ...defaultUsers.filter((defaultUser) => !persistedUsers.some((user) => user.id === defaultUser.id)),
        ];
        const persistedTasks = (persistedState.tasks ?? []).filter(
          (task) => !legacyBorisGymIds.includes(task.id) && !legacyBorisDailyStudyId.test(task.id),
        ).map((task) => ({ ...task, userId: task.userId ?? borisUserId }));
        const existingIds = new Set(persistedTasks.map((task) => task.id));
        return {
          ...current,
          ...persistedState,
          users,
          currentUserId: persistedState.currentUserId ?? null,
          authToken: persistedState.authToken ?? "",
          tasks: [...seedTasks.filter((task) => !existingIds.has(task.id)), ...persistedTasks],
        };
      },
      partialize: (state) => ({
        users: state.users,
        currentUserId: state.currentUserId,
        tasks: state.tasks,
        activeDate: state.activeDate,
        view: state.view,
        filters: state.filters,
        theme: state.theme,
        authToken: state.authToken,
      }),
    },
  ),
);

export const filterTasks = (tasks: PlannerTask[], filters: Filters) =>
  tasks.filter((task) => {
    if (filters.category !== "all" && task.category !== filters.category) return false;
    if (filters.date && !isSameDay(parseISO(task.date), parseISO(filters.date))) return false;
    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.status !== "all" && task.status !== filters.status) return false;
    if (filters.flag === "quick" && !task.quick) return false;
    if (filters.flag === "important" && !task.important) return false;
    return true;
  });
