const express = require("express");
const Task = require("../models/Task");
const { PRIORITIES, STATUSES } = require("../models/Task");
const { protect } = require("../middleware/auth");
const {
  escapeRegex,
  isValidObjectId,
  pickFields,
  parseOptionalDueDate,
} = require("../middleware/validate");

const router = express.Router();

router.use(protect);

function validateTaskPayload(raw, { isCreate }) {
  const data = pickFields(raw, ["title", "description", "priority", "status", "dueDate"]);
  const updates = {};

  if (isCreate || Object.prototype.hasOwnProperty.call(data, "title")) {
    const title = typeof data.title === "string" ? data.title.trim() : "";
    if (!title) {
      return { error: "Title is required" };
    }
    if (title.length > 120) {
      return { error: "Title must be at most 120 characters" };
    }
    updates.title = title;
  }

  if (Object.prototype.hasOwnProperty.call(data, "description")) {
    if (data.description !== null && typeof data.description !== "string") {
      return { error: "Description must be text" };
    }
    const description = typeof data.description === "string" ? data.description.trim() : "";
    if (description.length > 1000) {
      return { error: "Description must be at most 1000 characters" };
    }
    updates.description = description;
  }

  if (Object.prototype.hasOwnProperty.call(data, "priority")) {
    if (!PRIORITIES.includes(data.priority)) {
      return { error: "Priority must be low, medium, or high" };
    }
    updates.priority = data.priority;
  }

  if (Object.prototype.hasOwnProperty.call(data, "status")) {
    if (!STATUSES.includes(data.status)) {
      return { error: "Status must be todo, in-progress, or done" };
    }
    updates.status = data.status;
  }

  const parsedDue = parseOptionalDueDate(data.dueDate);
  if (parsedDue.error) {
    return { error: parsedDue.error };
  }
  if (parsedDue.provided) {
    updates.dueDate = parsedDue.value;
  }

  return { updates };
}

router.get("/", async (req, res, next) => {
  try {
    const filter = { user: req.user._id };

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const safePattern = escapeRegex(req.query.search.trim());
      filter.title = { $regex: safePattern, $options: "i" };
    }

    if (typeof req.query.priority === "string" && req.query.priority.trim()) {
      if (!PRIORITIES.includes(req.query.priority)) {
        return res.status(400).json({ message: "Invalid priority filter" });
      }
      filter.priority = req.query.priority;
    }

    if (typeof req.query.status === "string" && req.query.status.trim()) {
      if (!STATUSES.includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = req.query.status;
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ tasks });
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { error, updates } = validateTaskPayload(req.body, { isCreate: true });
    if (error) {
      return res.status(400).json({ message: error });
    }

    const task = await Task.create({
      ...updates,
      user: req.user._id,
    });

    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const { error, updates } = validateTaskPayload(req.body, { isCreate: false });
    if (error) {
      return res.status(400).json({ message: error });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields provided for update" });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const { status } = pickFields(req.body, ["status"]);
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Status must be todo, in-progress, or done" });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(200).json({ message: "Task deleted", id: task._id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
