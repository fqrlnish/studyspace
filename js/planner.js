// ==========================================
// STUDYSPACE - STUDY PLANNER JAVASCRIPT
// ==========================================


// 01. GLOBAL VARIABLES

let plannerUser = null;
let plannerTasks = [];

let selectedDate = plannerDateKey();
let calendarDate = new Date();

let plannerToastTimeout = null;
let notesDirty = false;

const PLANNER_KEYS = {
    tasks: "studyspaceTasks",
    subjects: "studyspaceSubjects",
    notes: "studyspacePlannerNotes"
};

const PLANNER_ACCENTS = {
    "#D40000": "#B80000",
    "#2457C5": "#19449E",
    "#7952B3": "#634096",
    "#28754E": "#205F40"
};

const TASK_CATEGORIES = {
    assignment: "Assignment",
    exam: "Exam",
    revision: "Revision",
    project: "Project",
    personal: "Personal",
    other: "Other"
};

const TASK_PRIORITIES = {
    high: "High",
    medium: "Medium",
    low: "Low"
};

const PRIORITY_ORDER = {
    high: 0,
    medium: 1,
    low: 2
};


// 02. INITIALISE PLANNER

document.addEventListener("DOMContentLoaded", () => {

    if (!requireLogin()) return;

    plannerUser = getUser();

    if (!plannerUser) {
        logout();
        return;
    }

    loadPlannerTasks();

    initialisePlannerProfile();
    initialisePlannerNavigation();
    initialiseCalendar();
    initialiseTaskForm();
    initialiseTaskFilters();
    initialiseNotes();

    renderPlanner();

    refreshPlannerIcons();

    console.log("StudySpace Planner ready.");

});


// 03. HELPER FUNCTIONS

function plannerElement(id) {
    return document.getElementById(id);
}

function refreshPlannerIcons() {

    if (window.lucide) {
        lucide.createIcons();
    }

}

function escapePlannerText(value) {

    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML;

}

function createPlannerId() {

    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);

}

function samePlannerUser() {

    const user = getUser();

    return Boolean(
        user &&
        plannerUser &&
        user.id === plannerUser.id
    );

}


// 04. DATE HELPERS

function plannerDateKey(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function parsePlannerDate(value) {

    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {

        return null;

    }

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime()) ||
        plannerDateKey(date) !== value) {

        return null;

    }

    return date;

}

function formatPlannerDate(value) {

    const date = parsePlannerDate(value);

    if (!date) return "No deadline";

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}

function formatPlannerTime(value) {

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || "")) {
        return "";
    }

    const [hours, minutes] = value.split(":").map(Number);

    const date = new Date();

    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-MY", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

}

function daysUntilDeadline(value) {

    const date = parsePlannerDate(value);

    if (!date) return Infinity;

    const today = new Date();

    const deadlineUTC = Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    return Math.round(
        (deadlineUTC - todayUTC) / 86400000
    );

}


// 05. PERSONAL STORAGE

function readPlannerStorage(key, fallback) {

    try {

        const value = localStorage.getItem(
            getPersonalStorageKey(key)
        );

        return value === null
            ? fallback
            : JSON.parse(value);

    } catch (error) {

        console.error(error);

        return fallback;

    }

}

function savePlannerStorage(key, value) {

    if (!samePlannerUser()) {

        logout();

        return false;

    }

    try {

        localStorage.setItem(
            getPersonalStorageKey(key),
            JSON.stringify(value)
        );

        return true;

    } catch (error) {

        console.error(error);

        showPlannerToast("Unable to save your changes.");

        return false;

    }

}

function readPlannerArray(key) {

    const data = readPlannerStorage(key, []);

    return Array.isArray(data) ? data : [];

}


// 06. NORMALISE DASHBOARD TASKS

// Existing Dashboard tasks may not contain
// categories, priorities or additional notes.

function normalisePlannerTask(task) {

    return {

        ...task,

        title: String(task.title || "Untitled task"),

        subject: String(task.subject || "General"),

        deadline: parsePlannerDate(task.deadline)
            ? task.deadline
            : "",

        time: /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(task.time || "")
            ? task.time
            : "",

        category: Object.hasOwn(TASK_CATEGORIES, task.category)
            ? task.category
            : "other",

        priority: Object.hasOwn(TASK_PRIORITIES, task.priority)
            ? task.priority
            : "medium",

        description: String(task.description || ""),

        completed: task.completed === true

    };

}

function loadPlannerTasks() {

    plannerTasks = readPlannerArray(PLANNER_KEYS.tasks)

        .filter(task =>
            task &&
            typeof task === "object" &&
            typeof task.id === "string"
        )

        .map(normalisePlannerTask);

}

function savePlannerTasks(tasks) {

    if (!savePlannerStorage(PLANNER_KEYS.tasks, tasks)) {
        return false;
    }

    plannerTasks = tasks;

    return true;

}


// 07. PROFILE AND THEME

function initialisePlannerProfile() {

    plannerElement("sidebarName").textContent =
        plannerUser.name || "Student";

    renderStudentAvatar("sidebarAvatar", plannerUser);
    renderStudentAvatar("plannerAvatar", plannerUser);

    const firstName = (plannerUser.name || "Student")
        .trim().split(/\s+/)[0];

    plannerElement("plannerGreeting").textContent =
        `Make today count, ${firstName}.`;

    const accent = Object.hasOwn(
        PLANNER_ACCENTS,
        plannerUser.accentColor
    )
        ? plannerUser.accentColor
        : "#D40000";

    document.documentElement.style.setProperty(
        "--primary", accent
    );

    document.documentElement.style.setProperty(
        "--primary-hover", PLANNER_ACCENTS[accent]
    );

}


// 08. TASK STATUS

function getTaskStatus(task) {

    if (task.completed) return "completed";

    if (!task.deadline) return "pending";

    const due = new Date(
        `${task.deadline}T${task.time || "23:59"}:59`
    );

    return due.getTime() < Date.now()
        ? "overdue"
        : "pending";

}

function comparePlannerTasks(a, b) {

    // Pending tasks first.

    if (a.completed !== b.completed) {
        return Number(a.completed) - Number(b.completed);
    }

    // Earlier deadlines first.

    const dateComparison =
        (a.deadline || "9999-12-31").localeCompare(
            b.deadline || "9999-12-31"
        );

    if (dateComparison !== 0) {
        return dateComparison;
    }

    const timeComparison =
        (a.time || "23:59").localeCompare(
            b.time || "23:59"
        );

    if (timeComparison !== 0) {
        return timeComparison;
    }

    return PRIORITY_ORDER[a.priority] -
        PRIORITY_ORDER[b.priority];

}


// 09. STATISTICS

function renderPlannerStatistics() {

    const total = plannerTasks.length;

    const completed = plannerTasks.filter(
        task => task.completed
    ).length;

    const overdue = plannerTasks.filter(
        task => getTaskStatus(task) === "overdue"
    ).length;

    const upcoming = plannerTasks.filter(task => {

        const days = daysUntilDeadline(task.deadline);

        return getTaskStatus(task) === "pending" &&
            days >= 0 &&
            days <= 7;

    }).length;

    plannerElement("totalTasks").textContent = total;

    plannerElement("completedTasks").textContent = completed;

    plannerElement("upcomingTasks").textContent = upcoming;

    plannerElement("overdueTasks").textContent = overdue;

    plannerElement("taskCountLabel").textContent =
        `${total} ${total === 1 ? "task" : "tasks"} in your planner`;

}


// 10. CALENDAR CONTROLS

function initialiseCalendar() {

    plannerElement("previousMonth").addEventListener("click", () => {

        calendarDate = new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth() - 1,
            1
        );

        renderCalendar();

    });

    plannerElement("nextMonth").addEventListener("click", () => {

        calendarDate = new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth() + 1,
            1
        );

        renderCalendar();

    });

    plannerElement("todayButton").addEventListener("click", () => {

        calendarDate = new Date();

        selectedDate = plannerDateKey();

        renderCalendar();
        renderDailyAgenda();

    });

}


// 11. CALENDAR EVENT COLOURS

function getCalendarDotClass(category) {

    if (category === "assignment" ||
        category === "project") {

        return "assignment-dot";

    }

    if (category === "exam") return "exam-dot";

    if (category === "revision") return "revision-dot";

    return "personal-dot";

}


// 12. RENDER MONTHLY CALENDAR

function renderCalendar() {

    const grid = plannerElement("calendarGrid");

    grid.replaceChildren();

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    plannerElement("calendarMonth").textContent =
        calendarDate.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric"
        });

    const firstDay = new Date(year, month, 1);

    const startOffset = (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(
        year, month + 1, 0
    ).getDate();

    const totalCells = Math.ceil(
        (startOffset + daysInMonth) / 7
    ) * 7;

    const today = plannerDateKey();

    for (let i = 0; i < totalCells; i++) {

        const date = new Date(
            year,
            month,
            i - startOffset + 1
        );

        const key = plannerDateKey(date);

        const tasks = plannerTasks.filter(
            task => task.deadline === key
        );

        const pending = tasks.filter(
            task => !task.completed
        );

        const button = document.createElement("button");

        button.type = "button";
        button.className = "calendar-day";

        button.classList.toggle(
            "outside-month",
            date.getMonth() !== month
        );

        button.classList.toggle("today", key === today);

        button.classList.toggle(
            "selected",
            key === selectedDate
        );

        button.setAttribute(
            "aria-pressed",
            String(key === selectedDate)
        );

        button.setAttribute(
            "aria-label",
            `${formatPlannerDate(key)}, ${tasks.length} tasks, ${pending.length} pending`
        );

        const number = document.createElement("span");

        number.className = "calendar-day-number";

        number.textContent = date.getDate();

        button.appendChild(number);

        const events = document.createElement("span");

        events.className = "calendar-day-events";

        const categories = [...new Set(
            pending.map(task => task.category)
        )];

        categories.slice(0, 4).forEach(category => {

            const dot = document.createElement("span");

            dot.className =
                `calendar-dot ${getCalendarDotClass(category)}`;

            events.appendChild(dot);

        });

        button.appendChild(events);

        if (tasks.length > 0) {

            const count = document.createElement("span");

            count.className = "calendar-event-count";

            count.textContent = pending.length > 0
                ? `${pending.length} pending`
                : "All done";

            button.appendChild(count);

        }

        button.addEventListener("click", () => {

            selectedDate = key;

            calendarDate = new Date(
                date.getFullYear(),
                date.getMonth(),
                1
            );

            renderCalendar();
            renderDailyAgenda();

        });

        grid.appendChild(button);

    }

}


// 13. DAILY AGENDA

function renderDailyAgenda() {

    const date = parsePlannerDate(selectedDate);

    plannerElement("selectedDateLabel").textContent =
        date
            ? date.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long"
            })
            : "Selected date";

    const tasks = plannerTasks

        .filter(task => task.deadline === selectedDate)

        .sort(comparePlannerTasks);

    const container = plannerElement("dailyAgenda");

    container.replaceChildren();

    plannerElement("agendaEmpty").classList.toggle(
        "hidden",
        tasks.length > 0
    );

    tasks.forEach(task => {

        const row = document.createElement("div");

        row.className = "agenda-task";

        row.classList.toggle(
            "completed",
            task.completed
        );

        row.innerHTML = `

            <input type="checkbox"
                   class="planner-task-checkbox"
                   aria-label="Mark task complete"
                   ${task.completed ? "checked" : ""}>

            <div class="agenda-task-info">

                <strong>${escapePlannerText(task.title)}</strong>

                <small>${escapePlannerText(task.subject)}</small>

                <small>
                    ${escapePlannerText(TASK_CATEGORIES[task.category])}
                    ${task.time
                        ? " · " + escapePlannerText(formatPlannerTime(task.time))
                        : ""}
                </small>

                <span class="agenda-priority priority-${task.priority}">
                    ${TASK_PRIORITIES[task.priority]} priority
                </span>

            </div>

            <button class="agenda-edit" type="button"
                    aria-label="Edit task">

                <i data-lucide="pencil"></i>

            </button>

        `;

        row.querySelector("input").addEventListener("change", event => {

            togglePlannerTask(
                task.id,
                event.target.checked
            );

        });

        row.querySelector(".agenda-edit").addEventListener("click", () => {

            openTaskDialog(task);

        });

        container.appendChild(row);

    });

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const percentage = tasks.length > 0
        ? Math.round(completed / tasks.length * 100)
        : 0;

    plannerElement("dailyPercentage").textContent =
        `${percentage}%`;

    plannerElement("dailyProgressFill").style.width =
        `${percentage}%`;

    plannerElement("dailyProgressText").textContent =
        `${completed} of ${tasks.length} tasks completed`;

    refreshPlannerIcons();

}


// 14. UPCOMING DEADLINES

function renderUpcomingTasks() {

    const container = plannerElement("upcomingList");

    container.replaceChildren();

    const tasks = plannerTasks

        .filter(task =>
            task.deadline &&
            getTaskStatus(task) === "pending"
        )

        .sort(comparePlannerTasks)

        .slice(0, 5);

    plannerElement("upcomingEmpty").classList.toggle(
        "hidden",
        tasks.length > 0
    );

    tasks.forEach(task => {

        const date = parsePlannerDate(task.deadline);

        const days = daysUntilDeadline(task.deadline);

        const remaining = days === 0
            ? "Today"
            : days === 1
                ? "Tomorrow"
                : `${days} days left`;

        const row = document.createElement("div");

        row.className = "upcoming-task";

        row.innerHTML = `

            <div class="deadline-date">

                <strong>${date.getDate()}</strong>

                <small>
                    ${date.toLocaleDateString("en-GB", {
                        month: "short"
                    })}
                </small>

            </div>

            <div class="upcoming-task-info">

                <strong>${escapePlannerText(task.title)}</strong>

                <small>${escapePlannerText(task.subject)}</small>

            </div>

            <span class="deadline-remaining ${days <= 1 ? "urgent" : ""}">
                ${remaining}
            </span>

            <button class="agenda-edit" type="button"
                    aria-label="Edit upcoming task">

                <i data-lucide="pencil"></i>

            </button>

        `;

        row.querySelector("button").addEventListener("click", () => {

            openTaskDialog(task);

        });

        container.appendChild(row);

    });

    refreshPlannerIcons();

}


// 15. SUBJECT INTEGRATION

function populatePlannerSubjects(existingSubject = "General") {

    const select = plannerElement("taskSubject");

    select.replaceChildren(
        new Option("General", "General"),
        new Option("Personal", "Personal")
    );

    const subjects = readPlannerArray(
        PLANNER_KEYS.subjects
    );

    const semesters = [...new Set(

        subjects
            .filter(subject => subject && subject.code && subject.name)
            .map(subject => Number(subject.semester))

    )].filter(Number.isFinite)

        .sort((a, b) => b - a);

    semesters.forEach(semester => {

        const group = document.createElement("optgroup");

        group.label = `Semester ${semester}`;

        subjects.filter(subject =>

            subject &&
            subject.code &&
            subject.name &&
            Number(subject.semester) === semester

        ).forEach(subject => {

            const name = `${subject.code} — ${subject.name}`;

            group.appendChild(new Option(name, name));

        });

        select.appendChild(group);

    });

    const exists = Array.from(select.options).some(
        option => option.value === existingSubject
    );

    // Preserve subjects from older or deleted records.

    if (!exists && existingSubject) {

        select.appendChild(
            new Option(existingSubject, existingSubject)
        );

    }

    select.value = existingSubject || "General";

}


// 16. TASK FORM

function initialiseTaskForm() {

    plannerElement("addTaskButton").addEventListener("click", () => {

        openTaskDialog();

    });

    plannerElement("addTableTask").addEventListener("click", () => {

        openTaskDialog();

    });

    plannerElement("addDailyTask").addEventListener("click", () => {

        openTaskDialog(null, selectedDate);

    });

    plannerElement("emptyAgendaAdd").addEventListener("click", () => {

        openTaskDialog(null, selectedDate);

    });

    plannerElement("closeTaskDialog").addEventListener("click", () => {

        plannerElement("taskDialog").close();

    });

    plannerElement("plannerTaskForm").addEventListener(
        "submit",
        saveTaskFromForm
    );

}


// 17. OPEN ADD / EDIT DIALOG

function openTaskDialog(task = null, date = plannerDateKey()) {

    plannerElement("plannerTaskForm").reset();

    showMessage("taskMessage", "");

    plannerElement("taskId").value =
        task?.id || "";

    plannerElement("taskDialogTitle").textContent =
        task ? "Edit your task." : "Plan something great.";

    plannerElement("saveTaskText").textContent =
        task ? "Save changes" : "Create task";

    plannerElement("taskTitle").value =
        task?.title || "";

    populatePlannerSubjects(
        task?.subject || "General"
    );

    plannerElement("taskCategory").value =
        task?.category || "assignment";

    plannerElement("taskPriority").value =
        task?.priority || "medium";

    plannerElement("taskDeadline").value =
        task?.deadline || date;

    plannerElement("taskTime").value =
        task?.time || "";

    plannerElement("taskDescription").value =
        task?.description || "";

    plannerElement("taskDialog").showModal();

    plannerElement("taskTitle").focus();

}


// 18. SAVE NEW OR EDITED TASK

function saveTaskFromForm(event) {

    event.preventDefault();

    const id = plannerElement("taskId").value;

    const title = plannerElement("taskTitle").value.trim();

    const subject = plannerElement("taskSubject").value;

    const category = plannerElement("taskCategory").value;

    const priority = plannerElement("taskPriority").value;

    const deadline = plannerElement("taskDeadline").value;

    const time = plannerElement("taskTime").value;

    const description =
        plannerElement("taskDescription").value.trim();

    if (!title || title.length > 120) {

        showMessage(
            "taskMessage",
            "Please enter a valid task name.",
            "error"
        );

        return;

    }

    if (!parsePlannerDate(deadline)) {

        showMessage(
            "taskMessage",
            "Please select a valid deadline.",
            "error"
        );

        return;

    }

    if (!Object.hasOwn(TASK_CATEGORIES, category) ||
        !Object.hasOwn(TASK_PRIORITIES, priority)) {

        showMessage(
            "taskMessage",
            "Please select a valid category and priority.",
            "error"
        );

        return;

    }

    if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {

        showMessage(
            "taskMessage",
            "Please enter a valid time.",
            "error"
        );

        return;

    }

    if (description.length > 1000) {

        showMessage(
            "taskMessage",
            "Task notes cannot exceed 1000 characters.",
            "error"
        );

        return;

    }

    // Reload the latest records to include
    // changes made from the Dashboard.

    loadPlannerTasks();

    const existing = plannerTasks.find(
        task => task.id === id
    );

    if (id && !existing) {

        showMessage(
            "taskMessage",
            "This task no longer exists.",
            "error"
        );

        return;

    }

    const task = {

        ...existing,

        id: existing?.id || createPlannerId(),

        title,
        subject,
        category,
        priority,
        deadline,
        time,
        description,

        completed: existing?.completed || false,

        createdAt: existing?.createdAt ||
            new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };

    const updated = existing

        ? plannerTasks.map(item =>
            item.id === id ? task : item
        )

        : [...plannerTasks, task];

    if (!savePlannerTasks(updated)) return;

    selectedDate = deadline;

    calendarDate = parsePlannerDate(deadline);

    plannerElement("taskDialog").close();

    renderPlanner();

    showPlannerToast(
        existing ? "Task updated." : "New task added."
    );

}


// 19. COMPLETE OR REOPEN TASK

function togglePlannerTask(id, completed) {

    loadPlannerTasks();

    if (!plannerTasks.some(task => task.id === id)) {

        renderPlanner();

        showPlannerToast("This task no longer exists.");

        return;

    }

    const updated = plannerTasks.map(task => {

        if (task.id !== id) return task;

        return {

            ...task,

            completed,

            completedAt: completed
                ? new Date().toISOString()
                : null,

            updatedAt: new Date().toISOString()

        };

    });

    if (!savePlannerTasks(updated)) {

        renderPlanner();

        return;

    }

    renderPlanner();

    showPlannerToast(

        completed

            ? "Task completed. One step closer!"

            : "Task marked as pending."

    );

}


// 20. DELETE TASK

function deletePlannerTask(id) {

    loadPlannerTasks();

    const task = plannerTasks.find(
        item => item.id === id
    );

    if (!task) {

        renderPlanner();

        return;

    }

    if (!confirm(`Delete "${task.title}"?`)) return;

    const updated = plannerTasks.filter(
        item => item.id !== id
    );

    if (!savePlannerTasks(updated)) return;

    renderPlanner();

    showPlannerToast("Task deleted.");

}


// 21. TASK FILTERS

function initialiseTaskFilters() {

    plannerElement("taskSearch").addEventListener(
        "input",
        renderTaskTable
    );

    [
        "statusFilter",
        "priorityFilter",
        "categoryFilter"

    ].forEach(id => {

        plannerElement(id).addEventListener(
            "change",
            renderTaskTable
        );

    });

}

function getFilteredPlannerTasks() {

    const search = plannerElement("taskSearch")
        .value.trim().toLowerCase();

    const status = plannerElement("statusFilter").value;

    const priority = plannerElement("priorityFilter").value;

    const category = plannerElement("categoryFilter").value;

    return plannerTasks.filter(task => {

        const matchesSearch =

            task.title.toLowerCase().includes(search) ||

            task.subject.toLowerCase().includes(search) ||

            task.description.toLowerCase().includes(search);

        const matchesStatus = status === "all" ||
            getTaskStatus(task) === status;

        const matchesPriority = priority === "all" ||
            task.priority === priority;

        const matchesCategory = category === "all" ||
            task.category === category;

        return matchesSearch &&
            matchesStatus &&
            matchesPriority &&
            matchesCategory;

    }).sort(comparePlannerTasks);

}


// 22. RENDER ALL TASKS TABLE

function renderTaskTable() {

    const tasks = getFilteredPlannerTasks();

    const tbody = plannerElement("taskTableBody");

    tbody.replaceChildren();

    plannerElement("taskTableEmpty").classList.toggle(
        "hidden",
        tasks.length > 0
    );

    plannerElement("tableEmptyTitle").textContent =
        plannerTasks.length === 0
            ? "Your planner is empty."
            : "No matching tasks.";

    plannerElement("tableEmptyDescription").textContent =
        plannerTasks.length === 0
            ? "Add your first task and start planning."
            : "Try changing your search or filters.";

    tasks.forEach(task => {

        const status = getTaskStatus(task);

        const row = document.createElement("tr");

        row.classList.toggle(
            "completed-row",
            task.completed
        );

        row.innerHTML = `

            <td>

                <input type="checkbox"
                       class="planner-task-checkbox"
                       aria-label="Mark task complete"
                       ${task.completed ? "checked" : ""}>

            </td>

            <td>

                <strong class="table-task-title">
                    ${escapePlannerText(task.title)}
                </strong>

                <small class="table-task-subject">
                    ${escapePlannerText(task.subject)}
                </small>

                ${task.description ? `

                    <small class="table-task-description">
                        ${escapePlannerText(task.description)}
                    </small>

                ` : ""}

            </td>

            <td>

                <span class="task-category">
                    ${TASK_CATEGORIES[task.category]}
                </span>

            </td>

            <td class="table-deadline">

                ${escapePlannerText(formatPlannerDate(task.deadline))}

                ${task.time ? `

                    <small>
                        ${escapePlannerText(formatPlannerTime(task.time))}
                    </small>

                ` : ""}

            </td>

            <td>

                <span class="task-priority priority-${task.priority}">
                    ${TASK_PRIORITIES[task.priority]}
                </span>

            </td>

            <td>

                <span class="task-status status-${status}">
                    ${status.charAt(0).toUpperCase() + status.slice(1)}
                </span>

            </td>

            <td>

                <div class="task-table-actions">

                    <button type="button" class="task-action"
                            data-action="edit" aria-label="Edit task">

                        <i data-lucide="pencil"></i>

                    </button>

                    <button type="button" class="task-action delete"
                            data-action="delete" aria-label="Delete task">

                        <i data-lucide="trash-2"></i>

                    </button>

                </div>

            </td>

        `;

        row.querySelector("input").addEventListener("change", event => {

            togglePlannerTask(
                task.id,
                event.target.checked
            );

        });

        row.querySelector('[data-action="edit"]')

            .addEventListener("click", () => {

                openTaskDialog(task);

            });

        row.querySelector('[data-action="delete"]')

            .addEventListener("click", () => {

                deletePlannerTask(task.id);

            });

        tbody.appendChild(row);

    });

    plannerElement("tableSummary").textContent =
        `Showing ${tasks.length} of ${plannerTasks.length} tasks`;

    refreshPlannerIcons();

}


// 23. PERSONAL NOTES

function initialiseNotes() {

    const notes = readPlannerStorage(
        PLANNER_KEYS.notes,
        ""
    );

    plannerElement("personalNotes").value =
        typeof notes === "string" ? notes : "";

    plannerElement("personalNotes").addEventListener("input", () => {

        notesDirty = true;

        plannerElement("notesStatus").textContent =
            "Unsaved changes";

    });

    plannerElement("saveNotes").addEventListener(
        "click",
        savePersonalNotes
    );

}

function savePersonalNotes() {

    const notes = plannerElement("personalNotes").value;

    if (notes.length > 5000) {

        showPlannerToast("Notes cannot exceed 5000 characters.");

        return false;

    }

    if (!savePlannerStorage(
        PLANNER_KEYS.notes,
        notes
    )) return false;

    notesDirty = false;

    plannerElement("notesStatus").textContent =
        "All changes saved";

    showPlannerToast("Your note has been saved.");

    return true;

}


// 24. RENDER ENTIRE PLANNER

function renderPlanner() {

    renderPlannerStatistics();

    renderCalendar();

    renderDailyAgenda();

    renderUpcomingTasks();

    renderTaskTable();

    refreshPlannerIcons();

}


// 25. SIDEBAR NAVIGATION

function initialisePlannerNavigation() {

    const sidebar = plannerElement("sidebar");

    const overlay = plannerElement("sidebarOverlay");

    const menuButton = plannerElement("menuButton");

    function setSidebar(open) {

        sidebar.classList.toggle("open", open);

        overlay.classList.toggle("visible", open);

        menuButton.setAttribute(
            "aria-expanded",
            String(open)
        );

    }

    menuButton.addEventListener("click", () => {

        setSidebar(
            !sidebar.classList.contains("open")
        );

    });

    overlay.addEventListener("click", () => {

        setSidebar(false);

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            setSidebar(false);
        }

    });

    window.addEventListener("resize", () => {

        if (window.innerWidth > 768) {
            setSidebar(false);
        }

    });

    document.querySelectorAll("[data-future]")

        .forEach(link => {

            link.addEventListener("click", event => {

                event.preventDefault();

                showPlannerToast("This page is coming soon.");

                setSidebar(false);

            });

        });

    plannerElement("logoutButton").addEventListener("click", () => {

        if (notesDirty) {

            if (!confirm("Leave without saving your notes?")) {
                return;
            }

            notesDirty = false;

        }

        logout();

    });

}


// 26. UNSAVED NOTES WARNING

window.addEventListener("beforeunload", event => {

    if (!notesDirty) return;

    event.preventDefault();

    event.returnValue = "";

});


// 27. REFRESH SHARED DATA

function refreshPlannerData() {

    if (!plannerUser) return;

    if (!samePlannerUser()) {

        notesDirty = false;

        logout();

        return;

    }

    plannerUser = getUser();

    loadPlannerTasks();

    initialisePlannerProfile();

    if (!notesDirty) {

        const notes = readPlannerStorage(
            PLANNER_KEYS.notes,
            ""
        );

        plannerElement("personalNotes").value =
            typeof notes === "string" ? notes : "";

    }

    renderPlanner();

}

document.addEventListener("visibilitychange", () => {

    if (document.visibilityState === "visible") {

        refreshPlannerData();

    }

});

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        refreshPlannerData();

    }

});

window.addEventListener("storage", event => {

    if (!plannerUser || !samePlannerUser()) return;

    if (event.key === getPersonalStorageKey(PLANNER_KEYS.tasks)) {

        loadPlannerTasks();

        renderPlanner();

    }

});

// Update deadline statuses while the page remains open.

setInterval(() => {

    if (!plannerUser || !samePlannerUser()) return;

    if (document.visibilityState !== "visible") return;

    renderPlannerStatistics();

    renderUpcomingTasks();

    renderTaskTable();

}, 60000);


// 28. TOAST NOTIFICATIONS

function showPlannerToast(message) {

    const toast = plannerElement("plannerToast");

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(plannerToastTimeout);

    plannerToastTimeout = setTimeout(() => {

        toast.classList.remove("visible");

    }, 3500);

}

// END OF STUDY PLANNER JAVASCRIPT
