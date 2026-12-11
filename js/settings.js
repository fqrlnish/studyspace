// ==========================================
// STUDYSPACE - SETTINGS JAVASCRIPT
// ==========================================


// 01. GLOBAL VARIABLES

let settingsUser = null;
let settingsToastTimeout = null;

const SETTINGS_THEMES = {
    "#D40000": {
        name: "Racing Red",
        hover: "#B80000"
    },
    "#2457C5": {
        name: "Ocean Blue",
        hover: "#19449E"
    },
    "#7952B3": {
        name: "Lavender",
        hover: "#634096"
    },
    "#28754E": {
        name: "Forest Green",
        hover: "#205F40"
    }
};

const SETTINGS_RECORD_KEYS = {
    sessions: "studyspaceSessions",
    tasks: "studyspaceTasks",
    subjects: "studyspaceSubjects",
    semesters: "studyspaceSemesters"
};


// 02. INITIALISE PAGE

document.addEventListener("DOMContentLoaded", () => {

    if (!requireLogin()) return;

    settingsUser = getUser();

    if (!settingsUser) {
        logout();
        return;
    }

    renderSettings();

    initialiseSettingsNavigation();
    initialiseAccountForm();
    initialiseAppearance();
    initialiseStudyPreferences();
    initialisePasswordSettings();
    initialiseDataManagement();

    refreshSettingsIcons();

    console.log("StudySpace Settings ready.");

});


// 03. HELPER FUNCTIONS

function settingsElement(id) {
    return document.getElementById(id);
}

function refreshSettingsIcons() {

    if (window.lucide) {
        lucide.createIcons();
    }

}

function getActiveSettingsUser() {

    const activeUser = getUser();

    if (!activeUser ||
        activeUser.id !== settingsUser?.id) {

        return null;

    }

    return activeUser;

}

function formatSettingsDuration(minutes) {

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

function updateSettingsUser(changes) {

    const activeUser = getActiveSettingsUser();

    if (!activeUser) {

        showSettingsToast(
            "Your session has expired. Please sign in again."
        );

        return false;

    }

    const updatedUser = {
        ...activeUser,
        ...changes
    };

    if (!saveUser(updatedUser)) {

        showSettingsToast(
            "Unable to save your changes."
        );

        return false;

    }

    settingsUser = getUser();

    return true;

}

function readSettingsRecords(key) {

    const raw = localStorage.getItem(
        getPersonalStorageKey(key)
    );

    const records = JSON.parse(raw || "[]");

    if (!Array.isArray(records)) {
        throw new Error("Invalid saved record format.");
    }

    return records;

}


// 04. RENDER SETTINGS

function renderSettings() {

    renderAccountInformation();

    applySettingsTheme();

    renderStudyPreferences();

    renderStorageSummary();

}

function renderAccountInformation() {

    const name = settingsUser.name || "Student";
    const email = settingsUser.email || "";

    settingsElement("sidebarName").textContent = name;

    settingsElement("accountDisplayName").textContent =
        name;

    settingsElement("accountDisplayEmail").textContent =
        email;

    settingsElement("accountName").value = name;

    settingsElement("accountEmail").value = email;

    renderStudentAvatar("sidebarAvatar", settingsUser);

    renderStudentAvatar("settingsAvatar", settingsUser);

    renderStudentAvatar("accountAvatar", settingsUser);

}


// 05. ACCOUNT INFORMATION

function initialiseAccountForm() {

    settingsElement("accountForm")

        .addEventListener("submit", event => {

            event.preventDefault();

            const name = settingsElement("accountName")
                .value.trim();

            if (name.length < 2 || name.length > 80) {

                showSettingsToast(
                    "Please enter a valid full name."
                );

                return;

            }

            if (!updateSettingsUser({ name })) return;

            renderAccountInformation();

            showSettingsToast(
                "Account information updated."
            );

        });

}


// 06. APPEARANCE

function applySettingsTheme() {

    const color = Object.hasOwn(
        SETTINGS_THEMES,
        settingsUser.accentColor
    )

        ? settingsUser.accentColor

        : "#D40000";

    document.documentElement.style.setProperty(
        "--primary",
        color
    );

    document.documentElement.style.setProperty(
        "--primary-hover",
        SETTINGS_THEMES[color].hover
    );

    document.querySelectorAll(".settings-theme-option")

        .forEach(button => {

            const active =
                button.dataset.color === color;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

}

function initialiseAppearance() {

    document.querySelectorAll(".settings-theme-option")

        .forEach(button => {

            button.addEventListener("click", () => {

                const color = button.dataset.color;

                if (!Object.hasOwn(
                    SETTINGS_THEMES,
                    color
                )) return;

                if (!updateSettingsUser({
                    accentColor: color
                })) return;

                applySettingsTheme();

                showSettingsToast(
                    `${SETTINGS_THEMES[color].name} theme applied.`
                );

            });

        });

}


// 07. STUDY PREFERENCES

function renderStudyPreferences() {

    const savedGoal = Number(
        settingsUser.studyGoal
    );

    const goal = Number.isInteger(savedGoal) &&
        savedGoal >= 25 &&
        savedGoal <= 720

        ? savedGoal

        : 120;

    settingsElement("studyGoalRange").value =
        goal;

    settingsElement("studyGoalMinutes").value =
        goal;

    settingsElement("goalDisplay").textContent =
        formatSettingsDuration(goal);

}

function initialiseStudyPreferences() {

    const range = settingsElement("studyGoalRange");

    const input = settingsElement("studyGoalMinutes");

    const display = settingsElement("goalDisplay");

    range.addEventListener("input", () => {

        const minutes = Number(range.value);

        input.value = minutes;

        display.textContent =
            formatSettingsDuration(minutes);

    });

    input.addEventListener("input", () => {

        const minutes = Number(input.value);

        if (!Number.isInteger(minutes) ||
            minutes < 25 ||
            minutes > 720) {

            display.textContent = "—";

            return;

        }

        range.value = minutes;

        display.textContent =
            formatSettingsDuration(minutes);

    });

    settingsElement("studyPreferencesForm")

        .addEventListener("submit", event => {

            event.preventDefault();

            const minutes = Number(input.value);

            if (!Number.isInteger(minutes) ||
                minutes < 25 ||
                minutes > 720) {

                showSettingsToast(
                    "Choose a daily goal between 25 and 720 minutes."
                );

                return;

            }

            if (!updateSettingsUser({
                studyGoal: minutes
            })) return;

            renderStudyPreferences();

            showSettingsToast(
                "Your study preferences have been saved."
            );

        });

}


// 08. PASSWORD SETTINGS

function initialisePasswordSettings() {

    const dialog = settingsElement("passwordDialog");

    const form = settingsElement("passwordForm");

    settingsElement("changePasswordButton")

        .addEventListener("click", () => {

            if (settingsUser.id === "demo") {

                showSettingsToast(
                    "Password changes are unavailable for the demo account."
                );

                return;

            }

            form.reset();

            settingsElement("passwordMessage")
                .textContent = "";

            dialog.showModal();

        });

    settingsElement("closePasswordDialog")

        .addEventListener("click", () => {

            dialog.close();

        });

    dialog.addEventListener("close", () => {

        form.reset();

        settingsElement("passwordMessage")
            .textContent = "";

    });

    form.addEventListener(
        "submit",
        handlePasswordChange
    );

}

async function handlePasswordChange(event) {

    event.preventDefault();

    const message = settingsElement("passwordMessage");

    const button = settingsElement("savePasswordButton");

    const currentPassword =
        settingsElement("currentPassword").value;

    const newPassword =
        settingsElement("newPassword").value;

    const confirmPassword =
        settingsElement("confirmPassword").value;

    message.textContent = "";

    const activeUser = getActiveSettingsUser();

    if (!activeUser) {

        message.textContent =
            "Your session has expired.";

        return;

    }

    if (activeUser.id === "demo") {

        message.textContent =
            "The demo account password cannot be changed.";

        return;

    }

    if (newPassword.length < 8) {

        message.textContent =
            "Your new password must contain at least 8 characters.";

        return;

    }

    if (newPassword !== confirmPassword) {

        message.textContent =
            "Your new passwords do not match.";

        return;

    }

    if (currentPassword === newPassword) {

        message.textContent =
            "Please choose a different password.";

        return;

    }

    // Use the existing shared password hashing system.
    // Do not store plain-text passwords.

    if (!activeUser.salt ||
        typeof activeUser.passwordHash !== "string" ||
        typeof hashPassword !== "function") {

        message.textContent =
            "Your account uses a different authentication format. Password change is unavailable.";

        return;

    }

    button.disabled = true;

    button.textContent = "Updating...";

    try {

        const currentHash = await hashPassword(
            currentPassword,
            activeUser.salt
        );

        if (currentHash !== activeUser.passwordHash) {

            message.textContent =
                "Your current password is incorrect.";

            return;

        }

        const newHash = await hashPassword(
            newPassword,
            activeUser.salt
        );

        // Recheck the account after asynchronous hashing.

        const latestUser = getActiveSettingsUser();

        if (!latestUser ||
            latestUser.passwordHash !== activeUser.passwordHash ||
            latestUser.salt !== activeUser.salt) {

            message.textContent =
                "Your account has changed. Please try again.";

            return;

        }

        const saved = updateSettingsUser({

            passwordHash: newHash

        });

        if (!saved) {

            message.textContent =
                "Unable to update your password.";

            return;

        }

        settingsElement("passwordDialog").close();

        showSettingsToast(
            "Password updated successfully."
        );

    } catch (error) {

        console.error("Password change failed:", error);

        message.textContent =
            "Unable to update your password. Use localhost or HTTPS.";

    } finally {

        button.disabled = false;

        button.textContent = "Update password";

    }

}


// 09. STORAGE SUMMARY

function renderStorageSummary() {

    const fields = {

        sessions: "storedSessions",

        tasks: "storedTasks",

        subjects: "storedSubjects",

        semesters: "storedSemesters"

    };

    Object.entries(SETTINGS_RECORD_KEYS)

        .forEach(([name, key]) => {

            try {

                const records = readSettingsRecords(key);

                settingsElement(fields[name]).textContent =
                    records.length;

            } catch (error) {

                settingsElement(fields[name]).textContent =
                    "—";

                console.error(
                    "Unable to read saved records:",
                    error
                );

            }

        });

}


// 10. DATA MANAGEMENT EVENTS

function initialiseDataManagement() {

    settingsElement("exportDataButton")

        .addEventListener(
            "click",
            exportSettingsData
        );

    const dialog = settingsElement("resetDialog");

    settingsElement("resetDataButton")

        .addEventListener("click", () => {

            settingsElement("resetForm").reset();

            settingsElement("resetMessage").textContent =
                "";

            dialog.showModal();

        });

    settingsElement("closeResetDialog")

        .addEventListener("click", () => {

            dialog.close();

        });

    settingsElement("cancelResetButton")

        .addEventListener("click", () => {

            dialog.close();

        });

    settingsElement("resetForm")

        .addEventListener(
            "submit",
            resetStudyRecords
        );

}


// 11. EXPORT PERSONAL DATA

function exportSettingsData() {

    const activeUser = getActiveSettingsUser();

    if (!activeUser) {

        showSettingsToast(
            "Please sign in again."
        );

        return;

    }

    try {

        // Explicitly select profile fields.
        // Passwords, salts and hashes are not exported.

        const profile = {

            name: activeUser.name,

            email: activeUser.email,

            username: activeUser.username,

            bio: activeUser.bio,

            university: activeUser.university,

            course: activeUser.course,

            cgpa: activeUser.cgpa,

            academicCGPA: activeUser.academicCGPA,

            studyGoal: activeUser.studyGoal,

            accentColor: activeUser.accentColor,

            favouriteMusic: activeUser.favouriteMusic,

            playlistUrl: activeUser.playlistUrl,

            createdAt: activeUser.createdAt

        };

        const exportData = {

            application: "StudySpace",

            version: "1.0.0",

            exportedAt: new Date().toISOString(),

            profile,

            studySessions: readSettingsRecords(
                SETTINGS_RECORD_KEYS.sessions
            ),

            tasks: readSettingsRecords(
                SETTINGS_RECORD_KEYS.tasks
            ),

            subjects: readSettingsRecords(
                SETTINGS_RECORD_KEYS.subjects
            ),

            semesters: readSettingsRecords(
                SETTINGS_RECORD_KEYS.semesters
            )

        };

        const target = localStorage.getItem(
            getPersonalStorageKey("studyspaceTargetCGPA")
        );

        if (target !== null) {

            exportData.targetCGPA = Number(target);

        }

        const json = JSON.stringify(
            exportData,
            null,
            2
        );

        const blob = new Blob(
            [json],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        const date = new Date();

        const dateString =
            `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

        link.href = url;

        link.download =
            `studyspace-backup-${dateString}.json`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

        showSettingsToast(
            "Your data export is ready."
        );

    } catch (error) {

        console.error("Export failed:", error);

        showSettingsToast(
            "Unable to export your data."
        );

    }

}


// 12. RESET STUDY RECORDS

function resetStudyRecords(event) {

    event.preventDefault();

    const message = settingsElement("resetMessage");

    const confirmation =
        settingsElement("resetConfirmation").value.trim();

    message.textContent = "";

    if (confirmation !== "RESET") {

        message.textContent =
            "Please type RESET exactly to confirm.";

        return;

    }

    const activeUser = getActiveSettingsUser();

    if (!activeUser) {

        message.textContent =
            "Your session has expired.";

        return;

    }

    // Only remove the current user's study records.
    // Never use localStorage.clear().

    const keys = Object.values(SETTINGS_RECORD_KEYS)

        .map(key => getPersonalStorageKey(key));

    let backup = [];

    try {

        backup = keys.map(key => ({

            key,

            value: localStorage.getItem(key)

        }));

        keys.forEach(key => {

            localStorage.removeItem(key);

        });

        // Reset academic summary values as well.

        const saved = updateSettingsUser({

            cgpa: 0,

            academicCGPA: null,

            latestGPA: null,

            completedCredits: 0

        });

        if (!saved) {

            throw new Error(
                "Unable to reset academic summary."
            );

        }

    } catch (error) {

        // Attempt to restore records if resetting fails.

        let restored = true;

        backup.forEach(record => {

            try {

                if (record.value !== null) {

                    localStorage.setItem(
                        record.key,
                        record.value
                    );

                } else {

                    localStorage.removeItem(record.key);

                }

            } catch (restoreError) {

                restored = false;

                console.error(
                    "Restore failed:",
                    restoreError
                );

            }

        });

        console.error("Reset failed:", error);

        message.textContent = restored

            ? "Unable to reset your records. Previous records have been retained or restored."

            : "Reset was interrupted. Some records could not be restored.";

        return;

    }

    settingsElement("resetDialog").close();

    settingsElement("resetForm").reset();

    renderStorageSummary();

    showSettingsToast(
        "Study records have been reset."
    );

}


// 13. SIDEBAR NAVIGATION

function initialiseSettingsNavigation() {

    const sidebar = settingsElement("sidebar");

    const overlay = settingsElement("sidebarOverlay");

    const menuButton = settingsElement("menuButton");

    function setSidebar(open) {

        sidebar.classList.toggle(
            "open",
            open
        );

        overlay.classList.toggle(
            "visible",
            open
        );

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

    settingsElement("logoutButton")

        .addEventListener("click", logout);

    settingsElement("settingsLogoutButton")

        .addEventListener("click", () => {

            if (window.confirm(
                "Sign out of StudySpace?"
            )) {

                logout();

            }

        });


    // Highlight the selected settings section.

    const sectionLinks = document.querySelectorAll(
        ".settings-section-nav a"
    );

    sectionLinks.forEach(link => {

        link.addEventListener("click", () => {

            sectionLinks.forEach(item => {

                item.classList.remove("active");

            });

            link.classList.add("active");

        });

    });

}


// 14. REFRESH ACCOUNT DATA

window.addEventListener("pageshow", event => {

    if (!event.persisted || !settingsUser) return;

    const activeUser = getActiveSettingsUser();

    if (!activeUser) {

        logout();

        return;

    }

    settingsUser = activeUser;

    renderSettings();

});


// 15. TOAST NOTIFICATIONS

function showSettingsToast(message) {

    const toast = settingsElement("settingsToast");

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(settingsToastTimeout);

    settingsToastTimeout = setTimeout(() => {

        toast.classList.remove("visible");

    }, 3500);

}

// END OF SETTINGS JAVASCRIPT
