import { useState } from "react";
import { getDeadlineInfo } from "../lib/deadline";
import {
  IconCheck,
  IconClock,
  IconEdit,
  IconPlay,
  IconRotate,
  IconTrash,
} from "./Icons";

const PRIORITY_STYLES = {
  high: {
    label: "High",
    className: "text-overdue bg-overdue/12 border-overdue/35",
  },
  medium: {
    label: "Medium",
    className: "text-soon bg-soon/12 border-soon/35",
  },
  low: {
    label: "Low",
    className: "text-cyan bg-cyan/10 border-cyan/30",
  },
};

function getQuickAction(status) {
  if (status === "todo") {
    return { nextStatus: "in-progress", label: "Start", Icon: IconPlay };
  }
  if (status === "in-progress") {
    return { nextStatus: "done", label: "Mark done", Icon: IconCheck };
  }
  return { nextStatus: "todo", label: "Reopen", Icon: IconRotate };
}

export default function TaskCard({ task, onStatusChange, onEdit, onDelete }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const deadline = getDeadlineInfo(task);
  const priority = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium;
  const quickAction = getQuickAction(task.status);
  const QuickIcon = quickAction.Icon;

  async function handleQuickAction() {
    setBusy(true);
    try {
      await onStatusChange(task, quickAction.nextStatus);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setBusy(true);
    try {
      await onDelete(task);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <article
      className="glass-panel task-card task-card-edge p-4"
      style={{
        "--edge-color": deadline.color,
        "--edge-glow": deadline.glow,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <h3
          className={`font-display text-[15px] font-semibold leading-snug break-words ${
            task.status === "done" ? "line-through text-muted" : "text-ink"
          }`}
        >
          {task.title}
        </h3>
        <span
          className={`shrink-0 inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${priority.className}`}
        >
          {priority.label}
        </span>
      </div>

      {task.description && (
        <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-3 break-words">
          {task.description}
        </p>
      )}

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${deadline.badgeBg} ${deadline.textClass}`}
        >
          <IconClock className="h-3 w-3 shrink-0" />
          <span>{deadline.label}</span>
        </span>
      </div>

      {confirmingDelete ? (
        <div
          className="mt-3.5 flex items-center justify-between gap-2 rounded-lg border border-overdue/35 bg-overdue/10 px-3 py-2"
          role="alert"
        >
          <span className="text-xs font-medium text-ink">Delete this task?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmingDelete(false)}
              className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-ink hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmDelete}
              className="rounded-md bg-overdue px-2.5 py-1 text-xs font-bold text-[#070B18] hover:brightness-110 disabled:opacity-50"
            >
              {busy ? "..." : "Delete"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleQuickAction}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold hover:text-cyan disabled:opacity-50"
          >
            <QuickIcon className="h-3.5 w-3.5" />
            <span>{quickAction.label}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted hover:text-ink hover:bg-white/10 transition-colors"
              aria-label={`Edit ${task.title}`}
            >
              <IconEdit className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted hover:text-overdue hover:bg-overdue/10 transition-colors"
              aria-label={`Delete ${task.title}`}
            >
              <IconTrash className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
