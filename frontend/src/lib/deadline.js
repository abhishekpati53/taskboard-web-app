const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getDeadlineInfo(task) {
  if (task.status === "done") {
    return {
      urgency: "done",
      label: task.dueDate ? `Completed` : "Completed",
      color: "#3DF5A7",
      glow: "rgba(61, 245, 167, 0.28)",
      textClass: "text-done",
      badgeBg: "bg-done/10 border-done/30",
      isOverdue: false,
    };
  }

  if (!task.dueDate) {
    return {
      urgency: "later",
      label: "No deadline",
      color: "#22E1FF",
      glow: "rgba(34, 225, 255, 0.2)",
      textClass: "text-muted",
      badgeBg: "bg-white/5 border-white/10",
      isOverdue: false,
    };
  }

  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) {
    return {
      urgency: "later",
      label: "Invalid date",
      color: "#22E1FF",
      glow: "rgba(34, 225, 255, 0.2)",
      textClass: "text-muted",
      badgeBg: "bg-white/5 border-white/10",
      isOverdue: false,
    };
  }

  const todayStart = startOfLocalDay(new Date());
  const dueStart = startOfLocalDay(due);
  const diffDays = Math.round((dueStart.getTime() - todayStart.getTime()) / MS_PER_DAY);

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      urgency: "overdue",
      label: overdueDays === 1 ? "Overdue by 1 day" : `Overdue by ${overdueDays} days`,
      color: "#FF5D73",
      glow: "rgba(255, 93, 115, 0.34)",
      textClass: "text-overdue",
      badgeBg: "bg-overdue/12 border-overdue/35",
      isOverdue: true,
    };
  }

  if (diffDays === 0) {
    return {
      urgency: "soon",
      label: "Due today",
      color: "#FFB84D",
      glow: "rgba(255, 184, 77, 0.32)",
      textClass: "text-soon",
      badgeBg: "bg-soon/12 border-soon/35",
      isOverdue: false,
    };
  }

  if (diffDays === 1) {
    return {
      urgency: "soon",
      label: "Due tomorrow",
      color: "#FFB84D",
      glow: "rgba(255, 184, 77, 0.32)",
      textClass: "text-soon",
      badgeBg: "bg-soon/12 border-soon/35",
      isOverdue: false,
    };
  }

  if (diffDays <= 3) {
    return {
      urgency: "soon",
      label: `Due in ${diffDays} days`,
      color: "#FFB84D",
      glow: "rgba(255, 184, 77, 0.3)",
      textClass: "text-soon",
      badgeBg: "bg-soon/12 border-soon/35",
      isOverdue: false,
    };
  }

  return {
    urgency: "later",
    label: `Due in ${diffDays} days`,
    color: "#22E1FF",
    glow: "rgba(34, 225, 255, 0.28)",
    textClass: "text-cyan",
    badgeBg: "bg-cyan/10 border-cyan/30",
    isOverdue: false,
  };
}

export function toDateInputValue(isoDate) {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
