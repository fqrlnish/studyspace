// ==========================================
// STUDYSPACE - SHARED JAVASCRIPT
// ==========================================


// 01. STORAGE KEYS

const STORAGE_KEYS = {
    users: "studyspaceUsers",
    session: "studyspaceCurrentUser",
    legacyUser: "studyspaceUser",
    demoUser: "studyspaceDemoUser",
    studySessions: "studyspaceSessions",
    dashboardTimer: "studyspaceDashboardTimer",
    roomTimer: "studyspaceRoomTimer"
};

const DEFAULT_AVATAR =
    "image/default-avatar.jpg";


// 02. GET ALL REGISTERED ACCOUNTS

function getUsers() {

    try {

        const users = JSON.parse(
            localStorage.getItem(STORAGE_KEYS.users) || "[]"
        );

        return Array.isArray(users) ? users : [];

    } catch (error) {

        console.error(error);

        return [];

    }

}


// 03. SAVE ALL ACCOUNTS

function saveUsers(users) {

    try {

        localStorage.setItem(
            STORAGE_KEYS.users,
            JSON.stringify(users)
        );

        return true;

    } catch (error) {

        console.error(error);

        return false;

    }

}


// 04. FIND USER BY EMAIL

function findUser(email) {

    const normalizedEmail = email.trim().toLowerCase();

    return getUsers().find(user =>
        user.email.toLowerCase() === normalizedEmail
    ) || null;

}


// 05. PASSWORD HASHING

async function hashPassword(password, salt) {

    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: encoder.encode(salt),
            iterations: 600000,
            hash: "SHA-256"
        },
        key,
        256
    );

    return Array.from(new Uint8Array(hash))
        .map(byte =>
            byte.toString(16).padStart(2, "0")
        )
        .join("");

}


// 06. CREATE STUDENT PROFILE

function createStudentProfile(name, email) {

    return {

        id: crypto.randomUUID(),

        name: name,

        email: email,

        username: "",

        bio: "",

        university: "",

        course: "",

        profilePicture: "",

        coverPicture: "",

        cgpa: 0,

        studyGoal: 120,

        favouriteMusic: "",

        playlistUrl: "",

        theme: "light",

        accentColor: "#D40000",

        createdAt: new Date().toISOString()

    };

}


// 07. CREATE LOGIN SESSION

function createSession(userId) {

    try {

        sessionStorage.setItem(
            STORAGE_KEYS.session,
            userId
        );

        return true;

    } catch (error) {

        console.error(error);

        return false;

    }

}


// 08. GET CURRENT USER

function getUser() {

    try {

        const userId = sessionStorage.getItem(
            STORAGE_KEYS.session
        );

        if (!userId) return null;

        // Demo account

        if (userId === "demo") {

            return JSON.parse(
                localStorage.getItem(
                    STORAGE_KEYS.demoUser
                ) || "null"
            );

        }

        // Registered account

        return getUsers().find(
            user => user.id === userId
        ) || null;

    } catch (error) {

        console.error(error);

        return null;

    }

}


// 09. UPDATE CURRENT USER

function saveUser(updatedUser) {

    try {

        const currentUser = getUser();

        if (!currentUser) return false;

        // Update demo account

        if (currentUser.id === "demo") {

            localStorage.setItem(
                STORAGE_KEYS.demoUser,
                JSON.stringify({
                    ...currentUser,
                    ...updatedUser,
                    id: "demo"
                })
            );

            return true;

        }

        // Update registered account

        const users = getUsers();

        const index = users.findIndex(
            user => user.id === currentUser.id
        );

        if (index === -1) return false;

        users[index] = {
            ...users[index],
            ...updatedUser,
            id: currentUser.id
        };

        return saveUsers(users);

    } catch (error) {

        console.error(error);

        return false;

    }

}


// 10. CHECK LOGIN STATUS

function isLoggedIn() {

    return getUser() !== null;

}


// 11. PROTECT PRIVATE PAGES

function requireLogin() {

    if (!isLoggedIn()) {

        window.location.replace("./index.html");

        return false;

    }

    return true;

}


// 12. LOGOUT

function logout() {

    // Save any completed timers before logging out.

    checkCompletedStudyTimers();

    // Remove login information only.
    // Do not delete saved study records.

    sessionStorage.removeItem(
        STORAGE_KEYS.session
    );

    sessionStorage.removeItem(
        "studyspaceLoggedIn"
    );

    sessionStorage.removeItem(
        "studyspaceDemoSession"
    );

    window.location.replace("./index.html");

}


// 13. FORM MESSAGES

function showMessage(id, message, type = "") {

    const element = document.getElementById(id);

    if (!element) return;

    element.textContent = message;

    element.className = "form-message";

    if (type) {

        element.classList.add(type);

    }

}


// 14. PERSONAL STORAGE KEY

function getPersonalStorageKey(key) {

    const user = getUser();

    if (!user) {

        throw new Error(
            "No active student account."
        );

    }

    return `${key}_${user.id}`;

}


// 15. VALIDATE STUDENT IMAGE

function isStudentImage(value) {

    return typeof value === "string" &&

        /^data:image\/(jpeg|png|webp);base64,/i.test(value);

}


// 16. UNIVERSAL PROFILE PICTURE

function renderStudentAvatar(elementId, user) {

    const element = document.getElementById(elementId);

    if (!element || !user) return;

    element.replaceChildren();

    const image = document.createElement("img");

    image.alt = "Profile picture";

    image.className = "student-avatar-image";

    // Default photo fallback

    image.onerror = function () {

        image.onerror = function () {

            element.textContent =

                (user.name || "Student")
                    .trim()
                    .charAt(0)
                    .toUpperCase() || "S";

        };

        image.src = DEFAULT_AVATAR;

    };

    // Display uploaded or default photo

    image.src = isStudentImage(user.profilePicture)

        ? user.profilePicture

        : DEFAULT_AVATAR;

    element.appendChild(image);

}


// ==========================================
// SHARED STUDY PROGRESS SYSTEM
// ==========================================


// 17. GENERATE UNIQUE RECORD ID

function createRecordId() {

    if (typeof crypto.randomUUID === "function") {

        return crypto.randomUUID();

    }

    return Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2);

}


// 18. FORMAT LOCAL DATE

function getLocalDate(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// 19. READ PERSONAL DATA

function readPersonalData(key, fallback = null) {

    try {

        const storageKey = getPersonalStorageKey(key);

        const data = localStorage.getItem(storageKey);

        return data === null
            ? fallback
            : JSON.parse(data);

    } catch (error) {

        console.error(
            "Unable to read saved data:",
            error
        );

        return fallback;

    }

}


// 20. SAVE PERSONAL DATA

function savePersonalData(key, data) {

    try {

        const storageKey = getPersonalStorageKey(key);

        localStorage.setItem(
            storageKey,
            JSON.stringify(data)
        );

        return true;

    } catch (error) {

        console.error(
            "Unable to save data:",
            error
        );

        return false;

    }

}


// 21. REMOVE PERSONAL DATA

function removePersonalData(key) {

    try {

        localStorage.removeItem(
            getPersonalStorageKey(key)
        );

        return true;

    } catch (error) {

        console.error(error);

        return false;

    }

}


// 22. READ SAVED STUDY RECORDS
// Invalid storage must not be overwritten.

function readStoredStudySessions() {

    const key = getPersonalStorageKey(
        STORAGE_KEYS.studySessions
    );

    const raw = localStorage.getItem(key);

    if (raw === null) {

        return [];

    }

    const sessions = JSON.parse(raw);

    if (!Array.isArray(sessions)) {

        throw new Error(
            "Invalid study session storage."
        );

    }

    return sessions;

}


// 23. NORMALISE STUDY SESSION

function normaliseStudySession(session) {

    if (!session || typeof session !== "object") {

        return null;

    }

    const minutes = Number(

        session.minutes ??
        session.durationMinutes ??
        session.duration ??
        0

    );

    if (!Number.isFinite(minutes) || minutes <= 0) {

        return null;

    }

    // Do not include break sessions.

    const mode = String(
        session.mode || session.type || ""
    ).toLowerCase();

    if (

        mode.includes("break") ||
        mode === "short" ||
        mode === "long" ||
        mode === "rest" ||
        session.completed === false ||
        session.status === "cancelled"

    ) {

        return null;

    }

    // Retrieve the original session date.

    const originalDate = session.date;

    let date = new Date(
        typeof originalDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(originalDate)

            ? originalDate + "T00:00:00"

            : originalDate || ""
    );

    if (Number.isNaN(date.getTime())) {

        date = new Date(
            session.completedAt ||
            session.createdAt ||
            ""
        );

    }

    if (Number.isNaN(date.getTime())) {

        return null;

    }

    return {

        ...session,

        minutes: minutes,

        date: getLocalDate(date),

        subject: String(
            session.subject ||
            session.subjectName ||
            "General study"
        )

    };

}


// 24. GET ALL STUDY SESSIONS

function getSharedStudySessions() {

    try {

        return readStoredStudySessions()

            .map(normaliseStudySession)

            .filter(Boolean);

    } catch (error) {

        console.error(
            "Unable to retrieve study history:",
            error
        );

        return [];

    }

}


// 25. SAVE COMPLETED STUDY SESSION

function saveSharedStudySession(session) {

    if (!getUser()) return false;

    const record = normaliseStudySession(session);

    if (!record) return false;

    try {

        // Preserve all existing records.

        const sessions = readStoredStudySessions();

        record.id = record.id || createRecordId();

        // Prevent duplicate sessions.

        const alreadySaved = sessions.some(
            item => item && item.id === record.id
        );

        if (alreadySaved) {

            return true;

        }

        sessions.push(record);

        const saved = savePersonalData(
            STORAGE_KEYS.studySessions,
            sessions
        );

        if (saved) {

            console.log(
                "Study session saved successfully."
            );

            window.dispatchEvent(
                new Event("studyspaceProgressUpdated")
            );

        }

        return saved;

    } catch (error) {

        console.error(
            "Study session could not be saved:",
            error
        );

        return false;

    }

}


// ==========================================
// 26. SHARED POMODORO TIMER
// ==========================================

const SHARED_TIMER_KEY = "studyspaceSharedTimer";

const SHARED_TIMER_SETTINGS = "studyspaceTimerSettings";

function getSharedTimerSettings() {

    const settings = readPersonalData(
        SHARED_TIMER_SETTINGS, {}
    ) || {};

    return {
        focus: Number(settings.focus) || 25,
        short: Number(settings.short) || 5,
        long: Number(settings.long) || 15,
        sound: settings.sound !== false
    };
}


// 27. CREATE TIMER

function createSharedTimer(mode = "focus") {

    const settings = getSharedTimerSettings();

    const duration = settings[mode] * 60;

    return {
        mode: mode,
        state: "idle",
        total: duration,
        remaining: duration,
        deadline: null,
        subject: "General study",
        sessionId: null
    };
}


// 28. GET CURRENT TIMER

function getSharedTimer() {

    const timer = readPersonalData(
        SHARED_TIMER_KEY
    );

    if (!timer) {
        return createSharedTimer();
    }

    if (timer.state === "running") {

        timer.remaining = Math.max(
            0,
            Math.ceil(
                (timer.deadline - Date.now()) / 1000
            )
        );
    }

    return timer;
}


// 29. SAVE SHARED TIMER

function saveSharedTimer(timer) {

    const saved = savePersonalData(
        SHARED_TIMER_KEY,
        timer
    );

    if (saved) {

        window.dispatchEvent(
            new Event("studyspaceTimerUpdated")
        );
    }

    return saved;
}


// 29A. START OR RESUME TIMER

function startSharedTimer(subject) {

    if (!isLoggedIn()) return false;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (timer.state === "running") return false;

    if (timer.remaining <= 0) return false;

    if (timer.state === "idle") {

        timer.sessionId = createRecordId();

        timer.subject = subject || timer.subject ||
            "General study";
    }

    timer.state = "running";

    timer.deadline = Date.now() +
        timer.remaining * 1000;

    return saveSharedTimer(timer);
}


// 29B. PAUSE TIMER

function pauseSharedTimer() {

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (timer.state !== "running") return false;

    timer.state = "paused";

    timer.deadline = null;

    return saveSharedTimer(timer);
}


// 29C. RESET TIMER

function resetSharedTimer() {

    const current = getSharedTimer();

    const timer = createSharedTimer(current.mode);

    timer.subject = current.subject;

    return saveSharedTimer(timer);
}


// 29D. CHANGE TIMER MODE

function changeSharedTimerMode(mode) {

    if (!["focus", "short", "long"].includes(mode)) {

        return false;
    }

    const current = getSharedTimer();

    const timer = createSharedTimer(mode);

    timer.subject = current.subject;

    return saveSharedTimer(timer);
}


// 29E. CUSTOM FOCUS DURATION

function setSharedFocusDuration(minutes) {

    minutes = Number(minutes);

    if (
        !Number.isInteger(minutes) ||
        minutes < 1 ||
        minutes > 180
    ) {
        return false;
    }

    const settings = getSharedTimerSettings();

    settings.focus = minutes;

    const saved = savePersonalData(
        SHARED_TIMER_SETTINGS,
        settings
    );

    if (!saved) return false;

    return changeSharedTimerMode("focus");
}


// 29F. UPDATE STUDY SUBJECT

function setSharedTimerSubject(subject) {

    const timer = getSharedTimer();

    if (timer.state !== "idle") return false;

    timer.subject = subject || "General study";

    return saveSharedTimer(timer);
}


// 29G. CHECK COMPLETED TIMER

function checkCompletedStudyTimers() {

    if (!isLoggedIn()) return false;

    const timer = getSharedTimer();

    if (
        timer.state !== "running" ||
        timer.remaining > 0
    ) {
        return false;
    }

    const completedMode = timer.mode;

    const completedAt = new Date(timer.deadline);

    // Record focus sessions only.

    if (completedMode === "focus") {

        const saved = saveSharedStudySession({

            id: timer.sessionId ||
                `shared-${timer.deadline}`,

            date: getLocalDate(completedAt),

            minutes: timer.total / 60,

            subject: timer.subject,

            completedAt: completedAt.toISOString()
        });

        // Keep the completed timer if saving fails.

        if (!saved) return false;
    }

    // Prepare the next session.

    const nextMode = completedMode === "focus"
        ? "short"
        : "focus";

    const nextTimer = createSharedTimer(nextMode);

    nextTimer.subject = timer.subject;

    const updated = saveSharedTimer(nextTimer);

    if (!updated) return false;

    window.dispatchEvent(
        new CustomEvent("studyspaceTimerCompleted", {

            detail: {
                mode: completedMode,
                minutes: timer.total / 60,
                subject: timer.subject
            }
        })
    );

    return true;
}


// 29H. INITIALISE SHARED TIMER

document.addEventListener("DOMContentLoaded", () => {

    if (!isLoggedIn()) return;

    checkCompletedStudyTimers();

    setInterval(() => {

        checkCompletedStudyTimers();

    }, 1000);
});


// Check timer when returning to the website.

document.addEventListener("visibilitychange", () => {

    if (document.visibilityState === "visible") {

        checkCompletedStudyTimers();
    }
});

window.addEventListener(
    "pageshow",
    checkCompletedStudyTimers
);


// Synchronise changes between browser tabs.

window.addEventListener("storage", event => {

    if (!isLoggedIn()) return;

    const timerKey = getPersonalStorageKey(
        SHARED_TIMER_KEY
    );

    const sessionKey = getPersonalStorageKey(
        STORAGE_KEYS.studySessions
    );

    if (event.key === timerKey) {

        window.dispatchEvent(
            new Event("studyspaceTimerUpdated")
        );
    }

    if (event.key === sessionKey) {

        window.dispatchEvent(
            new Event("studyspaceProgressUpdated")
        );
    }
});


// 30. STUDY STORAGE DIAGNOSTICS
// Read-only check for troubleshooting.

function checkStudyStorage() {

    try {

        const user = getUser();

        const keys = Object.keys(localStorage)

            .filter(key =>
                key === STORAGE_KEYS.studySessions ||
                key.startsWith(
                    STORAGE_KEYS.studySessions + "_"
                )
            );

        const records = keys.map(key => {

            let count = "Invalid data";

            try {

                const data = JSON.parse(
                    localStorage.getItem(key)
                );

                if (Array.isArray(data)) {

                    count = data.length;

                }

            } catch (error) {

                console.error(error);

            }

            return {

                storage:

                    user &&
                    key === `${STORAGE_KEYS.studySessions}_${user.id}`

                        ? "Current account"

                        : key === STORAGE_KEYS.studySessions

                            ? "Legacy storage"

                            : "Other account",

                records: count

            };

        });

        console.table(records);

        return {

            website: window.location.origin,

            loggedIn: Boolean(user),

            currentAccountSessions:

                getSharedStudySessions().length,

            storedSessionGroups: records

        };

    } catch (error) {

        console.error(error);

        return null;

    }

}

// ==========================================
// 31. GLOBAL THEME SYSTEM
// ==========================================

function applySavedTheme() {

    const user = getUser();

    const themes = {

        "#D40000": "#B80000",
        "#2457C5": "#19449E",
        "#7952B3": "#634096",
        "#28754E": "#205F40"

    };

    const color = user?.accentColor || "#D40000";

    const primary = Object.hasOwn(themes, color)
        ? color
        : "#D40000";

    document.documentElement.style.setProperty(
        "--primary",
        primary
    );

    document.documentElement.style.setProperty(
        "--primary-hover",
        themes[primary]
    );

}

// Apply the saved theme immediately.

applySavedTheme();

// Restore the theme when returning to a page.

window.addEventListener("pageshow", applySavedTheme);

// END OF SHARED JAVASCRIPT