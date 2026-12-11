// ==========================================
// STUDYSPACE - DASHBOARD JAVASCRIPT
// ==========================================


// 01. GLOBAL VARIABLES

let currentUser = null;
let studyChart = null;
let toastTimeout = null;

let timerInterval = null;
let timerDeadline = null;
let activeSessionId = null;

const FOCUS_DURATION = 25 * 60;

let remainingSeconds = FOCUS_DURATION;

const DASHBOARD_KEYS = {
    tasks: "studyspaceTasks",
    sessions: "studyspaceSessions",
    timer: "studyspaceDashboardTimer"
};

const ACCENT_COLORS = {
    "#D40000": "#B80000",
    "#2457C5": "#19449E",
    "#7952B3": "#634096",
    "#28754E": "#205F40"
};


// 02. INITIALISE DASHBOARD

document.addEventListener("DOMContentLoaded", function () {

    if (!requireLogin()) return;

    currentUser = getUser();

    if (!currentUser) {
        logout();
        return;
    }

    initialiseGreeting();
    initialiseNavigation();
    initialiseTimer();
    initialiseTasks();
    initialiseCustomization();

    applyAccent(currentUser.accentColor || "#D40000");

    restoreDashboardTimer();

    updateStatistics();
    renderStudyChart();
    renderTasks();
    updateTimerDisplay();

    refreshIcons();

    console.log("StudySpace dashboard ready.");
});


// 03. ICONS

function refreshIcons() {

    if (window.lucide) {
        lucide.createIcons();
    }
}


// 04. PERSONAL STORAGE

function readList(key) {

    try {

        const personalKey = getPersonalStorageKey(key);

        const data = JSON.parse(
            localStorage.getItem(personalKey) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch (error) {

        console.error(error);

        return [];
    }
}

function saveList(key, data) {

    try {

        const personalKey = getPersonalStorageKey(key);

        localStorage.setItem(
            personalKey,
            JSON.stringify(data)
        );

        return true;

    } catch (error) {

        console.error(error);

        showToast("Unable to save data.");

        return false;
    }
}

function getTasks() {
    return readList(DASHBOARD_KEYS.tasks);
}

function getSessions() {
    return getSharedStudySessions();
}

function sameDashboardUser() {

    const activeUser = getUser();

    return Boolean(
        activeUser &&
        currentUser &&
        activeUser.id === currentUser.id
    );
}


// 05. DATE HELPER

function localDateKey(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// 06. PERSONALISED GREETING

function initialiseGreeting() {

    const hour = new Date().getHours();

    let greeting = "Good evening";

    if (hour < 12) {
        greeting = "Good morning";
    } else if (hour < 18) {
        greeting = "Good afternoon";
    }

    const name = currentUser.name || "Student";

    const firstName =
        name.trim().split(/\s+/)[0] || "Student";

    document.getElementById("welcomeGreeting")
        .textContent = `${greeting}, ${firstName}.`;

    document.getElementById("sidebarName")
        .textContent = name;

    renderStudentAvatar("sidebarAvatar", currentUser);

    renderStudentAvatar("profileButton", currentUser);

    document.getElementById("currentDate")
        .textContent = new Date().toLocaleDateString(
            "en-GB",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
}


// 07. NAVIGATION

function initialiseNavigation() {

    const sidebar = document.getElementById("sidebar");

    const overlay = document.getElementById("sidebarOverlay");

    const menuButton = document.getElementById("menuButton");

    function setSidebar(open) {

        sidebar.classList.toggle("open", open);

        overlay.classList.toggle("visible", open);

        menuButton.setAttribute(
            "aria-expanded",
            String(open)
        );
    }

    menuButton.addEventListener("click", function () {

        setSidebar(
            !sidebar.classList.contains("open")
        );
    });

    overlay.addEventListener("click", function () {

        setSidebar(false);
    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            setSidebar(false);
        }
    });

    window.addEventListener("resize", function () {

        if (window.innerWidth > 768) {
            setSidebar(false);
        }
    });

    // Logout

    document.getElementById("logoutButton")
        .addEventListener("click", function () {

            saveDashboardTimer();

            clearInterval(timerInterval);

            logout();
        });

    // Future pages

    document.querySelectorAll("[data-future]")
        .forEach(function (link) {

            link.addEventListener("click", function (event) {

                event.preventDefault();

                showToast("This page is coming soon.");

                setSidebar(false);
            });
        });

    // Profile button

    const profileButton =
        document.getElementById("profileButton");

    profileButton.setAttribute(
        "aria-label",
        "Open My Profile"
    );

    profileButton.addEventListener("click", function () {

        saveDashboardTimer();

        window.location.href = "./profile.html";
    });
}


// 08. WEEKLY STUDY DATA

function getWeeklyStudyData() {

    const today = new Date();

    const monday = new Date(today);

    const dayOffset = (today.getDay() + 6) % 7;

    monday.setDate(today.getDate() - dayOffset);

    monday.setHours(0, 0, 0, 0);

    const sessions = getSessions();

    const weeklyMinutes = [];

    for (let i = 0; i < 7; i++) {

        const date = new Date(monday);

        date.setDate(monday.getDate() + i);

        const key = localDateKey(date);

        const total = sessions
            .filter(session => session.date === key)
            .reduce(
                (sum, session) =>
                    sum + (Number(session.minutes) || 0),
                0
            );

        weeklyMinutes.push(total);
    }

    return weeklyMinutes;
}


// 09. DASHBOARD STATISTICS

function updateStatistics() {

    // Current CGPA

    const cgpa = Object.hasOwn(
        currentUser,
        "academicCGPA"
    )
        ? currentUser.academicCGPA
        : Number(currentUser.cgpa) || null;

    document.getElementById("cgpaValue").textContent =
        cgpa === null
            ? "—"
            : Number(cgpa).toFixed(2);

    // Weekly study hours

    const weeklyMinutes = getWeeklyStudyData()
        .reduce((sum, minutes) => sum + minutes, 0);

    const weeklyHours = weeklyMinutes / 60;

    document.getElementById("studyHoursValue")
        .textContent =
        `${Number(weeklyHours.toFixed(1))}h`;

    document.getElementById("weeklyTotal")
        .textContent =
        `${Number(weeklyHours.toFixed(2))} hours this week`;

    // Pending tasks

    const pendingTasks = getTasks()
        .filter(task => !task.completed)
        .length;

    document.getElementById("pendingTasksValue")
        .textContent = pendingTasks;

    // Today's study minutes

    const todayMinutes = getSessions()
        .filter(session => session.date === localDateKey())
        .reduce(
            (sum, session) =>
                sum + (Number(session.minutes) || 0),
            0
        );

    // Daily study goal

    const goal = Math.max(
        25,
        Number(currentUser.studyGoal) || 120
    );

    const percentage = Math.round(
        todayMinutes / goal * 100
    );

    document.getElementById("goalPercentage")
        .textContent = `${percentage}%`;

    document.getElementById("goalFill")
        .style.width = `${Math.min(percentage, 100)}%`;

    document.getElementById("goalTrack")
        .setAttribute(
            "aria-valuenow",
            String(Math.min(percentage, 100))
        );

    document.getElementById("goalDescription")
        .textContent = `${todayMinutes} / ${goal} minutes`;
}


// 10. STUDY ACTIVITY CHART

function renderStudyChart() {

    if (!window.Chart) {

        document.getElementById("studyChart")
            .classList.add("hidden");

        document.getElementById("chartFallback")
            .classList.remove("hidden");

        return;
    }

    const weeklyData = getWeeklyStudyData()
        .map(minutes =>
            Number((minutes / 60).toFixed(2))
        );

    const accent = Object.hasOwn(
        ACCENT_COLORS,
        currentUser.accentColor
    )
        ? currentUser.accentColor
        : "#D40000";

    const todayIndex = (new Date().getDay() + 6) % 7;

    const colors = weeklyData.map((value, index) =>
        index === todayIndex
            ? accent
            : "#D9D9D9"
    );

    // Update existing chart

    if (studyChart) {

        studyChart.data.datasets[0].data = weeklyData;

        studyChart.data.datasets[0].backgroundColor = colors;

        studyChart.update();

        return;
    }

    // Create new chart

    studyChart = new Chart(
        document.getElementById("studyChart"),
        {
            type: "bar",

            data: {

                labels: [
                    "Mon", "Tue", "Wed",
                    "Thu", "Fri", "Sat", "Sun"
                ],

                datasets: [{
                    label: "Study hours",
                    data: weeklyData,
                    backgroundColor: colors,
                    borderRadius: 7,
                    borderSkipped: false,
                    maxBarThickness: 35
                }]
            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        display: false
                    },

                    tooltip: {

                        callbacks: {

                            label: function (context) {

                                return context.parsed.y +
                                    " hours";
                            }
                        }
                    }
                },

                scales: {

                    x: {

                        grid: {
                            display: false
                        },

                        border: {
                            display: false
                        },

                        ticks: {
                            color: "#777777",

                            font: {
                                family: "Inter",
                                size: 11
                            }
                        }
                    },

                    y: {

                        beginAtZero: true,

                        suggestedMax: 4,

                        border: {
                            display: false
                        },

                        grid: {
                            color: "#EEEEEE"
                        },

                        ticks: {
                            color: "#777777",
                            callback: value => value + "h"
                        }
                    }
                }
            }
        }
    );
}


// ==========================================
// 11. INITIALISE SHARED FOCUS TIMER
// ==========================================

function initialiseTimer() {

    document.getElementById("timerStart")
        .addEventListener("click", function () {

            checkCompletedStudyTimers();

            const timer = getSharedTimer();

            if (timer.state === "running") {

                pauseTimer();

            } else {

                startTimer();
            }
        });

    document.getElementById("timerReset")
        .addEventListener("click", resetTimer);

    document.getElementById("quickFocusButton")
        .addEventListener("click", function () {

            document.getElementById("focusCard")
                .scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

            const timer = getSharedTimer();

            if (timer.state !== "running") {

                startTimer();
            }
        });

    // Synchronise timer changes.

    window.addEventListener(
        "studyspaceTimerUpdated",
        updateTimerDisplay
    );

    // Refresh study statistics when a session is saved.

    window.addEventListener(
        "studyspaceProgressUpdated",
        function () {

            if (!sameDashboardUser()) return;

            updateStatistics();

            renderStudyChart();
        }
    );

    // Show a notification when a session finishes.

    window.addEventListener(
        "studyspaceTimerCompleted",
        function (event) {

            if (!sameDashboardUser()) return;

            updateTimerDisplay();

            if (event.detail.mode === "focus") {

                showToast(
                    "Focus session completed! Take a short break."
                );

            } else {

                showToast(
                    "Break completed! Ready to focus again?"
                );
            }
        }
    );
}


// 12. SAVE TIMER

function saveDashboardTimer() {

    // The shared timer is saved automatically.
    // No separate Dashboard timer is needed.

    if (!sameDashboardUser()) return;

    checkCompletedStudyTimers();
}


// 13. RESTORE SHARED TIMER

function restoreDashboardTimer() {

    if (!sameDashboardUser()) return;

    clearInterval(timerInterval);

    checkCompletedStudyTimers();

    updateTimerDisplay();

    timerInterval = setInterval(
        tickTimer,
        250
    );
}


// 14. START TIMER

function startTimer() {

    if (!sameDashboardUser()) return;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (timer.state === "running") return;

    const started = startSharedTimer(
        timer.subject || "General study"
    );

    if (!started) {

        showToast("Unable to start timer.");

        return;
    }

    updateTimerDisplay();
}


// 15. PAUSE TIMER

function pauseTimer() {

    if (!sameDashboardUser()) return;

    const paused = pauseSharedTimer();

    if (!paused) {

        updateTimerDisplay();

        return;
    }

    updateTimerDisplay();
}


// 16. RESET TIMER

function resetTimer() {

    if (!sameDashboardUser()) return;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (
        timer.state === "running" ||
        timer.state === "paused"
    ) {

        const confirmed = confirm(
            "Reset your current session? " +
            "Unfinished study time will not be recorded."
        );

        if (!confirmed) return;
    }

    if (
        timer.state === "running" &&
        timer.remaining === 0
    ) {

        showToast(
            "Your completed session is waiting to be saved."
        );

        return;
    }

    if (!resetSharedTimer()) {

        showToast("Unable to reset timer.");

        return;
    }

    updateTimerDisplay();

    showToast("Timer reset.");
}


// 17. TIMER COUNTDOWN

function tickTimer() {

    if (!sameDashboardUser()) {

        clearInterval(timerInterval);

        timerInterval = null;

        return;
    }

    checkCompletedStudyTimers();

    updateTimerDisplay();
}


// 18. UPDATE TIMER ICON

function updateTimerIcon(iconName) {

    const button = document.getElementById(
        "timerStart"
    );

    if (button.dataset.icon === iconName) return;

    const oldIcon = button.querySelector("svg, i");

    if (oldIcon) {

        oldIcon.remove();
    }

    const newIcon = document.createElement("i");

    newIcon.setAttribute(
        "data-lucide",
        iconName
    );

    button.prepend(newIcon);

    button.dataset.icon = iconName;

    refreshIcons();
}


// 19. UPDATE TIMER DISPLAY

function updateTimerDisplay() {

    if (!sameDashboardUser()) return;

    const timer = getSharedTimer();

    remainingSeconds = Math.max(
        0,
        timer.remaining
    );

    const minutes = Math.floor(
        remainingSeconds / 60
    );

    const seconds = remainingSeconds % 60;

    const display =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");

    document.getElementById("timerDisplay")
        .textContent = display;

    // Update the circular timer progress.

    const circumference = 2 * Math.PI * 70;

    const progress = timer.total > 0

        ? Math.min(
            1,
            remainingSeconds / timer.total
        )

        : 0;

    document.getElementById("timerProgress")
        .style.strokeDashoffset =
        circumference * (1 - progress);

    // Update the timer status and button.

    let status = "";
    let buttonText = "";
    let iconName = "play";

    if (
        timer.state === "running" &&
        remainingSeconds === 0
    ) {

        status = "SAVING SESSION";

        buttonText = "Please wait";

    } else if (timer.state === "running") {

        status = timer.mode === "focus"

            ? "STAY FOCUSED"

            : "ENJOY YOUR BREAK";

        buttonText = "Pause";

        iconName = "pause";

    } else if (timer.state === "paused") {

        status = "SESSION PAUSED";

        buttonText = "Resume";

    } else {

        status = timer.mode === "focus"

            ? "READY TO FOCUS"

            : "TIME TO RECHARGE";

        buttonText = timer.mode === "focus"

            ? "Start"

            : "Start break";
    }

    document.getElementById("timerStatus")
        .textContent = status;

    document.getElementById("timerButtonText")
        .textContent = buttonText;

    document.getElementById("timerStart")
        .disabled =
        timer.state === "running" &&
        remainingSeconds === 0;

    updateTimerIcon(iconName);
}


// 20. COMPLETE SESSION

function completeSession() {

    // Completed sessions are handled by script.js.
    // This prevents the Dashboard from recording
    // the same session twice.

    checkCompletedStudyTimers();

    updateTimerDisplay();
}


// 21. END OF FOCUS SESSION


// 22. QUICK TASK MANAGEMENT

function initialiseTasks() {

    const form = document.getElementById("quickTaskForm");

    document.getElementById("addTaskButton")
        .addEventListener("click", function () {

            form.classList.toggle("hidden");

            if (!form.classList.contains("hidden")) {

                document.getElementById("taskDeadline")
                    .value = localDateKey();

                document.getElementById("taskTitle")
                    .focus();
            }
        });

    document.getElementById("cancelTaskButton")
        .addEventListener("click", function () {

            form.reset();

            form.classList.add("hidden");
        });

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const title = document.getElementById(
            "taskTitle"
        ).value.trim();

        const deadline = document.getElementById(
            "taskDeadline"
        ).value;

        if (!title || !deadline) {

            showToast(
                "Please enter a task and deadline."
            );

            return;
        }

        const tasks = getTasks();

        tasks.push({

            id: crypto.randomUUID(),

            title: title,

            deadline: deadline,

            subject: "General",

            category: "other",

            priority: "medium",

            completed: false,

            createdAt: new Date().toISOString()
        });

        if (!saveList(DASHBOARD_KEYS.tasks, tasks)) {

            return;
        }

        form.reset();

        form.classList.add("hidden");

        renderTasks();

        updateStatistics();

        showToast("Task added to your workspace.");
    });
}


// 23. RENDER TASKS

function renderTasks() {

    const container = document.getElementById("taskList");

    const tasks = getTasks().sort((a, b) =>

        Number(a.completed) -
        Number(b.completed) ||

        a.deadline.localeCompare(b.deadline)
    );

    container.replaceChildren();

    if (tasks.length === 0) {

        container.innerHTML = `

            <div class="empty-tasks">

                <i data-lucide="clipboard-list"></i>

                <h3>A fresh start.</h3>

                <p>
                    Add your first task and get organised.
                </p>

            </div>
        `;

        refreshIcons();

        return;
    }

    tasks.forEach(function (task) {

        const item = document.createElement("div");

        item.className = "task-item";

        if (task.completed) {

            item.classList.add("task-completed");
        }

        // Task checkbox

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";

        checkbox.className = "task-checkbox";

        checkbox.checked = task.completed;

        checkbox.setAttribute(
            "aria-label",
            "Complete " + task.title
        );

        checkbox.addEventListener("change", function () {

            toggleTask(task.id);
        });

        // Task information

        const info = document.createElement("div");

        info.className = "task-info";

        const title = document.createElement("strong");

        title.textContent = task.title;

        const date = document.createElement("span");

        date.textContent = "Due " +

            new Date(
                task.deadline + "T00:00:00"
            ).toLocaleDateString("en-GB", {

                day: "numeric",

                month: "short",

                year: "numeric"
            });

        if (
            !task.completed &&
            task.deadline < localDateKey()
        ) {

            date.classList.add("overdue");

            date.textContent += " · Overdue";
        }

        info.append(title, date);

        // Delete button

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "task-delete";

        deleteButton.setAttribute(
            "aria-label",
            "Delete " + task.title
        );

        deleteButton.innerHTML =
            '<i data-lucide="trash-2"></i>';

        deleteButton.addEventListener("click", function () {

            deleteTask(task.id);
        });

        item.append(
            checkbox,
            info,
            deleteButton
        );

        container.appendChild(item);
    });

    refreshIcons();
}


// 24. COMPLETE TASK

function toggleTask(id) {

    const tasks = getTasks();

    const task = tasks.find(
        item => item.id === id
    );

    if (!task) return;

    task.completed = !task.completed;

    if (task.completed) {

        task.completedAt = new Date().toISOString();

    } else {

        delete task.completedAt;
    }

    if (!saveList(DASHBOARD_KEYS.tasks, tasks)) {

        renderTasks();

        return;
    }

    renderTasks();

    updateStatistics();

    showToast(
        task.completed
            ? "Task completed. Nice work!"
            : "Task marked as incomplete."
    );
}


// 25. DELETE TASK

function deleteTask(id) {

    if (!confirm(
        "Are you sure you want to delete this task?"
    )) {

        return;
    }

    const tasks = getTasks()
        .filter(task => task.id !== id);

    if (!saveList(DASHBOARD_KEYS.tasks, tasks)) {

        return;
    }

    renderTasks();

    updateStatistics();

    showToast("Task removed.");
}


// 26. CUSTOMISE MY SPACE

function initialiseCustomization() {

    const dialog = document.getElementById(
        "customizeDialog"
    );

    document.getElementById("customizeButton")
        .addEventListener("click", function () {

            document.getElementById("dailyGoalInput")
                .value = currentUser.studyGoal || 120;

            dialog.showModal();
        });

    document.getElementById("closeCustomize")
        .addEventListener("click", function () {

            dialog.close();
        });

    // Accent colours

    document.querySelectorAll(".theme-swatch")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                const color = button.dataset.color;

                if (!Object.hasOwn(ACCENT_COLORS, color)) {

                    return;
                }

                const updatedUser = {

                    ...getUser(),

                    accentColor: color
                };

                if (!saveUser(updatedUser)) {

                    showToast(
                        "Unable to save colour preference."
                    );

                    return;
                }

                currentUser = getUser();

                applyAccent(color);

                renderStudyChart();

                showToast("Workspace colour updated.");
            });
        });

    // Daily study goal

    document.getElementById("goalForm")
        .addEventListener("submit", function (event) {

            event.preventDefault();

            const goal = Number(
                document.getElementById("dailyGoalInput")
                    .value
            );

            if (
                !Number.isInteger(goal) ||
                goal < 25 ||
                goal > 720
            ) {

                showToast(
                    "Choose a goal between 25 and 720 minutes."
                );

                return;
            }

            const updatedUser = {

                ...getUser(),

                studyGoal: goal
            };

            if (!saveUser(updatedUser)) {

                showToast("Unable to save preferences.");

                return;
            }

            currentUser = getUser();

            updateStatistics();

            dialog.close();

            showToast("Your preferences have been saved.");
        });
}


// 27. APPLY ACCENT COLOUR

function applyAccent(color) {

    if (!Object.hasOwn(ACCENT_COLORS, color)) {

        color = "#D40000";
    }

    document.documentElement.style.setProperty(
        "--primary",
        color
    );

    document.documentElement.style.setProperty(
        "--primary-hover",
        ACCENT_COLORS[color]
    );

    document.querySelectorAll(".theme-swatch")
        .forEach(function (button) {

            const selected =
                button.dataset.color === color;

            button.classList.toggle(
                "selected",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        });
}


// 28. TOAST NOTIFICATION

function showToast(message) {

    const toast = document.getElementById("dashboardToast");

    if (!toast) return;

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(function () {

        toast.classList.remove("visible");

    }, 3000);
}


// 29. REFRESH DASHBOARD DATA

function refreshDashboardData() {

    if (!currentUser) return;

    const activeUser = getUser();

    if (!activeUser) {

        clearInterval(timerInterval);

        logout();

        return;
    }

    if (activeUser.id !== currentUser.id) {

        window.location.reload();

        return;
    }

    currentUser = activeUser;

    initialiseGreeting();

    applyAccent(
        currentUser.accentColor || "#D40000"
    );

    if (timerInterval !== null) {

        tickTimer();
    }

    updateStatistics();

    renderStudyChart();

    renderTasks();
}


// 30. SAVE TIMER WHEN LEAVING PAGE

window.addEventListener("pagehide", function () {

    if (!sameDashboardUser()) return;

    saveDashboardTimer();

    clearInterval(timerInterval);
});


// 31. RESTORE TIMER WHEN RETURNING

window.addEventListener("pageshow", function (event) {

    if (event.persisted && currentUser) {

        restoreDashboardTimer();

        refreshDashboardData();
    }
});


// 32. REFRESH WHEN RETURNING TO TAB

document.addEventListener("visibilitychange", function () {

    if (!document.hidden) {

        refreshDashboardData();
    }
});


// ==========================================
// END OF DASHBOARD JAVASCRIPT
// ==========================================
