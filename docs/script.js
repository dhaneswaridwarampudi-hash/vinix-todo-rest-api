
const STORAGE_KEY = "taskflow-public-tasks";

const form = document.getElementById("task-form");
const taskId = document.getElementById("task-id");
const title = document.getElementById("task-title");
const priority = document.getElementById("task-priority");
const dueDate = document.getElementById("task-due-date");
const description = document.getElementById("task-description");

const taskList = document.getElementById("task-list");
const searchInput = document.getElementById("search-task");
const statusFilter = document.getElementById("filter-status");

const totalTasks = document.getElementById("total-tasks");
const pendingTasks = document.getElementById("pending-tasks");
const completedTasks = document.getElementById("completed-tasks");

const formHeading = document.getElementById("form-heading");
const submitButton = document.getElementById("submit-btn");
const cancelButton = document.getElementById("cancel-edit");
const message = document.getElementById("form-message");

function loadTasks() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

let tasks = loadTasks();

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        return true;
    } catch {
        showMessage("Unable to save tasks in this browser.", "error");
        return false;
    }
}

function showMessage(text, type) {
    message.textContent = text;
    message.style.color = type === "success" ? "#16803c" : "#c03939";
}

function updateStats() {
    const completed = tasks.filter(t => t.status === "Completed").length;

    totalTasks.textContent = tasks.length;
    completedTasks.textContent = completed;
    pendingTasks.textContent = tasks.length - completed;
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text || "";
    return element;
}

function displayTasks() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filtered = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(query) ||
            (task.description || "").toLowerCase().includes(query);

        const matchesStatus =
            selectedStatus === "All" ||
            task.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    taskList.replaceChildren();

    if (filtered.length === 0) {
        taskList.appendChild(
            createElement("p", "empty-message", "No tasks found.")
        );
    }

    filtered.forEach(task => {
        const card = createElement("article", "task-card");

        if (task.status === "Completed") {
            card.classList.add("completed");
        }

        const info = createElement("div", "task-info");

        const taskTitle = createElement("h3", "task-title", task.title);
        const taskDescription = createElement(
            "p",
            "task-description",
            task.description || "No description"
        );

        const meta = createElement("div", "task-meta");

        const badge = createElement(
            "span",
            `priority ${task.priority}`,
            `${task.priority} priority`
        );

        const due = createElement(
            "span",
            "",
            task.due_date ? ` • Due: ${task.due_date}` : " • No due date"
        );

        const status = createElement("span", "", ` • ${task.status}`);

        meta.append(badge, due, status);
        info.append(taskTitle, taskDescription, meta);

        const actions = createElement("div", "task-actions");

        const complete = createElement(
            "button",
            "complete-btn",
            task.status === "Completed" ? "Reopen" : "Complete"
        );

        complete.type = "button";
        complete.addEventListener("click", () => toggleTask(task.id));

        const edit = createElement("button", "edit-btn", "Edit");
        edit.type = "button";
        edit.addEventListener("click", () => editTask(task.id));

        const remove = createElement("button", "delete-btn", "Delete");
        remove.type = "button";
        remove.addEventListener("click", () => deleteTask(task.id));

        actions.append(complete, edit, remove);
        card.append(info, actions);
        taskList.appendChild(card);
    });

    updateStats();
}

form.addEventListener("submit", event => {
    event.preventDefault();

    const taskData = {
        title: title.value.trim(),
        description: description.value.trim(),
        priority: priority.value,
        due_date: dueDate.value
    };

    const id = taskId.value;

    const previous = tasks.find(t => String(t.id) === id);

    if (id) {
        tasks = tasks.map(task =>
            String(task.id) === id
                ? { ...task, ...taskData }
                : task
        );
    } else {
        tasks.unshift({
            id: Date.now().toString(),
            ...taskData,
            status: "Pending"
        });
    }

    if (!saveTasks()) {
        tasks = loadTasks();
        return;
    }

    resetForm();
    displayTasks();

    showMessage(
        previous ? "Task updated successfully!" : "Task added successfully!",
        "success"
    );
});

function editTask(id) {
    const task = tasks.find(t => String(t.id) === String(id));
    if (!task) return;

    taskId.value = task.id;
    title.value = task.title;
    priority.value = task.priority;
    dueDate.value = task.due_date || "";
    description.value = task.description || "";

    formHeading.textContent = "Edit Task";
    submitButton.textContent = "Update Task";
    cancelButton.hidden = false;

    document.getElementById("add-task").scrollIntoView({
        behavior: "smooth"
    });
}

function toggleTask(id) {
    tasks = tasks.map(task =>
        String(task.id) === String(id)
            ? {
                ...task,
                status: task.status === "Completed" ? "Pending" : "Completed"
            }
            : task
    );

    if (!saveTasks()) {
        tasks = loadTasks();
        return;
    }

    displayTasks();
    showMessage("Task status updated!", "success");
}

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(task => String(task.id) !== String(id));

    if (!saveTasks()) {
        tasks = loadTasks();
        return;
    }

    if (taskId.value === String(id)) resetForm();

    displayTasks();
    showMessage("Task deleted successfully!", "success");
}

function resetForm() {
    form.reset();
    taskId.value = "";
    formHeading.textContent = "Add New Task";
    submitButton.textContent = "Add Task";
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", displayTasks);
statusFilter.addEventListener("change", displayTasks);

displayTasks();
