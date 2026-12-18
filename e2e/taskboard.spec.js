const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");

const SCREENSHOTS_DIR = path.resolve(__dirname, "..", "docs", "screenshots");
const BACKEND_DIR = path.resolve(__dirname, "..", "backend");

function ensureScreenshotsDir() {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

function relativeDateInput(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function cleanupTestUser(email) {
  const mongoose = require(path.join(BACKEND_DIR, "node_modules", "mongoose"));
  require(path.join(BACKEND_DIR, "node_modules", "dotenv")).config({
    path: path.join(BACKEND_DIR, ".env"),
  });
  const { connectDB } = require(path.join(BACKEND_DIR, "src", "config", "db"));
  const User = require(path.join(BACKEND_DIR, "src", "models", "User"));
  const Task = require(path.join(BACKEND_DIR, "src", "models", "Task"));

  if (!process.env.MONGO_URI) return;
  await connectDB(process.env.MONGO_URI);
  try {
    const user = await User.findOne({ email: email.toLowerCase() }).select("_id");
    if (user) {
      await Task.deleteMany({ user: user._id });
      await User.deleteOne({ _id: user._id });
      console.log(`[cleanup] Deleted test user ${email} and its tasks`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

async function createTaskViaUI(page, { title, description = "", priority = "medium", status = "todo", dueDate = "" }) {
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/^Title/i).fill(title);
  if (description) {
    await dialog.getByLabel("Description").fill(description);
  }
  await dialog.getByLabel("Priority", { exact: true }).selectOption(priority);
  await dialog.getByLabel("Status", { exact: true }).selectOption(status);
  if (dueDate) {
    await dialog.getByLabel("Due Date").fill(dueDate);
  }
  await dialog.getByRole("button", { name: "Create Task" }).click();
  await expect(dialog).toBeHidden();
}

function getColumn(page, title) {
  return page.locator(`section[aria-label="${title}"]`);
}

function getTaskCard(page, title) {
  return page.locator("article.task-card", { has: page.getByRole("heading", { name: title, exact: true }) });
}

test.describe.serial("Taskboard Full E2E Suite", () => {
  const timestamp = Date.now();
  const testUser = {
    name: "E2E Commander",
    email: `test+${timestamp}@example.com`,
    password: `Tb_${crypto.randomBytes(12).toString("hex")}!`,
  };

  const taskOverdue = "Fix telemetry drift";
  const taskTomorrow = "Review orbital patch";
  const taskLater = "Archive mission logs";
  const taskHigh = "Deploy shield protocol";
  const editedTitle = "Deploy shield protocol v2";

  const uncaughtErrors = [];
  const unexpectedConsoleErrors = [];

  test.beforeAll(() => {
    ensureScreenshotsDir();
  });

  test.afterAll(async () => {
    try {
      await cleanupTestUser(testUser.email);
    } catch (err) {
      console.error("[cleanup] Failed:", err.message);
    }
  });

  test.beforeEach(async ({ page }) => {
    page.on("pageerror", (err) => {
      uncaughtErrors.push(err.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore expected HTTP 401 console logs from unauthenticated session check and negative login test
        if (text.includes("status of 401")) return;
        unexpectedConsoleErrors.push(text);
      }
    });
  });

  test("1. Register new user, capture auth screenshots, verify board and name", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "login.png"), fullPage: true });

    await page.getByRole("link", { name: "Create one" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "register.png"), fullPage: true });

    await page.getByLabel("Name").fill(testUser.name);
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();
    await expect(page.getByText(testUser.name)).toBeVisible();
  });

  test("2 & 3. Create 4 tasks with relative deadlines, verify urgency edges, counts, and screenshots", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    // Open modal and take task-modal screenshot before creating first task
    await page.getByRole("button", { name: "New task" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/^Title/i).fill(taskOverdue);
    await dialog.getByLabel("Description").fill("Recalibrate navigation sensors before next launch window.");
    await dialog.getByLabel("Priority", { exact: true }).selectOption("medium");
    await dialog.getByLabel("Due Date").fill(relativeDateInput(-1));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "task-modal.png"), fullPage: false });
    await dialog.getByRole("button", { name: "Create Task" }).click();
    await expect(dialog).toBeHidden();

    await createTaskViaUI(page, {
      title: taskTomorrow,
      description: "Double-check checksum and release notes.",
      priority: "medium",
      status: "in-progress",
      dueDate: relativeDateInput(1),
    });

    await createTaskViaUI(page, {
      title: taskLater,
      description: "Move cold-storage diagnostics to archive bucket.",
      priority: "low",
      status: "todo",
      dueDate: relativeDateInput(10),
    });

    await createTaskViaUI(page, {
      title: taskHigh,
      description: "Prioritize perimeter security upgrade before rollout.",
      priority: "high",
      status: "todo",
      dueDate: relativeDateInput(5),
    });

    // Verify deadline text & left edge urgency colors
    const overdueCard = getTaskCard(page, taskOverdue);
    await expect(overdueCard.getByText(/Overdue by 1 day/i)).toBeVisible();
    const overdueColor = await overdueCard.evaluate((el) => getComputedStyle(el).borderLeftColor);
    expect(overdueColor).toBe("rgb(255, 93, 115)");

    const tomorrowCard = getTaskCard(page, taskTomorrow);
    await expect(tomorrowCard.getByText(/Due tomorrow/i)).toBeVisible();
    const tomorrowColor = await tomorrowCard.evaluate((el) => getComputedStyle(el).borderLeftColor);
    expect(tomorrowColor).toBe("rgb(255, 184, 77)");

    const laterCard = getTaskCard(page, taskLater);
    await expect(laterCard.getByText(/Due in 10 days/i)).toBeVisible();
    const laterColor = await laterCard.evaluate((el) => getComputedStyle(el).borderLeftColor);
    expect(laterColor).toBe("rgb(34, 225, 255)");

    const highCard = getTaskCard(page, taskHigh);
    await expect(highCard.getByText("High", { exact: true })).toBeVisible();
    await expect(highCard.getByText(/Due in 5 days/i)).toBeVisible();
    const highColor = await highCard.evaluate((el) => getComputedStyle(el).borderLeftColor);
    expect(highColor).toBe("rgb(34, 225, 255)");

    // Verify header summary: 4 open tasks, 1 overdue
    const header = page.locator("header");
    await expect(header).toContainText("4 open tasks");
    await expect(header).toContainText("1 overdue");

    // Capture desktop board screenshot
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "board-desktop.png"), fullPage: true });
  });

  test("4. Status transitions persist optimistically and across page reload", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    const todoCol = getColumn(page, "To do");
    const inProgressCol = getColumn(page, "In progress");
    const doneCol = getColumn(page, "Done");

    // Start -> In progress
    await getTaskCard(page, taskLater).getByRole("button", { name: "Start" }).click();
    await expect(inProgressCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();
    await page.reload();
    await expect(inProgressCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();

    // Mark done -> Done
    await getTaskCard(page, taskLater).getByRole("button", { name: "Mark done" }).click();
    await expect(doneCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();
    await page.reload();
    await expect(doneCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();

    // Reopen -> To do
    await getTaskCard(page, taskLater).getByRole("button", { name: "Reopen" }).click();
    await expect(todoCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();
    await page.reload();
    await expect(todoCol.getByRole("heading", { name: taskLater, exact: true })).toBeVisible();
  });

  test("5. Edit a task and verify Escape closes modal without saving", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    // Open edit modal, type unsaved title, press Escape
    await getTaskCard(page, taskHigh).getByRole("button", { name: `Edit ${taskHigh}` }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel(/^Title/i).fill("SHOULD NOT BE SAVED");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(getTaskCard(page, taskHigh)).toBeVisible();
    await expect(page.getByText("SHOULD NOT BE SAVED")).toHaveCount(0);

    // Edit title, priority, and deadline and save
    await getTaskCard(page, taskHigh).getByRole("button", { name: `Edit ${taskHigh}` }).click();
    const editDialog = page.getByRole("dialog");
    await editDialog.getByLabel(/^Title/i).fill(editedTitle);
    await editDialog.getByLabel("Priority", { exact: true }).selectOption("low");
    await editDialog.getByLabel("Due Date").fill(relativeDateInput(2));
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    await expect(editDialog).toBeHidden();

    const updatedCard = getTaskCard(page, editedTitle);
    await expect(updatedCard).toBeVisible();
    await expect(updatedCard.getByText("Low", { exact: true })).toBeVisible();
    await expect(updatedCard.getByText(/Due in 2 days/i)).toBeVisible();
  });

  test("6. Delete task inline confirmation: cancel keeps task, confirm removes it", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    const card = getTaskCard(page, taskLater);
    await card.getByRole("button", { name: `Delete ${taskLater}` }).click();
    await expect(card.getByText("Delete this task?")).toBeVisible();

    // Cancel keeps the task
    await card.getByRole("button", { name: "Cancel" }).click();
    await expect(card.getByText("Delete this task?")).toBeHidden();
    await expect(getTaskCard(page, taskLater)).toBeVisible();

    // Confirm removes the task
    await card.getByRole("button", { name: `Delete ${taskLater}` }).click();
    await card.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(getTaskCard(page, taskLater)).toHaveCount(0);
  });

  test("7. Search box and priority filter including empty result state", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    const searchInput = page.getByLabel("Search tasks by title");
    await searchInput.fill("telemetry");
    await expect(getTaskCard(page, taskOverdue)).toBeVisible();
    await expect(getTaskCard(page, taskTomorrow)).toHaveCount(0);

    await searchInput.fill("nonexistent-xyz-999");
    await expect(page.getByText("No matching tasks").first()).toBeVisible();

    await searchInput.fill("");
    await page.getByLabel("Filter by priority").selectOption("low");
    await expect(getTaskCard(page, editedTitle)).toBeVisible();
    await expect(getTaskCard(page, taskOverdue)).toHaveCount(0);

    await page.getByLabel("Filter by priority").selectOption("");
  });

  test("8. Session persists across reload, logout redirects, protected route redirects, re-login works", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();
    await expect(getTaskCard(page, taskOverdue)).toBeVisible();

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(getTaskCard(page, taskOverdue)).toBeVisible();
  });

  test("9. Negative validation tests (wrong password, short password, empty title)", async ({ page }) => {
    // Wrong password
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill("CompletelyWrongPassword!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toContainText("Invalid email or password");

    // Short password on register (disable native HTML5 minLength check so custom message renders)
    await page.goto("/register");
    await page.getByLabel("Name").fill("Short Pass User");
    await page.getByLabel("Email").fill(`short_${timestamp}@example.com`);
    await page.getByLabel("Password").fill("12345");
    await page.locator("form").evaluate((f) => f.setAttribute("novalidate", "true"));
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert")).toContainText("at least 8 characters");

    // Empty title in task modal
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    const beforeCount = await page.locator("article.task-card").count();
    await page.getByRole("button", { name: "New task" }).click();
    await page.locator("form").evaluate((f) => f.setAttribute("novalidate", "true"));
    await page.getByLabel(/^Title/i).fill("   ");
    await page.getByRole("button", { name: "Create Task" }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Please enter a task title");
    await page.keyboard.press("Escape");
    await expect(page.locator("article.task-card")).toHaveCount(beforeCount);
  });

  test("10. Mobile viewport 390x844 stacks columns with no horizontal scroll and usable modal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    // Verify no horizontal overflow
    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasHorizontalScroll).toBe(false);

    // Verify columns stack vertically
    const todoBox = await getColumn(page, "To do").boundingBox();
    const inProgressBox = await getColumn(page, "In progress").boundingBox();
    const doneBox = await getColumn(page, "Done").boundingBox();
    expect(todoBox && inProgressBox && doneBox).toBeTruthy();
    expect(inProgressBox.y).toBeGreaterThan(todoBox.y + 40);
    expect(doneBox.y).toBeGreaterThan(inProgressBox.y + 40);

    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "board-mobile.png"), fullPage: true });

    // New task button & modal usable on mobile
    await page.getByRole("button", { name: "New task" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("12. Accessibility basics: labels, tab order, visible focus styles", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");
    await page.getByLabel("Email").fill(testUser.email);
    await page.getByLabel("Password").fill(testUser.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Operations Board" })).toBeVisible();

    // Check every visible input/select/textarea has a label or aria-label
    const unlabeled = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll("input, select, textarea"));
      return els
        .filter((el) => el.offsetParent !== null)
        .filter((el) => {
          const id = el.getAttribute("id");
          const hasLabel = id && document.querySelector(`label[for="${id}"]`);
          const hasAria = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby");
          return !hasLabel && !hasAria;
        })
        .map((el) => el.outerHTML);
    });
    expect(unlabeled).toEqual([]);

    // Tab through top actions and verify visible focus ring on keyboard focus
    const newTaskBtn = page.getByRole("button", { name: "New task" });
    await newTaskBtn.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const outlineWidth = await newTaskBtn.evaluate((el) => getComputedStyle(el).outlineWidth);
    const outlineColor = await newTaskBtn.evaluate((el) => getComputedStyle(el).outlineColor);
    expect(outlineWidth !== "0px" || outlineColor.includes("34, 225, 255")).toBe(true);
  });

  test("11. No uncaught page errors or unexpected console errors occurred", async () => {
    expect(uncaughtErrors).toEqual([]);
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
