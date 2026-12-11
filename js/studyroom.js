// ==========================================
// STUDYSPACE - STUDY ROOM
// ==========================================

// 01. GLOBAL VARIABLES

let studyUser = null;
let studySessions = [];
let personalPlaylists = [];
let selectedPlaylist = null;

let timerMode = "focus";
let timerState = "idle";
let timerInterval = null;
let timerDeadline = null;

let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let activeSubject = "General study";

let studyToastTimeout = null;
let audioContext = null;

const TIMER_CIRCUMFERENCE = 2 * Math.PI * 108;

const STUDY_KEYS = {
    sessions: "studyspaceSessions",
    subjects: "studyspaceSubjects",
    playlists: "studyspacePlaylists",
    settings: "studyspaceTimerSettings",
    timer: "studyspaceRoomTimer"
};

const DEFAULT_TIMER_SETTINGS = {
    focus: 25,
    short: 5,
    long: 15,
    sound: true
};

let timerSettings = { ...DEFAULT_TIMER_SETTINGS };

const STUDY_ACCENTS = {
    "#D40000": "#B80000",
    "#2457C5": "#19449E",
    "#7952B3": "#634096",
    "#28754E": "#205F40"
};


// 02. SPOTIFY PLAYLISTS

const CURATED_PLAYLISTS = [
    {
        link: "https://open.spotify.com/playlist/37i9dQZF1DX3csziQj0d5b?si=04ac6347ee0447dd",
        name: "homework vibes",
        description: "Music to take the pain of homework away.",
        icon: "moon-star",
        artwork: "lofi"
    },
    {
        link: "https://open.spotify.com/playlist/37i9dQZF1EIgKXhXqo61vc?si=41128ae83f02489e",
        name: "Chill Study Mix",
        description: "Chill study mix for you.",
        icon: "mountain",
        artwork: "deep"
    },
    {
        link: "https://open.spotify.com/playlist/37i9dQZF1EIgc35qhqKX2b?si=6423a0e9f1934038",
        name: "Night Study Mix",
        description: "Mix for your late night study.",
        icon: "coffee",
        artwork: "jazz"
    },
    {
        link: "https://open.spotify.com/playlist/37i9dQZF1DWSSrwtip3vZP?si=53839deada5045e5",
        name: "study mode",
        description: "music to help you ~ focus ~ ",
        icon: "piano",
        artwork: "piano"
    }
].map(playlist => ({
    ...playlist,
    id: extractSpotifyPlaylistId(playlist.link)
})).filter(playlist => playlist.id !== null);


// 03. INITIALISE STUDY ROOM

document.addEventListener("DOMContentLoaded", () => {

    if (!requireLogin()) return;

    studyUser = getUser();

    if (!studyUser) {
        logout();
        return;
    }

    loadStudyData();
    initialiseStudyProfile();
    initialiseStudyNavigation();
    initialiseSubjects();
    initialiseTimer();
    initialiseTimerSettings();
    initialisePlaylists();
    initialiseFocusMode();
    initialiseSessionHistory();

    // Restore the timer when returning to Study Room.
    restoreStudyTimer();

    renderStudyStatistics();
    renderSessionHistory();
    refreshStudyIcons();

    console.log("StudySpace Study Room ready.");
});


// 04. HELPER FUNCTIONS

function studyElement(id) {
    return document.getElementById(id);
}

function refreshStudyIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

function createStudyId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function escapeStudyText(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

function sameStudyUser() {
    const activeUser = getUser();

    return Boolean(
        activeUser &&
        studyUser &&
        activeUser.id === studyUser.id
    );
}

function studyDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatStudyMinutes(minutes) {
    const total = Math.max(0, Math.round(Number(minutes) || 0));

    const hours = Math.floor(total / 60);
    const remainder = total % 60;

    if (hours === 0) {
        return `${remainder}m`;
    }

    if (remainder === 0) {
        return `${hours}h`;
    }

    return `${hours}h ${remainder}m`;
}


// 05. LOCAL STORAGE

function readStudyStorage(key, fallback) {
    try {
        const value = localStorage.getItem(
            getPersonalStorageKey(key)
        );

        return value === null ? fallback : JSON.parse(value);

    } catch (error) {
        console.error(error);
        return fallback;
    }
}

function saveStudyStorage(key, value) {
    if (!sameStudyUser()) {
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
        showStudyToast("Unable to save your changes.");
        return false;
    }
}

function readStudyArray(key) {
    const data = readStudyStorage(key, []);
    return Array.isArray(data) ? data : [];
}

function loadStudyData() {

    studySessions = getSharedStudySessions();

    personalPlaylists = readStudyArray(STUDY_KEYS.playlists)
        .filter(playlist =>
            playlist &&
            /^[A-Za-z0-9]{22}$/.test(playlist.id) &&
            typeof playlist.name === "string"
        );

    const savedSettings = readStudyStorage(
        STUDY_KEYS.settings,
        DEFAULT_TIMER_SETTINGS
    ) || DEFAULT_TIMER_SETTINGS;

    timerSettings = {
        focus: validStudyDuration(savedSettings.focus, 180, 25),
        short: validStudyDuration(savedSettings.short, 60, 5),
        long: validStudyDuration(savedSettings.long, 120, 15),
        sound: savedSettings.sound !== false
    };
}

function validStudyDuration(value, maximum, fallback) {
    const number = Number(value);

    return Number.isInteger(number) &&
        number >= 1 &&
        number <= maximum
        ? number
        : fallback;
}


// 06. PROFILE AND THEME

function initialiseStudyProfile() {

    studyElement("sidebarName").textContent =
        studyUser.name || "Student";

    renderStudentAvatar("sidebarAvatar", studyUser);
    renderStudentAvatar("studyAvatar", studyUser);

    const firstName = (studyUser.name || "Student")
        .trim().split(/\s+/)[0];

    studyElement("studyGreeting").textContent =
        `Ready to lock in, ${firstName}?`;

    const color = Object.hasOwn(
        STUDY_ACCENTS,
        studyUser.accentColor
    ) ? studyUser.accentColor : "#D40000";

    document.documentElement.style.setProperty(
        "--primary", color
    );

    document.documentElement.style.setProperty(
        "--primary-hover", STUDY_ACCENTS[color]
    );
}


// 07. SUBJECTS FROM ACADEMICS

function initialiseSubjects() {

    const select = studyElement("studySubject");
    const previousValue = select.value;

    select.replaceChildren(
        new Option("General study", "General study"),
        new Option("Personal revision", "Personal revision"),
        new Option("Assignment research", "Assignment research")
    );

    const subjects = readStudyArray(STUDY_KEYS.subjects);

    const semesters = [...new Set(
        subjects.map(subject => Number(subject.semester))
    )].filter(Number.isFinite).sort((a, b) => b - a);

    semesters.forEach(semester => {

        const group = document.createElement("optgroup");

        group.label = `Semester ${semester}`;

        subjects.filter(subject =>
            Number(subject.semester) === semester
        ).forEach(subject => {

            const name = `${subject.code} — ${subject.name}`;

            group.appendChild(new Option(name, name));
        });

        select.appendChild(group);
    });

    const exists = Array.from(select.options).some(
        option => option.value === previousValue
    );

    select.value = exists ? previousValue : "General study";
}


// ==========================================
// 08. INITIALISE SHARED TIMER
// ==========================================

function initialiseTimer() {

    studyElement("startTimer")
        .addEventListener("click", toggleTimer);

    studyElement("resetTimer")
        .addEventListener("click", resetTimer);

    studyElement("skipTimer")
        .addEventListener("click", skipTimer);

    document.querySelectorAll(".timer-mode")
        .forEach(button => {

            button.addEventListener("click", () => {

                changeTimerMode(button.dataset.mode);
            });
        });

    document.querySelectorAll("[data-minutes]")
        .forEach(button => {

            button.addEventListener("click", () => {

                setFocusPreset(
                    Number(button.dataset.minutes)
                );
            });
        });

    studyElement("studySubject")
        .addEventListener("change", () => {

            if (!setSharedTimerSubject(
                studyElement("studySubject").value
            )) {

                showStudyToast("Unable to change subject.");
            }

            updateTimerDisplay();
        });

    studyElement("timerRing").style.strokeDasharray =
        TIMER_CIRCUMFERENCE;

    window.addEventListener(
        "studyspaceTimerUpdated",
        updateTimerDisplay
    );

    window.addEventListener(
        "studyspaceProgressUpdated",
        refreshStudySessions
    );

    window.addEventListener(
        "studyspaceTimerCompleted",
        event => {

            if (!sameStudyUser()) return;

            playCompletionSound();

            refreshStudySessions();

            updateTimerDisplay();

            if (event.detail.mode === "focus") {

                showStudyToast(
                    "Focus session complete. Time for a break!"
                );

            } else {

                showStudyToast(
                    "Break complete. Ready for another focus session?"
                );
            }
        }
    );

    updateTimerDisplay();
}


// 09. REFRESH SHARED STUDY SESSIONS

function refreshStudySessions() {

    if (!sameStudyUser()) return;

    studySessions = getSharedStudySessions();

    renderStudyStatistics();

    renderSessionHistory();
}


// 10. SAVE TIMER

function saveStudyTimer() {

    // Timer changes are saved automatically
    // through the shared timer system.

    if (!sameStudyUser()) return;

    checkCompletedStudyTimers();
}


// 11. RESTORE SHARED TIMER

function restoreStudyTimer() {

    if (!sameStudyUser()) return;

    clearInterval(timerInterval);

    checkCompletedStudyTimers();

    updateTimerDisplay();

    timerInterval = setInterval(
        tickTimer,
        250
    );
}


// 12. PREPARE TIMER

function prepareTimer() {

    if (!sameStudyUser()) return false;

    if (!resetSharedTimer()) {

        showStudyToast("Unable to reset timer.");

        return false;
    }

    updateTimerDisplay();

    return true;
}


// 13. START / PAUSE / RESUME

function toggleTimer() {

    if (!sameStudyUser()) return;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (timer.state === "running") {

        pauseTimer();

    } else {

        startTimer();
    }
}


function startTimer() {

    if (!sameStudyUser()) return;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (timer.state === "running") return;

    prepareCompletionSound();

    const subject =
        studyElement("studySubject").value ||
        "General study";

    if (!startSharedTimer(subject)) {

        showStudyToast("Unable to start timer.");

        return;
    }

    updateTimerDisplay();
}


function pauseTimer() {

    if (!sameStudyUser()) return;

    pauseSharedTimer();

    updateTimerDisplay();
}


// 14. TIMER COUNTDOWN

function tickTimer() {

    if (!sameStudyUser()) {

        clearInterval(timerInterval);

        timerInterval = null;

        return;
    }

    checkCompletedStudyTimers();

    updateTimerDisplay();
}


// 15. UPDATE TIMER DISPLAY

function updateTimerDisplay() {

    if (!sameStudyUser()) return;

    const timer = getSharedTimer();

    timerSettings = getSharedTimerSettings();

    timerMode = timer.mode;

    timerState = timer.state;

    timerDeadline = timer.deadline;

    totalSeconds = timer.total;

    remainingSeconds = Math.max(
        0,
        timer.remaining
    );

    activeSubject =
        timer.subject || "General study";

    const minutes = Math.floor(
        remainingSeconds / 60
    );

    const seconds = remainingSeconds % 60;

    const display =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");

    studyElement("timerDisplay").textContent =
        display;

    // Circular progress indicator.

    const progress = totalSeconds > 0

        ? Math.min(
            1,
            remainingSeconds / totalSeconds
        )

        : 0;

    studyElement("timerRing").style.strokeDashoffset =
        TIMER_CIRCUMFERENCE * (1 - progress);

    // Timer status and controls.

    let status = "";

    let buttonText = "";

    let buttonIcon = "play";

    const savingSession =
        timerState === "running" &&
        remainingSeconds === 0;

    if (savingSession) {

        status = "SAVING SESSION";

        buttonText = "Please wait";

    } else if (timerState === "running") {

        status = timerMode === "focus"

            ? "STAY FOCUSED"

            : "ENJOY YOUR BREAK";

        buttonText = "Pause";

        buttonIcon = "pause";

    } else if (timerState === "paused") {

        status = "SESSION PAUSED";

        buttonText = "Resume";

    } else {

        status = timerMode === "focus"

            ? "READY TO FOCUS"

            : "TIME TO RECHARGE";

        buttonText = timerMode === "focus"

            ? "Start focus"

            : "Start break";
    }

    studyElement("timerStatus").textContent =
        status;

    studyElement("startTimerText").textContent =
        buttonText;

    const startButton = studyElement("startTimer");

    startButton.disabled = savingSession;

    studyElement("resetTimer").disabled =
        savingSession;

    studyElement("skipTimer").disabled =
        savingSession;

    // Update the timer icon.

    if (startButton.dataset.icon !== buttonIcon) {

        const oldIcon =
            startButton.querySelector("svg, i");

        if (oldIcon) oldIcon.remove();

        const icon = document.createElement("i");

        icon.setAttribute(
            "data-lucide",
            buttonIcon
        );

        startButton.prepend(icon);

        startButton.dataset.icon = buttonIcon;

        refreshStudyIcons();
    }

    // Synchronise the selected subject.

    const subjectSelect =
        studyElement("studySubject");

    const subjectExists = Array.from(
        subjectSelect.options
    ).some(option =>
        option.value === activeSubject
    );

    if (!subjectExists) {

        subjectSelect.add(
            new Option(activeSubject, activeSubject)
        );
    }

    subjectSelect.value = activeSubject;

    subjectSelect.disabled =
        timerState !== "idle";

    // Synchronise timer mode buttons.

    document.querySelectorAll(".timer-mode")
        .forEach(button => {

            const active =
                button.dataset.mode === timerMode;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

            button.disabled = savingSession;
        });

    // Synchronise focus duration presets.

    document.querySelectorAll("[data-minutes]")
        .forEach(button => {

            const active =
                Number(button.dataset.minutes) ===
                timerSettings.focus;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

            button.disabled = savingSession;
        });

    // Display countdown in browser tab.

    document.title = timerState === "running"

        ? `${display} | StudySpace`

        : "Study Room | StudySpace";
}


// 16. CONFIRM TIMER CHANGES

function hasUnfinishedTimer() {

    const timer = getSharedTimer();

    return timer.state === "running" ||
        timer.state === "paused";
}


function confirmTimerChange() {

    if (!sameStudyUser()) return false;

    checkCompletedStudyTimers();

    const timer = getSharedTimer();

    if (
        timer.state === "running" &&
        timer.remaining === 0
    ) {

        showStudyToast(
            "Your completed session is waiting to be saved."
        );

        return false;
    }

    if (!hasUnfinishedTimer()) return true;

    return confirm(
        "Your current session is unfinished. " +
        "Changing the timer will discard this session. Continue?"
    );
}


// 17. RESET TIMER

function resetTimer() {

    if (!confirmTimerChange()) return;

    if (prepareTimer()) {

        showStudyToast("Timer reset.");
    }
}


// 18. CHANGE TIMER MODE

function changeTimerMode(mode) {

    if (!["focus", "short", "long"].includes(mode)) {

        return;
    }

    if (mode === getSharedTimer().mode) return;

    if (!confirmTimerChange()) return;

    if (!changeSharedTimerMode(mode)) {

        showStudyToast("Unable to change timer mode.");

        return;
    }

    updateTimerDisplay();
}


// 19. SKIP TIMER

function skipTimer() {

    if (!confirmTimerChange()) return;

    const timer = getSharedTimer();

    const nextMode = timer.mode === "focus"

        ? "short"

        : "focus";

    if (!changeSharedTimerMode(nextMode)) {

        showStudyToast("Unable to skip session.");

        return;
    }

    updateTimerDisplay();

    showStudyToast(
        "Session skipped. No study time recorded."
    );
}


// 20. FOCUS PRESETS

function setFocusPreset(minutes) {

    if (![25, 45, 60, 90].includes(minutes)) {

        return;
    }

    if (!confirmTimerChange()) return;

    if (!setSharedFocusDuration(minutes)) {

        showStudyToast("Unable to update duration.");

        return;
    }

    updateTimerDisplay();

    showStudyToast(
        `Focus duration set to ${minutes} minutes.`
    );
}


// 21. COMPLETE TIMER

function completeTimer() {

    // Session completion and recording are now
    // managed centrally inside script.js.

    checkCompletedStudyTimers();

    updateTimerDisplay();

    refreshStudySessions();
}


// 22. COMPLETION SOUND

function prepareCompletionSound() {

    if (!timerSettings.sound) return;

    try {

        const AudioClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioClass) return;

        if (!audioContext) {
            audioContext = new AudioClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => {});
        }

    } catch (error) {
        console.warn("Timer audio unavailable.");
    }
}

function playCompletionSound() {

    if (!timerSettings.sound ||
        !audioContext ||
        audioContext.state !== "running") return;

    try {

        const start = audioContext.currentTime;

        [523.25, 659.25, 783.99].forEach((frequency, index) => {

            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const time = start + index * 0.16;

            oscillator.type = "sine";
            oscillator.frequency.value = frequency;

            gain.gain.setValueAtTime(0.0001, time);

            gain.gain.exponentialRampToValueAtTime(
                0.07, time + 0.03
            );

            gain.gain.exponentialRampToValueAtTime(
                0.0001, time + 0.3
            );

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.start(time);
            oscillator.stop(time + 0.32);
        });

    } catch (error) {
        console.warn("Unable to play timer sound.");
    }
}


// ==========================================
// 23. SHARED TIMER SETTINGS
// ==========================================

function initialiseTimerSettings() {

    studyElement("timerSettingsButton")
        .addEventListener(
            "click",
            openTimerSettings
        );

    studyElement("closeTimerSettings")
        .addEventListener("click", () => {

            studyElement("timerSettingsDialog")
                .close();
        });

    studyElement("timerSettingsForm")
        .addEventListener(
            "submit",
            saveTimerSettings
        );
}


function openTimerSettings() {

    timerSettings = getSharedTimerSettings();

    studyElement("focusDuration").value =
        timerSettings.focus;

    studyElement("shortDuration").value =
        timerSettings.short;

    studyElement("longDuration").value =
        timerSettings.long;

    studyElement("completionSound").checked =
        timerSettings.sound;

    showMessage(
        "timerSettingsMessage",
        ""
    );

    studyElement("timerSettingsDialog")
        .showModal();
}


function saveTimerSettings(event) {

    event.preventDefault();

    if (!sameStudyUser()) return;

    const focus = Number(
        studyElement("focusDuration").value
    );

    const short = Number(
        studyElement("shortDuration").value
    );

    const long = Number(
        studyElement("longDuration").value
    );

    // Validate timer durations.

    if (
        !Number.isInteger(focus) ||
        focus < 1 ||
        focus > 180 ||

        !Number.isInteger(short) ||
        short < 1 ||
        short > 60 ||

        !Number.isInteger(long) ||
        long < 1 ||
        long > 120
    ) {

        showMessage(
            "timerSettingsMessage",
            "Please enter valid timer durations.",
            "error"
        );

        return;
    }

    checkCompletedStudyTimers();

    const currentTimer = getSharedTimer();

    if (
        currentTimer.state === "running" &&
        currentTimer.remaining === 0
    ) {

        showMessage(
            "timerSettingsMessage",
            "Please wait until your session is saved.",
            "error"
        );

        return;
    }

    const previousSettings =
        getSharedTimerSettings();

    const updated = {

        focus: focus,

        short: short,

        long: long,

        sound: studyElement(
            "completionSound"
        ).checked
    };

    const durationChanged =
        updated[currentTimer.mode] !==
        previousSettings[currentTimer.mode];

    if (
        durationChanged &&
        !confirmTimerChange()
    ) {

        return;
    }

    // Save settings for both pages.

    if (!savePersonalData(
        STUDY_KEYS.settings,
        updated
    )) {

        showMessage(
            "timerSettingsMessage",
            "Unable to save timer settings.",
            "error"
        );

        return;
    }

    timerSettings = updated;

    // Reset the current duration only when changed.

    if (durationChanged) {

        if (!resetSharedTimer()) {

            savePersonalData(
                STUDY_KEYS.settings,
                previousSettings
            );

            timerSettings =
                getSharedTimerSettings();

            showMessage(
                "timerSettingsMessage",
                "Unable to update timer duration.",
                "error"
            );

            return;
        }
    }

    updateTimerDisplay();

    studyElement("timerSettingsDialog")
        .close();

    showStudyToast("Timer settings saved.");
}


// 24. DISTRACTION-FREE FOCUS MODE

function initialiseFocusMode() {

    studyElement("focusModeButton")
        .addEventListener("click", toggleFocusMode);

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" &&
            document.body.classList.contains("focus-mode")) {

            setFocusMode(false);
        }
    });
}

function toggleFocusMode() {

    setFocusMode(
        !document.body.classList.contains("focus-mode")
    );
}

function setFocusMode(enabled) {

    document.body.classList.toggle("focus-mode", enabled);

    studyElement("focusPanel")
        .classList.toggle("expanded", enabled);

    const button = studyElement("focusModeButton");

    button.innerHTML = enabled
        ? '<i data-lucide="minimize"></i>'
        : '<i data-lucide="maximize"></i>';

    button.setAttribute(
        "aria-label",
        enabled
            ? "Exit distraction-free mode"
            : "Enter distraction-free mode"
    );

    button.setAttribute("aria-pressed", String(enabled));

    refreshStudyIcons();
}


// 25. INITIALISE SPOTIFY

function initialisePlaylists() {

    studyElement("addPlaylistButton")
        .addEventListener("click", openPlaylistDialog);

    studyElement("emptyPlaylistButton")
        .addEventListener("click", openPlaylistDialog);

    studyElement("closePlaylistDialog")
        .addEventListener("click", () => {
            studyElement("playlistDialog").close();
        });

    studyElement("playlistForm")
        .addEventListener("submit", addPersonalPlaylist);

    renderCuratedPlaylists();
    renderPersonalPlaylists();
}


// 26. SPOTIFY URL VALIDATION

function extractSpotifyPlaylistId(value) {

    try {

        const url = new URL(value.trim());

        if (url.protocol !== "https:" ||
            url.hostname !== "open.spotify.com" ||
            url.port ||
            url.username ||
            url.password) {

            return null;
        }

        const match = url.pathname.match(
            /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?playlist\/([A-Za-z0-9]{22})\/?$/i
        );

        return match ? match[1] : null;

    } catch (error) {
        return null;
    }
}


// 27. RENDER CURATED PLAYLISTS

function renderCuratedPlaylists() {

    const container = studyElement("curatedPlaylists");

    container.replaceChildren();

    CURATED_PLAYLISTS.forEach(playlist => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "playlist-card";

        const selected = selectedPlaylist?.id === playlist.id;

        button.classList.toggle("selected", selected);

        button.setAttribute("aria-pressed", String(selected));

        button.innerHTML = `
            <div class="playlist-art ${playlist.artwork}">
                <i data-lucide="${playlist.icon}"></i>
            </div>

            <strong>${playlist.name}</strong>

            <small>${playlist.description}</small>

            <div class="playlist-card-footer">
                <span>Spotify</span>

                <span class="playlist-play-icon">
                    <i data-lucide="play"></i>
                </span>
            </div>
        `;

        button.addEventListener("click", () => {
            selectPlaylist(playlist);
        });

        container.appendChild(button);
    });

    refreshStudyIcons();
}


// 28. PLAY SELECTED PLAYLIST

function selectPlaylist(playlist) {

    if (!/^[A-Za-z0-9]{22}$/.test(playlist.id)) {

        showStudyToast("Invalid Spotify playlist.");
        return;
    }

    const player = studyElement("spotifyPlayer");

    const samePlaylist = selectedPlaylist?.id === playlist.id;

    selectedPlaylist = playlist;

    studyElement("nowPlayingTitle").textContent =
        playlist.name;

    studyElement("spotifyPlaceholder")
        .classList.add("hidden");

    player.classList.remove("hidden");

    if (!samePlaylist) {

        player.src =
            `https://open.spotify.com/embed/playlist/${playlist.id}?theme=0`;
    }

    const link = studyElement("openSpotifyLink");

    link.href =
        `https://open.spotify.com/playlist/${playlist.id}`;

    link.classList.remove("hidden");

    renderCuratedPlaylists();
    renderPersonalPlaylists();

    showStudyToast("Press play to enjoy your playlist.");
}

function clearSpotifyPlayer() {

    selectedPlaylist = null;

    const player = studyElement("spotifyPlayer");

    player.removeAttribute("src");
    player.classList.add("hidden");

    studyElement("spotifyPlaceholder")
        .classList.remove("hidden");

    studyElement("openSpotifyLink")
        .classList.add("hidden");

    studyElement("nowPlayingTitle").textContent =
        "Choose a playlist";

    renderCuratedPlaylists();
    renderPersonalPlaylists();
}


// 29. ADD PERSONAL PLAYLIST

function openPlaylistDialog() {

    studyElement("playlistForm").reset();

    showMessage("playlistMessage", "");

    studyElement("playlistDialog").showModal();

    studyElement("playlistName").focus();
}

function addPersonalPlaylist(event) {

    event.preventDefault();

    const name = studyElement("playlistName").value.trim();
    const url = studyElement("playlistURL").value.trim();

    const id = extractSpotifyPlaylistId(url);

    if (!name || name.length > 60) {

        showMessage(
            "playlistMessage",
            "Please enter a valid playlist name.",
            "error"
        );

        return;
    }

    if (!id) {

        showMessage(
            "playlistMessage",
            "Please enter a valid Spotify playlist link.",
            "error"
        );

        return;
    }

    personalPlaylists = readStudyArray(STUDY_KEYS.playlists);

    if (personalPlaylists.some(playlist => playlist.id === id)) {

        showMessage(
            "playlistMessage",
            "This playlist is already in your collection.",
            "error"
        );

        return;
    }

    if (personalPlaylists.length >= 50) {

        showMessage(
            "playlistMessage",
            "Your playlist collection is full.",
            "error"
        );

        return;
    }

    const playlist = {
        id,
        name,
        url: `https://open.spotify.com/playlist/${id}`,
        createdAt: new Date().toISOString()
    };

    const updated = [...personalPlaylists, playlist];

    if (!saveStudyStorage(STUDY_KEYS.playlists, updated)) return;

    personalPlaylists = updated;

    studyElement("playlistDialog").close();

    renderPersonalPlaylists();

    selectPlaylist(playlist);

    showStudyToast("Playlist added to your collection.");
}


// 30. PROFILE PLAYLIST

function getProfilePlaylist() {

    if (!studyUser.playlistUrl) return null;

    const id = extractSpotifyPlaylistId(studyUser.playlistUrl);

    if (!id) return null;

    return {
        id,
        name: studyUser.favouriteMusic || "My profile playlist",
        fromProfile: true
    };
}


// 31. RENDER PERSONAL PLAYLISTS

function renderPersonalPlaylists() {

    const container = studyElement("personalPlaylists");

    container.replaceChildren();

    const playlists = [...personalPlaylists];

    const profilePlaylist = getProfilePlaylist();

    if (profilePlaylist &&
        !playlists.some(playlist => playlist.id === profilePlaylist.id)) {

        playlists.unshift(profilePlaylist);
    }

    studyElement("emptyPlaylistButton")
        .classList.toggle("hidden", playlists.length > 0);

    playlists.forEach(playlist => {

        const row = document.createElement("div");

        row.className = "personal-playlist-row";

        row.classList.toggle(
            "selected",
            selectedPlaylist?.id === playlist.id
        );

        row.innerHTML = `
            <div class="personal-playlist-icon">
                <i data-lucide="music-2"></i>
            </div>

            <div class="personal-playlist-info">
                <strong>${escapeStudyText(playlist.name)}</strong>

                <small>
                    ${playlist.fromProfile ? "From your profile" : "Spotify playlist"}
                </small>
            </div>

            <button type="button"
                    class="personal-playlist-play"
                    aria-label="Play playlist">
                <i data-lucide="play"></i>
            </button>

            ${playlist.fromProfile ? "" : `
                <button type="button"
                        class="personal-playlist-delete"
                        aria-label="Remove playlist">
                    <i data-lucide="trash-2"></i>
                </button>
            `}
        `;

        row.querySelector(".personal-playlist-play")
            .addEventListener("click", () => {
                selectPlaylist(playlist);
            });

        const deleteButton =
            row.querySelector(".personal-playlist-delete");

        if (deleteButton) {

            deleteButton.addEventListener("click", () => {
                deletePersonalPlaylist(playlist.id);
            });
        }

        container.appendChild(row);
    });

    refreshStudyIcons();
}


// 32. DELETE PERSONAL PLAYLIST

function deletePersonalPlaylist(id) {

    if (!confirm("Remove this playlist from your collection?")) {
        return;
    }

    const existing = readStudyArray(STUDY_KEYS.playlists);

    const updated = existing.filter(playlist => playlist.id !== id);

    if (!saveStudyStorage(STUDY_KEYS.playlists, updated)) return;

    personalPlaylists = updated;

    if (selectedPlaylist?.id === id) {
        clearSpotifyPlayer();
    }

    renderPersonalPlaylists();

    showStudyToast("Playlist removed.");
}


// 33. STUDY STATISTICS

function getStudyWeekRange() {

    const today = new Date();

    const start = new Date(today);

    const day = start.getDay();

    start.setDate(start.getDate() - ((day + 6) % 7));

    const end = new Date(start);

    end.setDate(start.getDate() + 6);

    return {
        start: studyDateKey(start),
        end: studyDateKey(end)
    };
}

function getTodaySessions() {

    const today = studyDateKey();

    return studySessions.filter(
        session => session.date === today
    );
}

function getWeeklySessions() {

    const week = getStudyWeekRange();

    return studySessions.filter(session =>
        session.date >= week.start &&
        session.date <= week.end
    );
}

function sumStudyMinutes(sessions) {

    return sessions.reduce((total, session) => {

        const minutes = Number(session.minutes);

        return total + (
            Number.isFinite(minutes) && minutes > 0
                ? minutes
                : 0
        );

    }, 0);
}

function renderStudyStatistics() {

    const today = getTodaySessions();
    const week = getWeeklySessions();

    const todayMinutes = sumStudyMinutes(today);
    const weeklyMinutes = sumStudyMinutes(week);

    studyElement("todayStudyTime").textContent =
        formatStudyMinutes(todayMinutes);

    studyElement("todaySessionCount").textContent =
        today.length;

    studyElement("weeklyStudyTime").textContent =
        formatStudyMinutes(weeklyMinutes);

    renderDailyStudyGoal(todayMinutes);
}


// 34. DAILY STUDY GOAL

function renderDailyStudyGoal(todayMinutes) {

    const rawGoal = Number(studyUser.studyGoal);

    const goal = Number.isFinite(rawGoal) && rawGoal > 0
        ? rawGoal
        : 120;

    const percentage = Math.round(todayMinutes / goal * 100);

    const fill = Math.min(100, percentage);

    studyElement("studyGoalPercentage").textContent =
        `${percentage}%`;

    studyElement("studyGoalFill").style.width =
        `${fill}%`;

    studyElement("studyGoalTrack").setAttribute(
        "aria-valuenow", String(fill)
    );

    studyElement("studyGoalMinutes").textContent =
        `${todayMinutes} of ${goal} minutes`;

    studyElement("studyGoalDescription").textContent =
        todayMinutes >= goal
            ? "You've reached your study goal for today."
            : `${goal - todayMinutes} minutes remaining. Keep going.`;
}


// 35. SESSION HISTORY

function initialiseSessionHistory() {

    studyElement("historyFilter")
        .addEventListener("change", renderSessionHistory);
}

function formatSessionDate(session) {

    const date = new Date(session.completedAt);

    if (Number.isNaN(date.getTime())) {
        return session.date || "Unknown date";
    }

    const day = session.date === studyDateKey()
        ? "Today"
        : date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    const time = date.toLocaleTimeString("en-MY", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

    return `${day}, ${time}`;
}

function renderSessionHistory() {

    const container = studyElement("sessionHistory");

    const filter = studyElement("historyFilter").value;

    let sessions = [...studySessions];

    if (filter === "today") {
        sessions = getTodaySessions();
    } else if (filter === "week") {
        sessions = getWeeklySessions();
    }

    sessions.sort((a, b) =>
        String(b.completedAt || "")
            .localeCompare(String(a.completedAt || ""))
    );

    container.replaceChildren();

    studyElement("sessionEmpty")
        .classList.toggle("hidden", sessions.length > 0);

    sessions.forEach(session => {

        const row = document.createElement("div");

        row.className = "session-row";

        row.innerHTML = `
            <div class="session-icon">
                <i data-lucide="clock"></i>
            </div>

            <div class="session-info">
                <strong>
                    ${escapeStudyText(session.subject || "General study")}
                </strong>

                <small>
                    ${escapeStudyText(formatSessionDate(session))}
                </small>
            </div>

            <span class="session-duration">
                ${formatStudyMinutes(session.minutes)}
            </span>

            <button type="button"
                    class="session-delete"
                    aria-label="Delete focus session">
                <i data-lucide="trash-2"></i>
            </button>
        `;

        row.querySelector(".session-delete")
            .addEventListener("click", () => {
                deleteFocusSession(session.id);
            });

        container.appendChild(row);
    });

    refreshStudyIcons();
}


// 36. DELETE STUDY SESSION

function deleteFocusSession(id) {

    if (!sameStudyUser()) return;

    const confirmed = confirm(
        "Delete this focus session? " +
        "Your study statistics will be updated."
    );

    if (!confirmed) return;

    checkCompletedStudyTimers();

    try {

        const existing =
            readStoredStudySessions();

        const updated = existing.filter(
            session => session.id !== id
        );

        if (!savePersonalData(
            STUDY_KEYS.sessions,
            updated
        )) {

            showStudyToast(
                "Unable to delete focus session."
            );

            return;
        }

        window.dispatchEvent(
            new Event("studyspaceProgressUpdated")
        );

        showStudyToast("Focus session removed.");

    } catch (error) {

        console.error(error);

        showStudyToast(
            "Unable to delete focus session."
        );
    }
}


// 37. SIDEBAR NAVIGATION

function initialiseStudyNavigation() {

    const sidebar = studyElement("sidebar");
    const overlay = studyElement("sidebarOverlay");
    const menuButton = studyElement("menuButton");

    function setSidebar(open) {

        sidebar.classList.toggle("open", open);

        overlay.classList.toggle("visible", open);

        menuButton.setAttribute(
            "aria-expanded", String(open)
        );
    }

    menuButton.addEventListener("click", () => {

        setSidebar(!sidebar.classList.contains("open"));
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

                showStudyToast("This page is coming soon.");

                setSidebar(false);
            });
        });

    // Navigation no longer resets the running timer.

    studyElement("logoutButton")
        .addEventListener("click", () => {

            saveStudyTimer();

            clearInterval(timerInterval);

            logout();
        });
}


// 38. REFRESH PERSONAL DATA

function refreshStudyData() {

    if (!studyUser) return;

    if (!sameStudyUser()) {

        clearInterval(timerInterval);

        logout();

        return;
    }

    studyUser = getUser();

    studySessions = readStudyArray(STUDY_KEYS.sessions);

    personalPlaylists = readStudyArray(STUDY_KEYS.playlists);

    initialiseStudyProfile();

    if (timerState === "running") {
        tickTimer();
    }

    if (!hasUnfinishedTimer()) {
        initialiseSubjects();
    }

    renderStudyStatistics();
    renderSessionHistory();
    renderPersonalPlaylists();
}


// 39. SAVE AND RESTORE WHEN NAVIGATING

window.addEventListener("pagehide", () => {

    if (!sameStudyUser()) return;

    saveStudyTimer();

    clearInterval(timerInterval);
});

window.addEventListener("pageshow", event => {

    if (event.persisted && studyUser) {

        restoreStudyTimer();

        refreshStudyData();
    }
});

document.addEventListener("visibilitychange", () => {

    if (document.visibilityState === "visible") {
        refreshStudyData();
    }
});


// 40. TOAST NOTIFICATIONS

function showStudyToast(message) {

    const toast = studyElement("studyToast");

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(studyToastTimeout);

    studyToastTimeout = setTimeout(() => {

        toast.classList.remove("visible");

    }, 3500);
}


// ==========================================
// END OF STUDYSPACE STUDY ROOM JAVASCRIPT
// ==========================================

