interface TodoTask {
  id: string;
  name: string;
  dueDate: string;
  completed: boolean;
}

const STORAGE_KEY = "daylist.tasks";

function getElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`The to-do list could not start because ${selector} is missing.`);
  }
  return element;
}

const form = getElement<HTMLFormElement>("#task-form");
const nameInput = getElement<HTMLInputElement>("#task-name");
const dateInput = getElement<HTMLInputElement>("#task-due-date");
const taskList = getElement<HTMLUListElement>("#task-list");
const emptyState = getElement<HTMLDivElement>("#empty-state");
const taskCount = getElement<HTMLParagraphElement>("#task-count");
const notice = getElement<HTMLParagraphElement>("#notice");

function isTodoTask(value: unknown): value is TodoTask {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const task = value as Record<string, unknown>;
  return (
    typeof task.id === "string" &&
    typeof task.name === "string" &&
    typeof task.dueDate === "string" &&
    typeof task.completed === "boolean"
  );
}

function loadTasks(): TodoTask[] {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (savedTasks === null) {
    return [];
  }

  const parsed: unknown = JSON.parse(savedTasks);
  if (!Array.isArray(parsed) || !parsed.every(isTodoTask)) {
    throw new Error("Saved tasks have an invalid format.");
  }

  return parsed;
}

let tasks: TodoTask[] = [];

try {
  tasks = loadTasks();
} catch {
  notice.textContent = "Saved tasks could not be read. Add a task to start a new list.";
  notice.classList.add("notice--visible");
}

function showNotice(message: string): void {
  notice.textContent = message;
  notice.classList.add("notice--visible");
}

function saveTasks(nextTasks: TodoTask[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTasks));
    tasks = nextTasks;
    notice.textContent = "";
    notice.classList.remove("notice--visible");
    renderTasks();
    return true;
  } catch {
    showNotice("Changes could not be saved. Check your browser storage settings and try again.");
    return false;
  }
}

function formatDueDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function renderTasks(): void {
  taskList.replaceChildren();
  emptyState.hidden = tasks.length > 0;
  taskList.hidden = tasks.length === 0;

  const completedCount = tasks.filter((task) => task.completed).length;
  taskCount.textContent =
    tasks.length === 0
      ? "A fresh start begins here."
      : `${completedCount} of ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} complete`;

  for (const task of tasks) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " task-item--completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.className = "task-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.name} as ${task.completed ? "pending" : "completed"}`);
    checkbox.addEventListener("change", () => {
      saveTasks(
        tasks.map((currentTask) =>
          currentTask.id === task.id
            ? { ...currentTask, completed: checkbox.checked }
            : currentTask,
        ),
      );
    });

    const details = document.createElement("div");
    details.className = "task-details";

    const title = document.createElement("span");
    title.className = "task-name";
    title.textContent = task.name;

    const dueDate = document.createElement("span");
    dueDate.className = "task-date";
    dueDate.textContent = `Due ${formatDueDate(task.dueDate)}`;

    details.append(title, dueDate);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Delete ${task.name}`);
    deleteButton.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></svg>';
    deleteButton.addEventListener("click", () => {
      saveTasks(tasks.filter((currentTask) => currentTask.id !== task.id));
    });

    item.append(checkbox, details, deleteButton);
    taskList.append(item);
  }
}

form.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const dueDate = dateInput.value;
  if (!name || !dueDate) {
    showNotice("Please enter a task name and due date.");
    return;
  }

  const newTask: TodoTask = {
    id: crypto.randomUUID(),
    name,
    dueDate,
    completed: false,
  };

  if (saveTasks([...tasks, newTask])) {
    form.reset();
    nameInput.focus();
  }
});

renderTasks();
