
// ======================================
// TASKFLOW - TO-DO APPLICATION
// ======================================

const API_URL = "/api/tasks";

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

let tasks = [];

// ======================================
// API REQUEST
// ======================================

async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    let result = {};
    try {
        result = await response.json();
    } catch {
        result = {};
    }

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
    }

    return result;
}

// ======================================
// LOAD TASKS
// ======================================

async function loadTasks() {
    try {
        tasks = await apiRequest(API_URL);
        displayTasks();
        updateStats();
    } catch (error) {
        showMessage(
            "Unable to load tasks. Please check the server.",
            "error"
        );
        console.error(error);
    }
}

// ======================================
// DISPLAY TASKS
// ======================================

function createCellText(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text || "";
    return element;
}

function displayTasks() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredTasks = tasks.filter(task => {
        const matchesSearch =
            (task.title || "").toLowerCase().includes(query) ||
            (task.description || "").toLowerCase().includes(query);

        const matchesStatus =
            selectedStatus === "All" ||
            task.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    taskList.replaceChildren();

    if (filteredTasks.length === 0) {
        taskList.appendChild(
            createCellText("p", "empty-message", "No tasks found.")
        );
        updateStats();
        return;
    }

    filteredTasks.forEach(task => {
        const card = document.createElement("article");
        card.className = "task-card";

        if (task.status === "Completed") {
            card.classList.add("completed");
        }

        const info = document.createElement("div");
        info.className = "task-info";

        const taskTitle = createCellText(
            "h3",
            "task-title",
            task.title
        );

        const taskDescription = createCellText(
            "p",
            "task-description",
            task.description || "No description"
        );

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const priorityBadge = document.createElement("span");
        priorityBadge.className = `priority ${task.priority}`;
        priorityBadge.textContent = `${task.priority} priority`;

        const dueText = document.createElement("span");
        dueText.textContent = task.due_date
            ? `  •  Due: ${task.due_date}`
            : "  •  No due date";

        const statusText = document.createElement("span");
        statusText.textContent = `  •  ${task.status}`;

        meta.append(priorityBadge, dueText, statusText);
        info.append(taskTitle, taskDescription, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeButton = document.createElement("button");
        completeButton.type = "button";
        completeButton.className = "complete-btn";
        completeButton.textContent =
            task.status === "Completed" ? "Reopen" : "Complete";

        completeButton.addEventListener("click", () => {
            toggleTaskStatus(task);
        });

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => {
            editTask(task);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(
            completeButton,
            editButton,
            deleteButton
        );

        card.append(info, actions);
        taskList.appendChild(card);
    });

    updateStats();
}

// ======================================
// UPDATE STATISTICS
// ======================================

function updateStats() {
    const completed = tasks.filter(
        task => task.status === "Completed"
    ).length;

    totalTasks.textContent = tasks.length;
    completedTasks.textContent = completed;
    pendingTasks.textContent = tasks.length - completed;
}

// ======================================
// ADD OR UPDATE TASK
// ======================================

form.addEventListener("submit", async event => {
    event.preventDefault();

    const taskData = {
        title: title.value.trim(),
        description: description.value.trim(),
        priority: priority.value,
        due_date: dueDate.value
    };

    if (!taskData.title) {
        showMessage("Please enter a task title.", "error");
        return;
    }

    const id = taskId.value;

    submitButton.disabled = true;

    try {
        if (id) {
            const existing = tasks.find(
                task => String(task.id) === id
            );

            taskData.status = existing?.status || "Pending";

            await apiRequest(`${API_URL}/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });

            showMessage("Task updated successfully!", "success");

        } else {
            await apiRequest(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });

            showMessage("Task added successfully!", "success");
        }

        resetForm();
        await loadTasks();

    } catch (error) {
        showMessage(error.message, "error");

    } finally {
        submitButton.disabled = false;
    }
});

// ======================================
// EDIT TASK
// ======================================

function editTask(task) {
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

// ======================================
// COMPLETE OR REOPEN TASK
// ======================================

async function toggleTaskStatus(task) {
    const newStatus =
        task.status === "Completed" ? "Pending" : "Completed";

    try {
        await apiRequest(`${API_URL}/${task.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: task.title,
                description: task.description || "",
                priority: task.priority,
                due_date: task.due_date || "",
                status: newStatus
            })
        });

        await loadTasks();
        showMessage(`Task marked ${newStatus.toLowerCase()}!`, "success");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// ======================================
// DELETE TASK
// ======================================

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (taskId.value === String(id)) {
            resetForm();
        }

        await loadTasks();
        showMessage("Task deleted successfully!", "success");

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// ======================================
// RESET FORM
// ======================================

function resetForm() {
    form.reset();
    taskId.value = "";

    formHeading.textContent = "Add New Task";
    submitButton.textContent = "Add Task";
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", resetForm);

// ======================================
// SEARCH AND FILTER
// ======================================

searchInput.addEventListener("input", displayTasks);
statusFilter.addEventListener("change", displayTasks);

// ======================================
// SHOW MESSAGE
// ======================================

function showMessage(text, type) {
    message.textContent = text;
    message.style.color =
        type === "success" ? "#16803c" : "#c03939";
}

// ======================================
// START APPLICATION
// ======================================

loadTasks();
