// ==========================================
// STUDYSPACE - MY PROGRESS JAVASCRIPT
// ==========================================


// 01. GLOBAL VARIABLES

let progressUser = null;

let progressSessions = [];
let progressTasks = [];
let progressSubjects = [];
let progressSemesters = [];

let progressPeriod = "week";
let visibleSessionCount = 10;
let progressToastTimeout = null;

let activityChart = null;
let subjectChart = null;
let academicProgressChart = null;

const PROGRESS_KEYS = {
    sessions: "studyspaceSessions",
    tasks: "studyspaceTasks",
    subjects: "studyspaceSubjects",
    semesters: "studyspaceSemesters"
};

const PROGRESS_ACCENTS = {
    "#D40000": "#B80000",
    "#2457C5": "#19449E",
    "#7952B3": "#634096",
    "#28754E": "#205F40"
};

const PROGRESS_GRADE_POINTS = {
    "A+": 4.00,
    "A": 4.00,
    "A-": 3.67,
    "B+": 3.33,
    "B": 3.00,
    "B-": 2.67,
    "C+": 2.33,
    "C": 2.00,
    "C-": 1.67,
    "D+": 1.33,
    "D": 1.00,
    "E": 0.67,
    "F": 0.00
};


// 02. INITIALISE PAGE

document.addEventListener("DOMContentLoaded", () => {

    if (!requireLogin()) return;

    progressUser = getUser();

    if (!progressUser) {
        logout();
        return;
    }

    loadProgressData();

    initialiseProgressProfile();
    initialiseProgressNavigation();
    initialisePeriodFilters();
    initialiseHistoryFilters();

    progressElement("refreshProgress")
        .addEventListener("click", () => {

            refreshProgressData();

            showProgressToast("Your progress is up to date.");

        });

    renderProgress();

    refreshProgressIcons();

    console.log("StudySpace My Progress ready.");

});


// 03. HELPER FUNCTIONS

function progressElement(id) {
    return document.getElementById(id);
}

function refreshProgressIcons() {

    if (window.lucide) {
        lucide.createIcons();
    }

}

function escapeProgressText(value) {

    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML;

}

function getProgressAccent() {

    return Object.hasOwn(
        PROGRESS_ACCENTS,
        progressUser?.accentColor
    )
        ? progressUser.accentColor
        : "#D40000";

}

function formatProgressDuration(minutes) {

    const total = Math.max(
        0,
        Math.round(Number(minutes) || 0)
    );

    const hours = Math.floor(total / 60);
    const remaining = total % 60;

    if (hours === 0) {
        return `${remaining}m`;
    }

    if (remaining === 0) {
        return `${hours}h`;
    }

    return `${hours}h ${remaining}m`;

}

function formatProgressGPA(value) {

    if (value === null ||
        value === undefined ||
        !Number.isFinite(Number(value))) {

        return "—";

    }

    return Number(value).toFixed(2);

}

function progressDateKey(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function parseProgressDate(value) {

    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {

        return null;

    }

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime()) ||
        progressDateKey(date) !== value) {

        return null;

    }

    return date;

}

function formatProgressDate(value) {

    const date = parseProgressDate(value);

    return date

        ? date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        })

        : "Unknown date";

}

function getProgressWeekStart() {

    const date = new Date();

    date.setHours(0, 0, 0, 0);

    const offset = (date.getDay() + 6) % 7;

    date.setDate(date.getDate() - offset);

    return date;

}


// 04. READ SHARED STORAGE

function readProgressArray(key) {

    try {

        const raw = localStorage.getItem(
            getPersonalStorageKey(key)
        );

        const data = JSON.parse(raw || "[]");

        return Array.isArray(data) ? data : [];

    } catch (error) {

        console.error("Unable to read progress data:", error);

        return [];

    }

}

function normaliseProgressSession(session) {

    if (!session || typeof session !== "object") {
        return null;
    }

    // Support the shared Dashboard session format
    // and common Study Room duration field names.

    const minutes = Number(
        session.minutes ??
        session.durationMinutes ??
        session.duration ??
        0
    );

    if (!Number.isFinite(minutes) || minutes <= 0) {
        return null;
    }

    const mode = String(
        session.mode ?? session.type ?? ""
    ).toLowerCase();

    // Breaks should not count as focus time.

    if (mode.includes("break") ||
        mode === "rest" ||
        session.completed === false ||
        session.status === "cancelled") {

        return null;

    }

    let date = session.date;

    if (!parseProgressDate(date)) {

        const timestamp = session.completedAt ||
            session.createdAt ||
            session.date;

        if (!timestamp) return null;

        const parsed = new Date(timestamp);

        if (Number.isNaN(parsed.getTime())) {
            return null;
        }

        date = progressDateKey(parsed);

    }

    return {

        ...session,

        minutes,

        date,

        subject: String(
            session.subject ||
            session.subjectName ||
            "General study"
        )

    };

}

function loadProgressData() {

    progressSessions = getSharedStudySessions();

    progressSessions = readProgressArray(
        PROGRESS_KEYS.sessions
    ).map(normaliseProgressSession)

        .filter(Boolean);

    progressTasks = readProgressArray(
        PROGRESS_KEYS.tasks
    ).filter(task =>
        task && typeof task === "object"
    );

    progressSubjects = readProgressArray(
        PROGRESS_KEYS.subjects
    ).filter(subject =>
        subject && typeof subject === "object"
    );

    progressSemesters = readProgressArray(
        PROGRESS_KEYS.semesters
    ).filter(record =>
        record && typeof record === "object"
    );

}


// 05. PROFILE AND ACCENT THEME

function initialiseProgressProfile() {

    progressElement("sidebarName").textContent =
        progressUser.name || "Student";

    renderStudentAvatar("sidebarAvatar", progressUser);

    renderStudentAvatar("progressAvatar", progressUser);

    const firstName = (progressUser.name || "Student")
        .trim().split(/\s+/)[0];

    progressElement("progressGreeting").textContent =
        `Look how far you've come, ${firstName}.`;

    const accent = getProgressAccent();

    document.documentElement.style.setProperty(
        "--primary", accent
    );

    document.documentElement.style.setProperty(
        "--primary-hover",
        PROGRESS_ACCENTS[accent]
    );

}


// 06. PERIOD FILTERS

function initialisePeriodFilters() {

    document.querySelectorAll("[data-period]")

        .forEach(button => {

            button.addEventListener("click", () => {

                progressPeriod = button.dataset.period;

                visibleSessionCount = 10;

                document.querySelectorAll("[data-period]")

                    .forEach(item => {

                        const active =
                            item.dataset.period === progressPeriod;

                        item.classList.toggle("active", active);

                        item.setAttribute(
                            "aria-pressed",
                            String(active)
                        );

                    });

                renderProgress();

            });

        });

}

function getFilteredProgressSessions() {

    const today = progressDateKey();

    let start = "";

    if (progressPeriod === "week") {

        start = progressDateKey(
            getProgressWeekStart()
        );

    } else if (progressPeriod === "month") {

        const date = new Date();

        start = progressDateKey(
            new Date(
                date.getFullYear(),
                date.getMonth(),
                1
            )
        );

    }

    return progressSessions.filter(session => {

        return session.date <= today &&
            (!start || session.date >= start);

    });

}

function updatePeriodDescription() {

    const descriptions = {

        week: "Your activity this week",

        month: "Your activity this month",

        all: "Your complete study journey"

    };

    progressElement("periodDescription").textContent =
        descriptions[progressPeriod];

}


// 07. ACADEMIC CALCULATIONS

function getProgressAcademicHistory() {

    const semesters = [...new Set([

        ...progressSubjects.map(
            subject => Number(subject.semester)
        ),

        ...progressSemesters.map(
            record => Number(record.semester)
        )

    ])].filter(number =>
        Number.isInteger(number) && number > 0
    ).sort((a, b) => a - b);

    let cumulativePoints = 0;
    let cumulativeCredits = 0;

    return semesters.map(semester => {

        const record = progressSemesters.find(
            item => Number(item.semester) === semester
        );

        const subjects = progressSubjects.filter(
            item => Number(item.semester) === semester
        );

        let credits = 0;
        let points = 0;

        // Quick-entry semester results take priority.
        // This avoids counting the same semester twice.

        if (record?.mode === "quick") {

            const gpa = Number(record.gpa);
            const recordedCredits = Number(record.credits);

            if (record.gpa !== null &&
                Number.isFinite(gpa) &&
                gpa >= 0 &&
                gpa <= 4 &&
                Number.isFinite(recordedCredits) &&
                recordedCredits > 0) {

                credits = recordedCredits;

                points = gpa * credits;

            }

        } else {

            subjects.forEach(subject => {

                const subjectCredits = Number(subject.credits);

                if (!Object.hasOwn(
                    PROGRESS_GRADE_POINTS,
                    subject.grade
                )) return;

                if (!Number.isFinite(subjectCredits) ||
                    subjectCredits <= 0) return;

                credits += subjectCredits;

                points += PROGRESS_GRADE_POINTS[
                    subject.grade
                ] * subjectCredits;

            });

        }

        cumulativePoints += points;
        cumulativeCredits += credits;

        return {

            semester,

            credits,

            gpa: credits > 0
                ? points / credits
                : null,

            cgpa: cumulativeCredits > 0
                ? cumulativePoints / cumulativeCredits
                : null,

            cumulativeCredits

        };

    });

}

function getCurrentProgressCGPA(history) {

    if (history.length > 0) {

        return history[history.length - 1].cgpa;

    }

    if (Object.hasOwn(progressUser, "academicCGPA")) {

        return progressUser.academicCGPA;

    }

    const profileCGPA = Number(progressUser.cgpa);

    return Number.isFinite(profileCGPA) &&
        profileCGPA > 0 &&
        profileCGPA <= 4

        ? profileCGPA
        : null;

}


// 08. OVERVIEW STATISTICS

function renderProgressStatistics(sessions, history) {

    const totalMinutes = sessions.reduce(
        (sum, session) => sum + session.minutes,
        0
    );

    const completedTasks = progressTasks.filter(
        task => task.completed === true
    ).length;

    const taskPercentage = progressTasks.length > 0

        ? Math.round(
            completedTasks / progressTasks.length * 100
        )

        : 0;

    progressElement("totalStudyTime").textContent =
        formatProgressDuration(totalMinutes);

    progressElement("totalSessions").textContent =
        sessions.length;

    progressElement("currentCGPA").textContent =
        formatProgressGPA(
            getCurrentProgressCGPA(history)
        );

    progressElement("taskCompletion").textContent =
        `${taskPercentage}%`;

    progressElement("taskCompletionDescription").textContent =
        `${completedTasks} of ${progressTasks.length} total tasks`;

    progressElement("studyTimeDescription").textContent =
        progressPeriod === "week"
            ? "Recorded this week"
            : progressPeriod === "month"
                ? "Recorded this month"
                : "All recorded focus time";

    progressElement("taskProgressPercentage").textContent =
        `${taskPercentage}%`;

    progressElement("taskProgressFill").style.width =
        `${taskPercentage}%`;

    progressElement("taskProgressText").textContent =
        `${completedTasks} of ${progressTasks.length} tasks completed`;

}


// 09. DAILY STUDY GOAL

function renderDailyStudyGoal() {

    const today = progressDateKey();

    const todayMinutes = progressSessions

        .filter(session => session.date === today)

        .reduce(
            (sum, session) => sum + session.minutes,
            0
        );

    const storedGoal = Number(progressUser.studyGoal);

    const goal = Number.isFinite(storedGoal) &&
        storedGoal > 0

        ? storedGoal
        : 120;

    const percentage = Math.round(
        todayMinutes / goal * 100
    );

    const circumference = 2 * Math.PI * 67;

    const offset = circumference *
        (1 - Math.min(percentage, 100) / 100);

    progressElement("dailyGoalRing").style.strokeDasharray =
        circumference;

    progressElement("dailyGoalRing").style.strokeDashoffset =
        offset;

    progressElement("dailyGoalPercentage").textContent =
        `${percentage}%`;

    progressElement("dailyGoalTime").textContent =
        `${formatProgressDuration(todayMinutes)} / ${formatProgressDuration(goal)}`;

    const remaining = Math.max(
        0,
        goal - todayMinutes
    );

    progressElement("dailyGoalMessage").textContent =
        remaining === 0

            ? "You've reached today's study goal. Enjoy a well-earned break."

            : `${formatProgressDuration(remaining)} left to reach today's goal.`;

}


// 10. STUDY ACTIVITY DATA

function getActivityChartData(sessions) {

    const labels = [];
    const values = [];

    const totals = {};

    sessions.forEach(session => {

        totals[session.date] =
            (totals[session.date] || 0) +
            session.minutes;

    });

    if (progressPeriod === "week") {

        const start = getProgressWeekStart();

        for (let i = 0; i < 7; i++) {

            const date = new Date(start);

            date.setDate(start.getDate() + i);

            labels.push(
                date.toLocaleDateString("en-GB", {
                    weekday: "short"
                })
            );

            values.push(
                (totals[progressDateKey(date)] || 0) / 60
            );

        }

        return { labels, values };

    }

    if (progressPeriod === "month") {

        const now = new Date();

        const days = new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            0
        ).getDate();

        for (let day = 1; day <= days; day++) {

            const date = new Date(
                now.getFullYear(),
                now.getMonth(),
                day
            );

            labels.push(String(day));

            values.push(
                (totals[progressDateKey(date)] || 0) / 60
            );

        }

        return { labels, values };

    }

    // All-time data is grouped by calendar month.

    const monthlyTotals = {};

    sessions.forEach(session => {

        const month = session.date.slice(0, 7);

        monthlyTotals[month] =
            (monthlyTotals[month] || 0) +
            session.minutes;

    });

    const months = Object.keys(monthlyTotals).sort();

    months.forEach(month => {

        const date = new Date(`${month}-01T00:00:00`);

        labels.push(
            date.toLocaleDateString("en-GB", {
                month: "short",
                year: "2-digit"
            })
        );

        values.push(monthlyTotals[month] / 60);

    });

    return { labels, values };

}


// 11. STUDY ACTIVITY CHART

function renderActivityChart(sessions) {

    if (activityChart) {

        activityChart.destroy();
        activityChart = null;

    }

    const canvas = progressElement("activityChart");

    const container = canvas.parentElement;

    const empty = progressElement("activityEmpty");

    const hasData = sessions.length > 0;

    const available = Boolean(window.Chart);

    container.classList.toggle(
        "hidden",
        !hasData || !available
    );

    empty.classList.toggle(
        "hidden",
        hasData && available
    );

    empty.querySelector("h3").textContent =
        hasData
            ? "Chart unavailable."
            : "Your journey starts here.";

    empty.querySelector("p").textContent =
        hasData
            ? "Check your internet connection and refresh."
            : "Complete a focus session to see your study activity.";

    progressElement("activityDescription").textContent =
        progressPeriod === "all"
            ? "Your monthly focus hours"
            : "Your daily focus hours";

    if (!hasData || !available) return;

    const data = getActivityChartData(sessions);

    const accent = getProgressAccent();

    const maximum = Math.max(...data.values);

    activityChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: data.labels,

            datasets: [{

                label: "Study hours",

                data: data.values,

                backgroundColor: data.values.map(value =>
                    value === maximum && value > 0
                        ? accent
                        : "#D9D9D9"
                ),

                borderRadius: 6,

                borderSkipped: false,

                maxBarThickness: 35

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            animation: {
                duration: 450
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            formatProgressDuration(
                                context.raw * 60
                            )

                    }

                }

            },

            scales: {

                x: {

                    grid: {
                        display: false
                    },

                    ticks: {
                        color: "#888888",
                        maxTicksLimit: 15,
                        font: {
                            size: 10
                        }
                    }

                },

                y: {

                    beginAtZero: true,

                    suggestedMax: 1,

                    grid: {
                        color: "#EEEEEE"
                    },

                    ticks: {

                        color: "#888888",

                        callback: value => `${value}h`

                    }

                }

            }

        }

    });

}


// 12. SUBJECT BREAKDOWN CHART

function renderSubjectChart(sessions) {

    if (subjectChart) {

        subjectChart.destroy();
        subjectChart = null;

    }

    const canvas = progressElement("subjectChart");

    const container = canvas.parentElement;

    const legend = progressElement("subjectLegend");

    const empty = progressElement("subjectEmpty");

    legend.replaceChildren();

    const totals = new Map();

    sessions.forEach(session => {

        totals.set(

            session.subject,

            (totals.get(session.subject) || 0) +
                session.minutes

        );

    });

    let entries = [...totals.entries()]

        .sort((a, b) => b[1] - a[1]);

    // Keep the chart readable when there are many subjects.

    if (entries.length > 6) {

        const otherMinutes = entries.slice(5)

            .reduce((sum, entry) => sum + entry[1], 0);

        entries = [

            ...entries.slice(0, 5),

            ["Other subjects", otherMinutes]

        ];

    }

    const hasData = entries.length > 0;

    const available = Boolean(window.Chart);

    container.classList.toggle(
        "hidden",
        !hasData || !available
    );

    empty.classList.toggle("hidden", hasData);

    if (!hasData) return;

    const colors = [

        getProgressAccent(),

        "#171717",

        "#777777",

        "#AAAAAA",

        "#D9D9D9",

        "#B8ADA1"

    ];

    const totalMinutes = entries.reduce(
        (sum, entry) => sum + entry[1],
        0
    );

    entries.forEach(([subject, minutes], index) => {

        const row = document.createElement("div");

        row.className = "subject-legend-row";

        const dot = document.createElement("span");

        dot.className = "subject-legend-dot";

        dot.style.backgroundColor = colors[index];

        const name = document.createElement("span");

        name.className = "subject-legend-name";

        name.textContent = subject;

        const value = document.createElement("strong");

        value.className = "subject-legend-value";

        const percentage = Math.round(
            minutes / totalMinutes * 100
        );

        value.textContent =
            `${formatProgressDuration(minutes)} · ${percentage}%`;

        row.append(dot, name, value);

        legend.appendChild(row);

    });

    if (!available) return;

    // Custom text inside the doughnut chart.

    const centerText = {

        id: "studyCenterText",

        afterDraw(chart) {

            const { ctx, chartArea } = chart;

            const x = (
                chartArea.left + chartArea.right
            ) / 2;

            const y = (
                chartArea.top + chartArea.bottom
            ) / 2;

            ctx.save();

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillStyle = "#171717";
            ctx.font = "800 22px Plus Jakarta Sans, sans-serif";

            ctx.fillText(
                formatProgressDuration(totalMinutes),
                x,
                y - 7
            );

            ctx.fillStyle = "#888888";
            ctx.font = "11px Inter, sans-serif";

            ctx.fillText("Study time", x, y + 17);

            ctx.restore();

        }

    };

    subjectChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: entries.map(entry => entry[0]),

            datasets: [{

                data: entries.map(entry => entry[1]),

                backgroundColor: colors.slice(
                    0,
                    entries.length
                ),

                borderColor: "#FFFFFF",

                borderWidth: 3,

                hoverOffset: 4

            }]

        },

        plugins: [centerText],

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "76%",

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            `${context.label}: ${formatProgressDuration(context.raw)}`

                    }

                }

            }

        }

    });

}


// 13. PRODUCTIVITY INSIGHTS

function renderProductivityInsights(sessions) {

    const totals = new Map();

    sessions.forEach(session => {

        totals.set(

            session.date,

            (totals.get(session.date) || 0) +
                session.minutes

        );

    });

    const sortedDays = [...totals.entries()]

        .sort((a, b) =>

            b[1] - a[1] ||
            b[0].localeCompare(a[0])

        );

    if (sortedDays.length > 0) {

        const [date, minutes] = sortedDays[0];

        const parsed = parseProgressDate(date);

        progressElement("productiveDay").textContent =
            parsed.toLocaleDateString("en-GB", {
                weekday: "long"
            });

        progressElement("productiveDayTime").textContent =
            `${formatProgressDuration(minutes)} on ${formatProgressDate(date)}`;

    } else {

        progressElement("productiveDay").textContent = "—";

        progressElement("productiveDayTime").textContent =
            "No study activity yet";

    }

    const totalMinutes = sessions.reduce(
        (sum, session) => sum + session.minutes,
        0
    );

    const average = sessions.length > 0
        ? totalMinutes / sessions.length
        : 0;

    progressElement("averageSession").textContent =
        formatProgressDuration(average);

    progressElement("activeDays").textContent =
        `${totals.size} ${totals.size === 1 ? "day" : "days"}`;

}


// 14. ACADEMIC GROWTH CHART

function renderAcademicProgress(history) {

    if (academicProgressChart) {

        academicProgressChart.destroy();
        academicProgressChart = null;

    }

    const graded = history.filter(
        record => record.gpa !== null
    );

    const latest = graded.length > 0

        ? graded[graded.length - 1]

        : null;

    const best = graded.length > 0

        ? Math.max(...graded.map(record => record.gpa))

        : null;

    const credits = history.length > 0

        ? history[history.length - 1].cumulativeCredits

        : 0;

    progressElement("latestGPA").textContent =
        formatProgressGPA(latest?.gpa);

    progressElement("bestGPA").textContent =
        formatProgressGPA(best);

    progressElement("gradedCredits").textContent =
        credits;

    const canvas = progressElement("academicProgressChart");

    const container = canvas.parentElement;

    const empty = progressElement("academicEmpty");

    const hasData = graded.length > 0;

    const available = Boolean(window.Chart);

    container.classList.toggle(
        "hidden",
        !hasData || !available
    );

    empty.classList.toggle(
        "hidden",
        hasData && available
    );

    empty.querySelector("h3").textContent =
        hasData
            ? "Chart unavailable."
            : "Make room for academic growth.";

    empty.querySelector("p").textContent =
        hasData
            ? "Check your internet connection and refresh."
            : "Add your semester results in Academics to get started.";

    if (!hasData || !available) return;

    academicProgressChart = new Chart(canvas, {

        type: "line",

        data: {

            labels: history.map(
                record => `Sem ${record.semester}`
            ),

            datasets: [

                {

                    label: "GPA",

                    data: history.map(
                        record => record.gpa
                    ),

                    borderColor: getProgressAccent(),

                    backgroundColor: getProgressAccent(),

                    borderWidth: 2.5,

                    pointRadius: 5,

                    pointHoverRadius: 7,

                    tension: .3,

                    spanGaps: false

                },

                {

                    label: "CGPA",

                    data: history.map(
                        record => record.cgpa
                    ),

                    borderColor: "#171717",

                    backgroundColor: "#171717",

                    borderDash: [6, 5],

                    borderWidth: 2,

                    pointRadius: 4,

                    tension: .3,

                    spanGaps: false

                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            interaction: {

                mode: "index",

                intersect: false

            },

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        usePointStyle: true,

                        padding: 20,

                        font: {
                            size: 11
                        }

                    }

                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            `${context.dataset.label}: ${formatProgressGPA(context.raw)}`

                    }

                }

            },

            scales: {

                x: {

                    grid: {
                        display: false
                    }

                },

                y: {

                    min: 0,

                    max: 4,

                    ticks: {
                        stepSize: 1
                    },

                    grid: {
                        color: "#EEEEEE"
                    }

                }

            }

        }

    });

}


// 15. SESSION HISTORY FILTERS

function initialiseHistoryFilters() {

    progressElement("sessionSearch")

        .addEventListener("input", () => {

            visibleSessionCount = 10;

            renderSessionHistory();

        });

    progressElement("sessionSort")

        .addEventListener("change", () => {

            visibleSessionCount = 10;

            renderSessionHistory();

        });

    progressElement("loadMoreSessions")

        .addEventListener("click", () => {

            visibleSessionCount += 10;

            renderSessionHistory();

        });

}

function getSessionTimestamp(session) {

    const timestamp = Date.parse(
        session.completedAt || `${session.date}T00:00:00`
    );

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;

}


// 16. RENDER SESSION HISTORY

function renderSessionHistory() {

    const periodSessions = getFilteredProgressSessions();

    const search = progressElement("sessionSearch")
        .value.trim().toLowerCase();

    const sort = progressElement("sessionSort").value;

    const sessions = periodSessions.filter(session =>

        session.subject.toLowerCase().includes(search)

    );

    sessions.sort((a, b) => {

        if (sort === "oldest") {

            return getSessionTimestamp(a) -
                getSessionTimestamp(b);

        }

        if (sort === "longest") {

            return b.minutes - a.minutes;

        }

        return getSessionTimestamp(b) -
            getSessionTimestamp(a);

    });

    const tbody = progressElement("sessionTableBody");

    tbody.replaceChildren();

    const visible = sessions.slice(
        0,
        visibleSessionCount
    );

    visible.forEach(session => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>

                <div class="session-subject">

                    <span class="session-subject-icon">
                        <i data-lucide="book-open"></i>
                    </span>

                    <span>
                        ${escapeProgressText(session.subject)}
                    </span>

                </div>

            </td>

            <td>
                ${escapeProgressText(formatProgressDate(session.date))}
            </td>

            <td>
                ${formatProgressDuration(session.minutes)}
            </td>

            <td>

                <span class="session-status">

                    <i data-lucide="circle-check"></i>

                    Completed

                </span>

            </td>

        `;

        tbody.appendChild(row);

    });

    progressElement("sessionEmpty").classList.toggle(
        "hidden",
        sessions.length > 0
    );

    progressElement("sessionEmptyTitle").textContent =
        periodSessions.length > 0

            ? "No matching sessions."

            : "No sessions in this period.";

    progressElement("sessionEmptyDescription").textContent =
        periodSessions.length > 0

            ? "Try searching for a different subject."

            : "Complete a focus session or select another period.";

    progressElement("sessionCount").textContent =
        `${periodSessions.length} completed focus sessions in this period`;

    progressElement("sessionTableSummary").textContent =
        `Showing ${visible.length} of ${sessions.length} sessions`;

    progressElement("loadMoreSessions").classList.toggle(
        "hidden",
        visible.length >= sessions.length
    );

    refreshProgressIcons();

}


// 17. RENDER COMPLETE PAGE

function renderProgress() {

    const sessions = getFilteredProgressSessions();

    const history = getProgressAcademicHistory();

    updatePeriodDescription();

    renderProgressStatistics(sessions, history);

    renderDailyStudyGoal();

    renderActivityChart(sessions);

    renderSubjectChart(sessions);

    renderProductivityInsights(sessions);

    renderAcademicProgress(history);

    renderSessionHistory();

    refreshProgressIcons();

}


// 18. SIDEBAR NAVIGATION

function initialiseProgressNavigation() {

    const sidebar = progressElement("sidebar");

    const overlay = progressElement("sidebarOverlay");

    const menuButton = progressElement("menuButton");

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

                showProgressToast("This page is coming soon.");

                setSidebar(false);

            });

        });

    progressElement("logoutButton")

        .addEventListener("click", logout);

}


// ==========================================
// 19. REFRESH SHARED DATA
// ==========================================

function refreshProgressData() {

    if (!progressUser) return;

    const activeUser = getUser();

    if (!activeUser ||
        activeUser.id !== progressUser.id) {

        logout();

        return;
    }

    progressUser = activeUser;

    loadProgressData();

    initialiseProgressProfile();

    renderProgress();
}


// Automatically refresh when a study session
// is completed or deleted.

window.addEventListener(
    "studyspaceProgressUpdated",
    refreshProgressData
);


// Refresh when returning to the page.

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.visibilityState === "visible") {

            checkCompletedStudyTimers();

            refreshProgressData();
        }
    }
);


// Refresh when navigating back to My Progress.

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        checkCompletedStudyTimers();

        refreshProgressData();
    }
});


// Synchronise changes from other browser tabs.

window.addEventListener("storage", event => {

    if (!progressUser) return;

    const activeUser = getUser();

    if (!activeUser ||
        activeUser.id !== progressUser.id) {

        logout();

        return;
    }

    const keys = Object.values(PROGRESS_KEYS)

        .map(key => getPersonalStorageKey(key));

    if (event.key === null ||
        keys.includes(event.key)) {

        refreshProgressData();
    }
});


// 20. TOAST NOTIFICATIONS

function showProgressToast(message) {

    const toast = progressElement("progressToast");

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(progressToastTimeout);

    progressToastTimeout = setTimeout(() => {

        toast.classList.remove("visible");

    }, 3500);

}

// END OF MY PROGRESS JAVASCRIPT
