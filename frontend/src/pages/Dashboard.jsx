import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";
import { IconAlert, IconPlus, IconSearch, IconX } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import api, { getApiErrorMessage } from "../lib/api";
import { getDeadlineInfo } from "../lib/deadline";

const COLUMNS = [
  {
    key: "todo",
    title: "To do",
    lineColor: "#22E1FF",
    badgeClass: "text-cyan border-cyan/30 bg-cyan/10",
    emptyTitle: "No queued tasks",
    emptyText: "Add a new task to populate your launch queue.",
  },
  {
    key: "in-progress",
    title: "In progress",
    lineColor: "#FFB84D",
    badgeClass: "text-soon border-soon/30 bg-soon/10",
    emptyTitle: "Nothing active",
    emptyText: "Hit Start on a task in To do to move it here.",
  },
  {
    key: "done",
    title: "Done",
    lineColor: "#3DF5A7",
    badgeClass: "text-done border-done/30 bg-done/10",
    emptyTitle: "No completed tasks yet",
    emptyText: "Completed missions will appear here.",
  },
];

const POLL_INTERVAL_MS = 20000;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [boardError, setBoardError] = useState("");
  const [modalError, setModalError] = useState("");

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [secondsAgo, setSecondsAgo] = useState(0);

  const fetchTasks = useCallback(async ({ silent = false } = {}) => {
    try {
      const res = await api.get("/tasks");
      setTasks(res.data.tasks || []);
      setLastSyncedAt(Date.now());
      setSecondsAgo(0);
      setBoardError("");
    } catch (err) {
      if (err?.response?.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      if (!silent) {
        setBoardError(getApiErrorMessage(err, "Could not load tasks."));
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Refetch every 20 seconds and when the browser tab regains focus
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchTasks({ silent: true });
    }, POLL_INTERVAL_MS);

    function handleFocus() {
      fetchTasks({ silent: true });
    }

    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(pollTimer);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchTasks]);

  // Update "Synced Xs ago" label every second
  useEffect(() => {
    if (!lastSyncedAt) return;
    const tick = setInterval(() => {
      setSecondsAgo(Math.max(0, Math.floor((Date.now() - lastSyncedAt) / 1000)));
    }, 1000);
    return () => clearInterval(tick);
  }, [lastSyncedAt]);

  const syncedLabel = lastSyncedAt
    ? secondsAgo < 2
      ? "Synced just now"
      : `Synced ${secondsAgo}s ago`
    : "Syncing...";

  const { openCount, overdueCount } = useMemo(() => {
    let open = 0;
    let overdue = 0;
    for (const task of tasks) {
      if (task.status !== "done") {
        open += 1;
        if (getDeadlineInfo(task).isOverdue) {
          overdue += 1;
        }
      }
    }
    return { openCount: open, overdueCount: overdue };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (priorityFilter && task.priority !== priorityFilter) {
        return false;
      }
      if (query && !task.title.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [tasks, search, priorityFilter]);

  const grouped = useMemo(() => {
    const map = { todo: [], "in-progress": [], done: [] };
    for (const task of filteredTasks) {
      if (map[task.status]) {
        map[task.status].push(task);
      }
    }
    return map;
  }, [filteredTasks]);

  function openCreateModal() {
    setEditingTask(null);
    setModalError("");
    setModalOpen(true);
  }

  function openEditModal(task) {
    setEditingTask(task);
    setModalError("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingTask(null);
    setModalError("");
  }

  async function handleSaveTask(payload) {
    setModalError("");
    try {
      if (editingTask) {
        const res = await api.put(`/tasks/${editingTask._id}`, payload);
        setTasks((prev) =>
          prev.map((item) => (item._id === editingTask._id ? res.data.task : item))
        );
      } else {
        const res = await api.post("/tasks", payload);
        setTasks((prev) => [res.data.task, ...prev]);
      }
      setLastSyncedAt(Date.now());
      setSecondsAgo(0);
      closeModal();
    } catch (err) {
      setModalError(getApiErrorMessage(err, "Failed to save task."));
      throw err;
    }
  }

  // Optimistic status update with rollback on error
  async function handleStatusChange(task, nextStatus) {
    const previousTasks = tasks;
    setBoardError("");
    setTasks((prev) =>
      prev.map((item) =>
        item._id === task._id ? { ...item, status: nextStatus } : item
      )
    );

    try {
      const res = await api.patch(`/tasks/${task._id}/status`, { status: nextStatus });
      setTasks((prev) =>
        prev.map((item) => (item._id === task._id ? res.data.task : item))
      );
      setLastSyncedAt(Date.now());
      setSecondsAgo(0);
    } catch (err) {
      setTasks(previousTasks);
      setBoardError(
        getApiErrorMessage(err, "Failed to update task status. Reverted change.")
      );
    }
  }

  async function handleDeleteTask(task) {
    const previousTasks = tasks;
    setBoardError("");
    setTasks((prev) => prev.filter((item) => item._id !== task._id));

    try {
      await api.delete(`/tasks/${task._id}`);
      setLastSyncedAt(Date.now());
      setSecondsAgo(0);
    } catch (err) {
      setTasks(previousTasks);
      setBoardError(
        getApiErrorMessage(err, "Failed to delete task. Restored item.")
      );
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const hasActiveFilters = Boolean(search.trim() || priorityFilter);

  return (
    <div className="relative min-h-screen bg-space">
      <div className="space-backdrop" aria-hidden="true" />
      <div className="space-glow-cyan" aria-hidden="true" />
      <div className="space-glow-violet" aria-hidden="true" />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar
          user={user}
          openCount={openCount}
          overdueCount={overdueCount}
          syncedLabel={syncedLabel}
          onLogout={handleLogout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Controls Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-7">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Operations Board
              </h1>
              <p className="mt-1 text-sm text-muted">
                Track active objectives, deadlines, and priority status in real time.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <label htmlFor="search-tasks" className="sr-only">
                  Search tasks by title
                </label>
                <IconSearch className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="search-tasks"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title..."
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] pl-10 pr-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-cyan focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="filter-priority" className="sr-only">
                  Filter by priority
                </label>
                <select
                  id="filter-priority"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full sm:w-40 rounded-xl border border-white/12 bg-[#0f162b] px-3.5 py-2.5 text-sm text-ink focus:border-cyan focus:outline-none"
                >
                  <option value="">All priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm whitespace-nowrap"
              >
                <IconPlus className="h-4 w-4" />
                <span>New task</span>
              </button>
            </div>
          </div>

          {boardError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-overdue/40 bg-overdue/10 px-4 py-3 text-sm text-ink"
            >
              <div className="flex items-center gap-2.5">
                <IconAlert className="h-4 w-4 text-overdue shrink-0" />
                <span>{boardError}</span>
              </div>
              <button
                type="button"
                onClick={() => setBoardError("")}
                className="rounded-lg p-1 text-muted hover:text-ink"
                aria-label="Dismiss error"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {COLUMNS.map((col) => (
                <div key={col.key} className="glass-panel rounded-2xl p-4 animate-pulse">
                  <div className="h-5 w-28 rounded bg-white/10 mb-3" />
                  <div className="h-0.5 w-full bg-white/10 mb-5" />
                  <div className="space-y-3">
                    <div className="h-28 rounded-xl bg-white/5" />
                    <div className="h-24 rounded-xl bg-white/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {COLUMNS.map((col) => {
                const colTasks = grouped[col.key];
                return (
                  <section
                    key={col.key}
                    aria-label={col.title}
                    className="glass-panel rounded-2xl p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between pb-3">
                      <h2 className="font-display text-base font-semibold text-ink">
                        {col.title}
                      </h2>
                      <span
                        className={`inline-flex items-center justify-center min-w-[26px] rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${col.badgeClass}`}
                      >
                        {colTasks.length}
                      </span>
                    </div>

                    <div
                      className="h-[2px] w-full rounded-full mb-4"
                      style={{
                        backgroundColor: col.lineColor,
                        boxShadow: `0 0 10px ${col.lineColor}`,
                      }}
                      aria-hidden="true"
                    />

                    {colTasks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-4 py-8 text-center">
                        <p className="font-display text-sm font-semibold text-ink/90">
                          {hasActiveFilters ? "No matching tasks" : col.emptyTitle}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {hasActiveFilters
                            ? "Try adjusting your search or priority filter."
                            : col.emptyText}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {colTasks.map((task) => (
                          <TaskCard
                            key={task._id}
                            task={task}
                            onStatusChange={handleStatusChange}
                            onEdit={openEditModal}
                            onDelete={handleDeleteTask}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {modalOpen && (
        <TaskForm
          task={editingTask}
          onSave={handleSaveTask}
          onClose={closeModal}
          apiError={modalError}
        />
      )}
    </div>
  );
}
