
const express = require("express");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to SQLite database
const db = new DatabaseSync(
    path.join(__dirname, "tasks.db")
);

// Create tasks table
db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        priority TEXT NOT NULL DEFAULT 'Medium',
        due_date TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Pending',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// Middleware
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Validate task details
function validateTask(data, isUpdate = false) {
    if (
        typeof data.title !== "string" ||
        !data.title.trim() ||
        data.title.length > 120
    ) {
        return "Please enter a valid task title.";
    }

    if (
        data.description !== undefined &&
        (typeof data.description !== "string" ||
         data.description.length > 500)
    ) {
        return "Description must be 500 characters or fewer.";
    }

    if (!["Low", "Medium", "High"].includes(data.priority)) {
        return "Please select a valid priority.";
    }

    if (
        data.due_date !== undefined &&
        typeof data.due_date !== "string"
    ) {
        return "Invalid due date.";
    }

    if (
        isUpdate &&
        data.status !== undefined &&
        !["Pending", "Completed"].includes(data.status)
    ) {
        return "Invalid task status.";
    }

    return null;
}

// GET all tasks
app.get("/api/tasks", (req, res) => {
    try {
        const tasks = db.prepare(
            "SELECT * FROM tasks ORDER BY id DESC"
        ).all();

        res.json(tasks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to load tasks." });
    }
});

// GET one task
app.get("/api/tasks/:id", (req, res) => {
    try {
        const task = db.prepare(
            "SELECT * FROM tasks WHERE id = ?"
        ).get(req.params.id);

        if (!task) {
            return res.status(404).json({ error: "Task not found." });
        }

        res.json(task);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to load task." });
    }
});

// ADD task
app.post("/api/tasks", (req, res) => {
    const data = req.body || {};
    const error = validateTask(data);

    if (error) {
        return res.status(400).json({ error });
    }

    try {
        const result = db.prepare(`
            INSERT INTO tasks
            (title, description, priority, due_date, status)
            VALUES (?, ?, ?, ?, 'Pending')
        `).run(
            data.title.trim(),
            (data.description || "").trim(),
            data.priority,
            data.due_date || ""
        );

        res.status(201).json({
            message: "Task added successfully!",
            id: Number(result.lastInsertRowid)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to add task." });
    }
});

// UPDATE task
app.put("/api/tasks/:id", (req, res) => {
    const data = req.body || {};
    const error = validateTask(data, true);

    if (error) {
        return res.status(400).json({ error });
    }

    try {
        const result = db.prepare(`
            UPDATE tasks
            SET title = ?,
                description = ?,
                priority = ?,
                due_date = ?,
                status = ?
            WHERE id = ?
        `).run(
            data.title.trim(),
            (data.description || "").trim(),
            data.priority,
            data.due_date || "",
            data.status || "Pending",
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: "Task not found." });
        }

        res.json({ message: "Task updated successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to update task." });
    }
});

// DELETE task
app.delete("/api/tasks/:id", (req, res) => {
    try {
        const result = db.prepare(
            "DELETE FROM tasks WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ error: "Task not found." });
        }

        res.json({ message: "Task deleted successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to delete task." });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`TaskFlow running at http://localhost:${PORT}`);
});
