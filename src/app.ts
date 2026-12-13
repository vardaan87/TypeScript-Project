interface TodoTask {
  id: string;
  name: string;
  dueDate: string;
  completed: boolean;
}

const STORAGE_KEY = "daylist.tasks";

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Could not find the page element: ${id}`);
  }
  return element as T;
}

const form = getElement<HTMLFormElement>("task-form");
const nameInput = getElement<HTMLInputElement>("task-name");
const dateInput = getElement<HTMLInputElement>("task-due-date");
const taskList = getElement<HTMLUListElement>("task-list");
const emptyState = getElement<HTMLDivElement>("empty-state");
const taskCount = getElement<HTMLParagraphElement>("task-count");
const notice = getElement<HTMLParagraphElement>("notice");

let tasks: TodoTask[] = [];

try {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (savedTasks) {
    tasks = JSON.parse(savedTasks) as TodoTask[];
  }
} catch {
  notice.textContent = "Saved tasks could not be read. Add a task to start a new list.";
  notice.classList.add("notice--visible");
}

function showNotice(message: string): void {
  notice.textContent = message;
  notice.classList.add("notice--visible");
}

function saveTasks(): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    notice.textContent = "";
    notice.classList.remove("notice--visible");
    renderTasks();
    return true;
  } catch {
    showNotice("Changes could not be saved. Check your browser storage settings and try again.");
    renderTasks();
    return false;
  }
}

function formatDueDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function renderTasks(): void {
  taskList.replaceChildren();

  if (tasks.length === 0) {
    emptyState.hidden = false;
    taskList.hidden = true;
    taskCount.textContent = "A fresh start begins here.";
  } else {
    emptyState.hidden = true;
    taskList.hidden = false;

    let completedCount = 0;
    for (const task of tasks) {
      if (task.completed) {
        completedCount++;
      }
    }

    const taskWord = tasks.length === 1 ? "task" : "tasks";
    taskCount.textContent = `${completedCount} of ${tasks.length} ${taskWord} complete`;
  }

  for (const task of tasks) {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("task-item--completed");
    }

    const checkbox = document.createElement("input");
    checkbox.className = "task-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.name} as complete or pending`);
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveTasks();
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
      tasks = tasks.filter((savedTask) => savedTask.id !== task.id);
      saveTasks();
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

  tasks.push(newTask);
  if (saveTasks()) {
    form.reset();
    nameInput.focus();
  }
});

renderTasks();
