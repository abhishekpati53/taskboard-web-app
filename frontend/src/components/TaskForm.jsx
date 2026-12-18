import { useEffect, useRef, useState } from "react";
import { toDateInputValue } from "../lib/deadline";
import { IconAlert, IconX } from "./Icons";

export default function TaskForm({ task, onSave, onClose, apiError }) {
  const isEditing = Boolean(task);
  const titleRef = useRef(null);

  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [status, setStatus] = useState(task?.status || "todo");
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.dueDate));
  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    titleRef.current?.focus();
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setLocalError("Please enter a task title.");
      return;
    }
    if (trimmedTitle.length > 120) {
      setLocalError("Title must be at most 120 characters.");
      return;
    }
    if (description.trim().length > 1000) {
      setLocalError("Description must be at most 1000 characters.");
      return;
    }

    setLocalError("");
    setSubmitting(true);
    try {
      await onSave({
        title: trimmedTitle,
        description: description.trim(),
        priority,
        status,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
      });
    } catch (_err) {
      // Error message is supplied via apiError prop by Dashboard
    } finally {
      setSubmitting(false);
    }
  }

  const displayError = localError || apiError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-modal w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
        <div className="modal-top-accent" aria-hidden="true" />
        <div className="p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 id="task-modal-title" className="font-display text-xl font-bold text-ink">
                {isEditing ? "Edit Task" : "New Task"}
              </h2>
              <p className="text-xs text-muted mt-0.5 font-mono">
                {isEditing ? "Update mission parameters" : "Queue a new item on your board"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-white/10 transition-colors"
              aria-label="Close modal"
            >
              <IconX className="h-5 w-5" />
            </button>
          </div>

          {displayError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-overdue/40 bg-overdue/10 px-3.5 py-2.5 text-sm text-ink"
            >
              <IconAlert className="h-4 w-4 text-overdue shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="task-title" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Title <span className="text-overdue">*</span>
              </label>
              <input
                ref={titleRef}
                id="task-title"
                type="text"
                maxLength={120}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ship authentication module"
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-cyan focus:outline-none"
              />
              <p className="mt-1 text-right font-mono text-[10px] text-muted">
                {title.length}/120
              </p>
            </div>

            <div>
              <label htmlFor="task-description" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Description
              </label>
              <textarea
                id="task-description"
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional context, acceptance criteria, or links..."
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-cyan focus:outline-none resize-none"
              />
              <p className="mt-1 text-right font-mono text-[10px] text-muted">
                {description.length}/1000
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="task-priority" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Priority
                </label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0f162b] px-3 py-2.5 text-sm text-ink focus:border-cyan focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label htmlFor="task-status" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Status
                </label>
                <select
                  id="task-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0f162b] px-3 py-2.5 text-sm text-ink focus:border-cyan focus:outline-none"
                >
                  <option value="todo">To do</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div>
                <label htmlFor="task-dueDate" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Due Date
                </label>
                <input
                  id="task-dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0f162b] px-3 py-2.5 text-sm text-ink font-mono focus:border-cyan focus:outline-none [color-scheme:dark]"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary rounded-xl px-5 py-2 text-sm disabled:opacity-60"
              >
                {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
