"use client";

import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parse,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { sl } from "date-fns/locale";
import { AnimatePresence, motion } from "framer-motion";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  FileUp,
  Moon,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import Papa from "papaparse";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";
import * as XLSX from "xlsx";

import {
  Category,
  PlannerTask,
  Recurrence,
  TaskStatus,
  categories,
  filterTasks,
  usePlannerStore,
} from "@/lib/planner-store";

type TaskDraft = Omit<PlannerTask, "id" | "createdAt">;
type ImportRow = Record<string, string | number | boolean | null | undefined>;

const categoryList = Object.keys(categories) as Category[];
const weekStartsOn = 1 as const;
const gymRoutineSplit = [
  {
    name: "Push",
    focus: "Prsa, rame, triceps",
    notes: "Bench press 4x6-8, shoulder press 3x8, incline dumbbell press 3x10, lateral raises 3x12, triceps pushdown 3x12.",
  },
  {
    name: "Pull",
    focus: "Hrbet, zadnja rama, biceps",
    notes: "Pull-ups ali lat pulldown 4x8, barbell row 4x8, seated row 3x10, face pulls 3x15, curls 3x12.",
  },
  {
    name: "Legs",
    focus: "Noge in core",
    notes: "Squat 4x6-8, Romanian deadlift 3x8, leg press 3x10, lunges 3x12, calves 4x12, plank 3 serije.",
  },
  {
    name: "Hrbet + prsa",
    focus: "Superset zgornji del",
    notes: "Incline bench 4x8, chest-supported row 4x8, cable fly 3x12, lat pulldown 3x10, push-ups do odpovedi.",
  },
  {
    name: "Roke",
    focus: "Biceps, triceps, podlakti",
    notes: "Close-grip bench 3x8, skull crushers 3x10, barbell curls 3x10, hammer curls 3x12, farmer carry 4 runde.",
  },
  {
    name: "Legs + mobility",
    focus: "Lazji spodnji del",
    notes: "Front squat 3x8, hamstring curl 3x12, split squat 3x10, hip mobility 10 min, lahek cardio 15 min.",
  },
];

const emptyDraft = (date = format(new Date(), "yyyy-MM-dd")): TaskDraft => ({
  title: "",
  category: "Gym",
  date,
  time: "18:00",
  status: "undone",
  priority: 3,
  recurring: "none",
  quick: false,
  important: false,
  notes: "",
  remind: false,
  completedAt: undefined,
});

const normalizeCategory = (value: unknown): Category => {
  const raw = String(value ?? "").toLowerCase().trim();
  if (["sola", "šola", "school"].includes(raw)) return "Sola";
  if (["sluzba", "služba", "work", "job"].includes(raw)) return "Sluzba";
  if (["side projects", "side", "projects", "projekt"].includes(raw)) return "Side Projects";
  if (["domaca opravila", "domača opravila", "home", "chore"].includes(raw)) return "Domaca opravila";
  if (raw === "gym" || raw === "fitnes") return "Gym";
  return "Gym";
};

const normalizeDate = (value: unknown) => {
  if (value instanceof Date) return format(value, "yyyy-MM-dd");
  const raw = String(value ?? "").trim();
  if (!raw) return format(new Date(), "yyyy-MM-dd");
  const formats = ["yyyy-MM-dd", "dd.MM.yyyy", "d.M.yyyy", "MM/dd/yyyy", "dd/MM/yyyy"];
  for (const pattern of formats) {
    const parsed = parse(raw, pattern, new Date());
    if (!Number.isNaN(parsed.getTime())) return format(parsed, "yyyy-MM-dd");
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? format(new Date(), "yyyy-MM-dd") : format(parsed, "yyyy-MM-dd");
};

const getValue = (row: ImportRow, keys: string[]) => {
  const found = Object.keys(row).find((key) => keys.includes(key.toLowerCase().trim()));
  return found ? row[found] : "";
};

const createGymRoutineTasks = (mode: "daily" | "weekly", startDate: string): TaskDraft[] => {
  const parsedStart = parseISO(startDate);
  const start = mode === "weekly" ? startOfWeek(parsedStart, { weekStartsOn }) : parsedStart;
  const routine =
    mode === "daily"
      ? gymRoutineSplit
      : [
          ...gymRoutineSplit,
          {
            name: "Recovery",
            focus: "Pocitek, sprehod, raztezanje",
            notes: "20-30 min lahkega gibanja, mobilnost kolkov/ramen in priprava plana za naslednji teden.",
          },
        ];

  return routine.map((item, index) => ({
    title: `${mode === "daily" ? "Dnevni" : "Tedenski"} gym: ${item.name}`,
    category: "Gym",
    date: format(addDays(start, index), "yyyy-MM-dd"),
    time: mode === "daily" ? "18:00" : index === 6 ? "11:00" : "18:30",
    status: "undone",
    priority: index === 6 ? 2 : 4,
    recurring: mode === "weekly" ? "weekly" : "none",
    quick: false,
    important: index !== 6,
    notes: `${item.focus}. ${item.notes}`,
    remind: true,
    completedAt: undefined,
  }));
};

export default function Home() {
  const {
    users,
    currentUserId,
    tasks,
    activeDate,
    view,
    filters,
    theme,
    authToken,
    addTask,
    updateTask,
    deleteTask,
    toggleDone,
    moveTask,
    importTasks,
    setActiveDate,
    setView,
    setFilter,
    clearFilters,
    toggleTheme,
    logout,
  } = usePlannerStore();

  const [draft, setDraft] = useState<TaskDraft>(emptyDraft(activeDate));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationReady, setNotificationReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const activeDay = useMemo(() => parseISO(activeDate), [activeDate]);
  const currentUser = users.find((user) => user.id === currentUserId) ?? null;
  const userTasks = useMemo(
    () => tasks.filter((task) => task.userId === currentUserId || (!task.userId && currentUserId === "boris")),
    [currentUserId, tasks],
  );
  const filteredTasks = useMemo(() => {
    const byFilter = filterTasks(userTasks, filters);
    if (!search.trim()) return byFilter;
    const term = search.toLowerCase();
    return byFilter.filter(
      (task) =>
        task.title.toLowerCase().includes(term) ||
        task.notes.toLowerCase().includes(term) ||
        categories[task.category].label.toLowerCase().includes(term),
    );
  }, [filters, search, userTasks]);

  const selectedTasks = filteredTasks
    .filter((task) => isSameDay(parseISO(task.date), activeDay))
    .sort((a, b) => `${a.time} ${a.title}`.localeCompare(`${b.time} ${b.title}`));

  const stats = useMemo(() => {
    const done = userTasks.filter((task) => task.status === "done").length;
    const total = userTasks.length || 1;
    const importantOpen = userTasks.filter((task) => task.important && task.status === "undone").length;
    const gymThisMonth = userTasks.filter(
      (task) => task.category === "Gym" && isSameMonth(parseISO(task.date), activeDay),
    ).length;
    return {
      done,
      total: userTasks.length,
      percent: Math.round((done / total) * 100),
      streak: Math.min(done, 14),
      importantOpen,
      gymThisMonth,
    };
  }, [activeDay, userTasks]);

  const analyticsData = useMemo(
    () =>
      categoryList.map((category) => {
        const categoryTasks = userTasks.filter(
          (task) => task.category === category && isSameMonth(parseISO(task.date), activeDay),
        );
        return {
          name: categories[category].label,
          category,
          total: categoryTasks.length,
          done: categoryTasks.filter((task) => task.status === "done").length,
          color: categories[category].color,
        };
      }),
    [activeDay, userTasks],
  );

  const achievements = [
    { label: "First Win", unlocked: stats.done > 0, icon: Check },
    { label: "Gym Machine", unlocked: stats.gymThisMonth >= 4, icon: Dumbbell },
    { label: "Deep Focus", unlocked: userTasks.filter((task) => task.category === "Side Projects").length >= 5, icon: Zap },
    { label: "Clean Sweep", unlocked: stats.percent === 100 && userTasks.length > 0, icon: Trophy },
  ];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (mounted && !currentUserId) router.replace("/login");
  }, [currentUserId, mounted, router]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openCreateModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (!notificationReady || typeof window === "undefined" || Notification.permission !== "granted") return;
    const timers = tasks
      .filter((task) => task.remind && task.status === "undone")
      .map((task) => {
        const due = new Date(`${task.date}T${task.time || "09:00"}`);
        const delay = due.getTime() - Date.now();
        if (delay < 0 || delay > 1000 * 60 * 60 * 24) return null;
        return window.setTimeout(() => {
          new Notification(`${categories[task.category].label}: ${task.title}`, {
            body: `Prioriteta ${task.priority}/5 ob ${task.time}`,
          });
        }, delay);
      })
      .filter(Boolean) as number[];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [notificationReady, tasks]);

  function openCreateModal(date = activeDate) {
    setDraft(emptyDraft(date));
    setEditingId(null);
    setModalOpen(true);
  }

  function addGymRoutine(mode: "daily" | "weekly") {
    importTasks(createGymRoutineTasks(mode, activeDate));
    setFilter("category", "Gym");
    setView("week");
  }

  const openEditModal = (task: PlannerTask) => {
    setDraft({
      title: task.title,
      category: task.category,
      date: task.date,
      time: task.time,
      status: task.status,
      priority: task.priority,
      recurring: task.recurring,
      quick: task.quick,
      important: task.important,
      notes: task.notes,
      remind: task.remind,
      completedAt: task.completedAt,
    });
    setEditingId(task.id);
    setModalOpen(true);
  };

  if (!currentUserId || !currentUser) {
    return (
      <main className="grid min-h-screen place-items-center bg-black px-4 text-zinc-100">
        <div className="rounded-lg border border-white/10 bg-zinc-950 p-6 text-center">
          <p className="text-sm text-zinc-400">Preusmerjam na prijavo...</p>
        </div>
      </main>
    );
  }

  const submitTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    if (editingId) updateTask(editingId, draft);
    else addTask(draft);
    setActiveDate(draft.date);
    setModalOpen(false);
  };

  const requestNotifications = async () => {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationReady(permission === "granted");
  };

  const parseImportedRows = (rows: ImportRow[]) =>
    rows
      .filter((row) => getValue(row, ["task", "taska", "ime taska", "name", "title", "opravilo"]))
      .map<TaskDraft>((row) => ({
        title: String(getValue(row, ["task", "taska", "ime taska", "name", "title", "opravilo"])),
        category: normalizeCategory(getValue(row, ["category", "kategorija", "tip"])),
        date: normalizeDate(getValue(row, ["date", "datum", "dan"])),
        time: String(getValue(row, ["time", "cas", "čas", "ura"]) || "09:00").slice(0, 5),
        status: String(getValue(row, ["status", "done", "opravljeno"])).toLowerCase().includes("done")
          ? "done"
          : "undone",
        priority: Math.min(5, Math.max(1, Number(getValue(row, ["priority", "prioriteta"]) || 3))),
        recurring: "none",
        quick: false,
        important: false,
        notes: String(getValue(row, ["notes", "opombe", "opis"]) || ""),
        remind: false,
        completedAt: undefined,
      }));

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension === "csv") {
      Papa.parse<ImportRow>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => importTasks(parseImportedRows(result.data)),
      });
    } else {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<ImportRow>(sheet, { raw: false });
      importTasks(parseImportedRows(rows));
    }
    event.target.value = "";
  };

  const exportCsv = () => {
    const csv = Papa.unparse(filteredTasks);
    downloadBlob(csv, "planner-tasks.csv", "text/csv;charset=utf-8");
  };

  const exportExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredTasks);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, "planner-tasks.xlsx");
  };

  const exportPdf = () => {
    const pdf = new jsPDF();
    pdf.text("Ultimate Productivity & Gym Planner", 14, 16);
    autoTable(pdf, {
      startY: 24,
      head: [["Datum", "Cas", "Task", "Kategorija", "Status", "Prioriteta"]],
      body: filteredTasks.map((task) => [
        task.date,
        task.time,
        task.title,
        categories[task.category].label,
        task.status,
        `${task.priority}/5`,
      ]),
    });
    pdf.save("planner-tasks.pdf");
  };

  const appBg =
    theme === "dark"
      ? "bg-black text-zinc-100"
      : "bg-[radial-gradient(circle_at_top,#172033_0,#080a12_36%,#020306_100%)] text-zinc-100";

  return (
    <main className={`min-h-screen ${appBg}`}>
      <div className="mx-auto flex min-h-screen w-full max-w-[1560px] flex-col px-3 pb-28 pt-3 sm:px-5 md:pb-3 lg:px-6">
        <Header
          authToken={authToken}
          currentUserName={currentUser.name}
          notificationReady={notificationReady}
          onAdd={() => openCreateModal()}
          onOpenFilters={() => setMobileFiltersOpen(true)}
          onLogout={() => {
            logout();
            router.push("/login");
          }}
          onNotify={requestNotifications}
          onToggleTheme={toggleTheme}
          theme={theme}
        />
        <div className="grid flex-1 gap-4 py-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="hidden lg:block">
            <Sidebar
              activeDate={activeDate}
              filters={filters}
              search={search}
              onAddRoutine={addGymRoutine}
              onClear={clearFilters}
              onSearch={setSearch}
              onSetFilter={setFilter}
            />
          </div>
          <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.8fr)]">
            <div className="min-w-0 space-y-4">
              <CalendarPanel
                activeDate={activeDate}
                filteredTasks={filteredTasks}
                view={view}
                onAddTask={openCreateModal}
                onMoveTask={moveTask}
                onSetActiveDate={setActiveDate}
                onSetView={setView}
              />
              <AnalyticsPanel achievements={achievements} analyticsData={analyticsData} mounted={mounted} stats={stats} />
            </div>
            <TaskList
              date={activeDate}
              tasks={selectedTasks}
              onDelete={deleteTask}
              onEdit={openEditModal}
              onToggle={toggleDone}
            />
          </section>
        </div>
        <Footer
          stats={stats}
          onAdd={() => openCreateModal()}
          onExportCsv={exportCsv}
          onExportExcel={exportExcel}
          onExportPdf={exportPdf}
          onImport={() => fileInputRef.current?.click()}
        />
      </div>
      <input
        ref={fileInputRef}
        className="hidden"
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleImport}
      />
      <AnimatePresence>
        {modalOpen ? (
          <TaskModal
            draft={draft}
            editing={Boolean(editingId)}
            onChange={setDraft}
            onClose={() => setModalOpen(false)}
            onSubmit={submitTask}
          />
        ) : null}
        {mobileFiltersOpen ? (
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="ml-auto flex h-full w-[min(92vw,380px)] flex-col border-l border-white/10 bg-zinc-950 shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
            >
              <div className="flex items-center justify-between border-b border-white/10 p-4">
                <div>
                  <p className="text-xs uppercase text-zinc-500">Filtri</p>
                  <h2 className="text-lg font-semibold text-white">Uredi pogled</h2>
                </div>
                <IconButton title="Zapri filtre" onClick={() => setMobileFiltersOpen(false)}>
                  <X className="h-4 w-4" />
                </IconButton>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <Sidebar
                  activeDate={activeDate}
                  filters={filters}
                  search={search}
                  onAddRoutine={addGymRoutine}
                  onClear={clearFilters}
                  onSearch={setSearch}
                  onSetFilter={setFilter}
                />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function Header({
  authToken,
  currentUserName,
  notificationReady,
  theme,
  onAdd,
  onOpenFilters,
  onLogout,
  onNotify,
  onToggleTheme,
}: {
  authToken: string;
  currentUserName: string;
  notificationReady: boolean;
  theme: string;
  onAdd: () => void;
  onOpenFilters: () => void;
  onLogout: () => void;
  onNotify: () => void;
  onToggleTheme: () => void;
}) {
  return (
    <header className="flex flex-col gap-3 border-b border-white/10 pb-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/10 sm:h-11 sm:w-11">
          <Target className="h-5 w-5 text-emerald-300" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-normal text-white sm:text-2xl">
            Ultimate Productivity & Gym Planner
          </h1>
          <p className="hidden text-sm text-zinc-400 sm:block">Koledar, taski, treningi, uvoz, izvoz in fokus na enem mestu.</p>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(4,40px)_minmax(0,1fr)] gap-2 sm:flex sm:flex-wrap sm:items-center">
        <div className="lg:hidden">
          <IconButton title="Filtri" onClick={onOpenFilters}>
            <SlidersHorizontal className="h-4 w-4" />
          </IconButton>
        </div>
        <IconButton title="Quick add: Ctrl/Cmd + K" onClick={onAdd}>
          <Plus className="h-4 w-4" />
        </IconButton>
        <IconButton title={notificationReady ? "Notifications active" : "Enable reminders"} onClick={onNotify}>
          <Bell className={`h-4 w-4 ${notificationReady ? "text-emerald-300" : ""}`} />
        </IconButton>
        <IconButton title={`Theme: ${theme}`} onClick={onToggleTheme}>
          <Moon className="h-4 w-4" />
        </IconButton>
        <div className="col-span-1 flex h-10 min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 text-sm text-zinc-300 sm:col-auto">
          <UserRound className="h-4 w-4" />
          <span className="max-w-28 truncate" title={authToken}>
            {currentUserName}
          </span>
        </div>
        <Link
          className="col-span-2 inline-flex h-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] px-3 text-sm text-zinc-300 hover:bg-white/10 hover:text-white sm:col-auto"
          href="/change-password"
        >
          Geslo
        </Link>
        <button
          className="col-span-3 h-10 rounded-lg border border-white/10 bg-white/[0.06] px-3 text-sm text-zinc-300 hover:bg-white/10 hover:text-white sm:col-auto"
          type="button"
          onClick={onLogout}
        >
          Odjava
        </button>
      </div>
    </header>
  );
}

function Sidebar({
  activeDate,
  filters,
  onAddRoutine,
  search,
  onClear,
  onSearch,
  onSetFilter,
}: {
  activeDate: string;
  filters: ReturnType<typeof usePlannerStore.getState>["filters"];
  onAddRoutine: (mode: "daily" | "weekly") => void;
  search: string;
  onClear: () => void;
  onSearch: (value: string) => void;
  onSetFilter: ReturnType<typeof usePlannerStore.getState>["setFilter"];
}) {
  return (
    <aside className="space-y-4 rounded-lg border border-white/10 bg-zinc-950/80 p-4 shadow-2xl shadow-black/20">
      <div>
        <label className="mb-2 block text-xs font-medium uppercase text-zinc-500">Iskanje</label>
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/50 px-3">
          <Search className="h-4 w-4 text-zinc-500" />
          <input
            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-zinc-600"
            placeholder="task, opomba, kategorija"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Kategorije</h2>
          <button className="text-xs text-zinc-400 hover:text-white" onClick={onClear}>
            Reset
          </button>
        </div>
        <div className="space-y-2">
          <FilterButton active={filters.category === "all"} onClick={() => onSetFilter("category", "all")}>
            Vse kategorije
          </FilterButton>
          {categoryList.map((category) => (
            <FilterButton
              key={category}
              active={filters.category === category}
              color={categories[category].color}
              onClick={() => onSetFilter("category", category)}
            >
              {categories[category].label}
            </FilterButton>
          ))}
        </div>
      </div>
      <div className="grid gap-3">
        <Select
          label="Status"
          value={filters.status}
          onChange={(value) => onSetFilter("status", value as "all" | TaskStatus)}
          options={[
            ["all", "Vse"],
            ["undone", "Undone"],
            ["done", "Done"],
          ]}
        />
        <Select
          label="Prioriteta"
          value={String(filters.priority)}
          onChange={(value) => onSetFilter("priority", value === "all" ? "all" : Number(value))}
          options={[
            ["all", "Vse"],
            ["5", "5 - kriticno"],
            ["4", "4 - visoko"],
            ["3", "3 - srednje"],
            ["2", "2 - nizko"],
            ["1", "1 - lahko"],
          ]}
        />
        <Select
          label="Oznaka"
          value={filters.flag}
          onChange={(value) => onSetFilter("flag", value as "all" | "quick" | "important")}
          options={[
            ["all", "Vse"],
            ["quick", "Hitro"],
            ["important", "Pomembno"],
          ]}
        />
        <label className="grid gap-2 text-xs font-medium uppercase text-zinc-500">
          Datum
          <input
            className="h-10 rounded-lg border border-white/10 bg-black/50 px-3 text-sm normal-case text-zinc-100 outline-none"
            type="date"
            value={filters.date || activeDate}
            onChange={(event) => onSetFilter("date", event.target.value)}
          />
        </label>
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm text-zinc-300">
        <div className="mb-2 flex items-center gap-2 text-white">
          <Sparkles className="h-4 w-4 text-yellow-300" />
          Quick add
        </div>
        <p className="text-zinc-400">Pritisni Ctrl/Cmd + K za takojšnje dodajanje taska.</p>
      </div>
      <div className="rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-zinc-300">
        <div className="mb-2 flex items-center gap-2 text-white">
          <Dumbbell className="h-4 w-4 text-red-300" />
          Gym rutina
        </div>
        <p className="mb-3 text-zinc-400">Tedensko: pon Push, tor Pull, sre Legs, cet Hrbet + prsa, pet Roke.</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            className="h-10 rounded-lg border border-red-400/30 bg-red-400/10 text-sm text-red-100 hover:bg-red-400/15"
            type="button"
            onClick={() => onAddRoutine("daily")}
          >
            Dnevno
          </button>
          <button
            className="h-10 rounded-lg border border-red-400/30 bg-red-400/10 text-sm text-red-100 hover:bg-red-400/15"
            type="button"
            onClick={() => onAddRoutine("weekly")}
          >
            Tedensko
          </button>
        </div>
      </div>
    </aside>
  );
}

function CalendarPanel({
  activeDate,
  filteredTasks,
  view,
  onAddTask,
  onMoveTask,
  onSetActiveDate,
  onSetView,
}: {
  activeDate: string;
  filteredTasks: PlannerTask[];
  view: "month" | "week" | "day";
  onAddTask: (date?: string) => void;
  onMoveTask: (id: string, date: string) => void;
  onSetActiveDate: (date: string) => void;
  onSetView: (view: "month" | "week" | "day") => void;
}) {
  const activeDay = parseISO(activeDate);
  const days = useMemo(() => {
    if (view === "day") return [activeDay];
    if (view === "week") {
      return eachDayOfInterval({
        start: startOfWeek(activeDay, { weekStartsOn }),
        end: endOfWeek(activeDay, { weekStartsOn }),
      });
    }
    return eachDayOfInterval({
      start: startOfWeek(startOfMonth(activeDay), { weekStartsOn }),
      end: endOfWeek(endOfMonth(activeDay), { weekStartsOn }),
    });
  }, [activeDay, view]);

  const goPrevious = () => {
    const next = view === "month" ? subMonths(activeDay, 1) : addDays(activeDay, view === "week" ? -7 : -1);
    onSetActiveDate(format(next, "yyyy-MM-dd"));
  };

  const goNext = () => {
    const next = view === "month" ? addMonths(activeDay, 1) : addDays(activeDay, view === "week" ? 7 : 1);
    onSetActiveDate(format(next, "yyyy-MM-dd"));
  };

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/20 sm:p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase text-zinc-500">Koledar</p>
          <h2 className="text-xl font-semibold text-white sm:text-2xl">{format(activeDay, "LLLL yyyy", { locale: sl })}</h2>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <IconButton title="Previous" onClick={goPrevious}>
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <Segmented value={view} onChange={onSetView} />
          <IconButton title="Next" onClick={goNext}>
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      <div
        className={`grid gap-2 ${
          view === "day" ? "grid-cols-1" : view === "week" ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-7" : "grid-cols-1 sm:grid-cols-2 md:grid-cols-7"
        }`}
      >
        {days.map((day) => {
          const dateKey = format(day, "yyyy-MM-dd");
          const dayTasks = filteredTasks.filter((task) => isSameDay(parseISO(task.date), day));
          return (
            <motion.div
              key={dateKey}
              layout
              className={`min-h-32 rounded-lg border p-2 transition sm:min-h-36 ${
                isSameDay(day, activeDay) ? "border-emerald-400/70 bg-emerald-400/10" : "border-white/10 bg-black/35"
              } ${!isSameMonth(day, activeDay) && view === "month" ? "opacity-45" : ""}`}
              onClick={() => onSetActiveDate(dateKey)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                const id = event.dataTransfer.getData("text/plain");
                if (id) onMoveTask(id, dateKey);
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase text-zinc-500">{format(day, "EEE", { locale: sl })}</p>
                  <p className="text-lg font-semibold text-white">{format(day, "d")}</p>
                </div>
                <button
                  title="Add task on this date"
                  className="grid h-7 w-7 place-items-center rounded-md border border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/10 hover:text-white"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddTask(dateKey);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5">
                {dayTasks.slice(0, view === "month" ? 3 : 8).map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    draggable
                    title={`${task.title} | ${categories[task.category].label} | P${task.priority}`}
                    className={`cursor-grab rounded-md border px-2 py-1 text-xs ${categories[task.category].soft} ${
                      categories[task.category].border
                    } ${task.status === "done" ? "line-through opacity-60" : ""}`}
                    onDragStartCapture={(event) => event.dataTransfer.setData("text/plain", task.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">{task.title}</span>
                      <span>{task.time}</span>
                    </div>
                  </motion.div>
                ))}
                {dayTasks.length > (view === "month" ? 3 : 8) ? (
                  <p className="text-xs text-zinc-500">+{dayTasks.length - (view === "month" ? 3 : 8)} vec</p>
                ) : null}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

function TaskList({
  date,
  tasks,
  onDelete,
  onEdit,
  onToggle,
}: {
  date: string;
  tasks: PlannerTask[];
  onDelete: (id: string) => void;
  onEdit: (task: PlannerTask) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/20 sm:p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase text-zinc-500">Task lista</p>
          <h2 className="text-xl font-semibold text-white">{format(parseISO(date), "d. MMMM yyyy", { locale: sl })}</h2>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-zinc-300">
          {tasks.length} taskov
        </div>
      </div>
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <motion.article
              key={task.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={`rounded-lg border bg-black/35 p-3 ${categories[task.category].border}`}
            >
              <div className="flex items-start gap-2 sm:gap-3">
                <button
                  title={task.status === "done" ? "Mark undone" : "Mark done"}
                  className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-md border ${
                    task.status === "done"
                      ? "border-emerald-400 bg-emerald-400 text-black"
                      : "border-white/15 bg-white/[0.04] text-zinc-400"
                  }`}
                  onClick={() => onToggle(task.id)}
                >
                  <Check className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`font-medium text-white ${task.status === "done" ? "line-through opacity-60" : ""}`}>
                      {task.title}
                    </h3>
                    <Badge color={categories[task.category].color}>{categories[task.category].label}</Badge>
                    {task.quick ? <Badge icon={Zap}>Hitro</Badge> : null}
                    {task.important ? <Badge icon={Star}>Pomembno</Badge> : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-400">
                    {task.time} · Prioriteta {task.priority}/5 · {recurrenceLabel(task.recurring)}
                  </p>
                  {task.notes ? <p className="mt-2 text-sm text-zinc-300">{task.notes}</p> : null}
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <IconButton title="Edit task" onClick={() => onEdit(task)}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton title="Delete task" onClick={() => onDelete(task.id)}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
        {!tasks.length ? (
          <div className="rounded-lg border border-dashed border-white/15 p-8 text-center text-zinc-500">
            Ni taskov za izbrani datum in filtre.
          </div>
        ) : null}
      </div>
    </section>
  );
}

function AnalyticsPanel({
  achievements,
  analyticsData,
  mounted,
  stats,
}: {
  achievements: { label: string; unlocked: boolean; icon: typeof Trophy }[];
  analyticsData: { name: string; category: Category; total: number; done: number; color: string }[];
  mounted: boolean;
  stats: { done: number; total: number; percent: number; streak: number; importantOpen: number; gymThisMonth: number };
}) {
  return (
    <section className="grid gap-4 rounded-lg border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/20 sm:p-4 xl:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase text-zinc-500">Analytics</p>
            <h2 className="text-xl font-semibold text-white">Mesecne aktivnosti</h2>
          </div>
          <Activity className="h-5 w-5 text-emerald-300" />
        </div>
        <div className="h-56 min-w-0 sm:h-64">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={220}>
              <BarChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#a1a1aa" tick={{ fontSize: 11 }} />
                <YAxis stroke="#a1a1aa" allowDecimals={false} />
                <ChartTooltip contentStyle={{ background: "#09090b", border: "1px solid #27272a", borderRadius: 8 }} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                  {analyticsData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Done" value={`${stats.done}/${stats.total}`} />
          <StatTile label="Progress" value={`${stats.percent}%`} />
          <StatTile label="Streak" value={`${stats.streak} dni`} />
          <StatTile label="Important" value={stats.importantOpen} />
        </div>
        <div className="h-36 min-w-0">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={160} minHeight={120}>
              <PieChart>
                <Pie data={analyticsData} dataKey="done" innerRadius={36} outerRadius={58} paddingAngle={4}>
                  {analyticsData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip contentStyle={{ background: "#09090b", border: "1px solid #27272a", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : null}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">Achievementi</h3>
          <div className="grid grid-cols-2 gap-2">
            {achievements.map((achievement) => (
              <div
                key={achievement.label}
                className={`rounded-lg border p-2 text-sm ${
                  achievement.unlocked
                    ? "border-yellow-300/40 bg-yellow-300/10 text-yellow-100"
                    : "border-white/10 bg-white/[0.04] text-zinc-500"
                }`}
              >
                <achievement.icon className="mb-1 h-4 w-4" />
                {achievement.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TaskModal({
  draft,
  editing,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: TaskDraft;
  editing: boolean;
  onChange: (draft: TaskDraft) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const patch = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => onChange({ ...draft, [key]: value });
  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3 backdrop-blur"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.form
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/10 bg-zinc-950 p-4 shadow-2xl"
        initial={{ scale: 0.98, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.98, y: 12 }}
        onSubmit={onSubmit}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">{editing ? "Uredi task" : "Dodaj task"}</h2>
          <button className="text-sm text-zinc-400 hover:text-white" type="button" onClick={onClose}>
            Zapri
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-2 text-sm text-zinc-300 sm:col-span-2">
            Ime taska
            <input
              autoFocus
              className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
              value={draft.title}
              onChange={(event) => patch("title", event.target.value)}
              placeholder="npr. Leg day, seminar, clean desk"
            />
          </label>
          <Select
            label="Kategorija"
            value={draft.category}
            onChange={(value) => patch("category", value as Category)}
            options={categoryList.map((category) => [category, categories[category].label])}
          />
          <Select
            label="Status"
            value={draft.status}
            onChange={(value) => patch("status", value as TaskStatus)}
            options={[
              ["undone", "Undone"],
              ["done", "Done"],
            ]}
          />
          <label className="grid gap-2 text-xs font-medium uppercase text-zinc-500">
            Datum
            <input
              className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-sm normal-case text-white outline-none"
              type="date"
              value={draft.date}
              onChange={(event) => patch("date", event.target.value)}
            />
          </label>
          <label className="grid gap-2 text-xs font-medium uppercase text-zinc-500">
            Cas
            <input
              className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-sm normal-case text-white outline-none"
              type="time"
              value={draft.time}
              onChange={(event) => patch("time", event.target.value)}
            />
          </label>
          <label className="grid gap-2 text-xs font-medium uppercase text-zinc-500">
            Prioriteta {draft.priority}/5
            <input
              className="accent-emerald-400"
              type="range"
              min="1"
              max="5"
              value={draft.priority}
              onChange={(event) => patch("priority", Number(event.target.value))}
            />
          </label>
          <Select
            label="Ponavljanje"
            value={draft.recurring}
            onChange={(value) => patch("recurring", value as Recurrence)}
            options={[
              ["none", "Brez"],
              ["daily", "Dnevno"],
              ["weekly", "Tedensko"],
              ["monthly", "Mesecno"],
            ]}
          />
          <label className="grid gap-2 text-sm text-zinc-300 sm:col-span-2">
            Opombe
            <textarea
              className="min-h-24 rounded-lg border border-white/10 bg-black/50 p-3 text-white outline-none"
              value={draft.notes}
              onChange={(event) => patch("notes", event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Toggle label="Hitro" checked={draft.quick} onChange={(value) => patch("quick", value)} icon={Zap} />
            <Toggle
              label="Pomembno"
              checked={draft.important}
              onChange={(value) => patch("important", value)}
              icon={Star}
            />
            <Toggle label="Reminder" checked={draft.remind} onChange={(value) => patch("remind", value)} icon={Bell} />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            className="h-10 rounded-lg border border-white/10 px-4 text-sm text-zinc-300 hover:bg-white/10"
            type="button"
            onClick={onClose}
          >
            Preklici
          </button>
          <button className="h-10 rounded-lg bg-emerald-400 px-4 text-sm font-semibold text-black hover:bg-emerald-300">
            Shrani
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function Footer({
  stats,
  onAdd,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  onImport,
}: {
  stats: { done: number; total: number; percent: number };
  onAdd: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onImport: () => void;
}) {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/90 p-3 backdrop-blur md:static md:flex md:flex-row md:items-center md:justify-between md:bg-transparent md:p-0 md:pt-3 md:backdrop-blur-0">
      <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-zinc-400 md:mb-0 md:text-sm">
        <span>{stats.total} taskov</span>
        <span>{stats.done} opravljenih</span>
        <span>{stats.percent}% napredek</span>
      </div>
      <div className="grid grid-cols-5 gap-2 md:flex md:flex-wrap">
        <ActionButton icon={Plus} label="Add Task" onClick={onAdd} />
        <ActionButton icon={FileUp} label="Import" onClick={onImport} />
        <ActionButton icon={Download} label="CSV" onClick={onExportCsv} />
        <ActionButton icon={Download} label="Excel" onClick={onExportExcel} />
        <ActionButton icon={Download} label="PDF" onClick={onExportPdf} />
      </div>
    </footer>
  );
}

function IconButton({ children, title, onClick }: { children: React.ReactNode; title: string; onClick: () => void }) {
  return (
    <button
      title={title}
      className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/10 hover:text-white"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="inline-flex h-10 min-w-0 items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.06] px-2 text-xs text-zinc-200 hover:bg-white/10 sm:gap-2 sm:px-3 sm:text-sm"
      onClick={onClick}
      type="button"
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function FilterButton({
  active,
  children,
  color,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  color?: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`flex h-10 w-full items-center gap-2 rounded-lg border px-3 text-left text-sm transition ${
        active ? "border-emerald-400/60 bg-emerald-400/10 text-white" : "border-white/10 bg-white/[0.04] text-zinc-400"
      }`}
      onClick={onClick}
      type="button"
    >
      {color ? <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /> : null}
      {children}
    </button>
  );
}

function Segmented({
  value,
  onChange,
}: {
  value: "month" | "week" | "day";
  onChange: (value: "month" | "week" | "day") => void;
}) {
  return (
    <div className="flex rounded-lg border border-white/10 bg-black/50 p-1">
      {(["month", "week", "day"] as const).map((item) => (
        <button
          key={item}
          className={`h-8 rounded-md px-3 text-sm capitalize ${
            value === item ? "bg-white text-black" : "text-zinc-400 hover:text-white"
          }`}
          onClick={() => onChange(item)}
          type="button"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [string, string][];
  value: string | number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2 text-xs font-medium uppercase text-zinc-500">
      {label}
      <select
        className="h-10 rounded-lg border border-white/10 bg-black/50 px-3 text-sm normal-case text-zinc-100 outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function Badge({
  children,
  color,
  icon: Icon,
}: {
  children: React.ReactNode;
  color?: string;
  icon?: typeof Star;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.06] px-2 py-1 text-xs text-zinc-200">
      {Icon ? <Icon className="h-3 w-3" /> : null}
      {color ? <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} /> : null}
      {children}
    </span>
  );
}

function Toggle({
  checked,
  icon: Icon,
  label,
  onChange,
}: {
  checked: boolean;
  icon: typeof Star;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm ${
        checked ? "border-emerald-400/60 bg-emerald-400/10 text-emerald-100" : "border-white/10 text-zinc-400"
      }`}
      type="button"
      onClick={() => onChange(!checked)}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/35 p-3">
      <p className="text-xs uppercase text-zinc-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function recurrenceLabel(recurrence: Recurrence) {
  if (recurrence === "daily") return "dnevno";
  if (recurrence === "weekly") return "tedensko";
  if (recurrence === "monthly") return "mesecno";
  return "brez ponavljanja";
}
