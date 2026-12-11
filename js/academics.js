// ==========================================
// STUDYSPACE - ACADEMICS JAVASCRIPT
// ==========================================


// ==========================================
// 01. GLOBAL VARIABLES
// ==========================================

let academicUser = null;
let academicSubjects = [];
let semesterRecords = [];

let academicChart = null;
let gradeChart = null;

let academicToastTimeout = null;
let targetCGPA = 3.75;

const ACADEMIC_STORAGE_KEY = "studyspaceSubjects";
const SEMESTER_STORAGE_KEY = "studyspaceSemesters";
const TARGET_STORAGE_KEY = "studyspaceTargetCGPA";


// ==========================================
// 02. GRADING SYSTEM
// ==========================================

const GRADE_POINTS = {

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

const ACADEMIC_ACCENTS = {

    "#D40000": "#B80000",
    "#2457C5": "#19449E",
    "#7952B3": "#634096",
    "#28754E": "#205F40"

};


// ==========================================
// 03. INITIALISE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    if (!requireLogin()) return;

    academicUser = getUser();

    if (!academicUser) {

        logout();
        return;

    }

    loadAcademicData();

    initialiseAcademicProfile();
    initialiseAcademicNavigation();
    initialiseGradeOptions();
    initialiseSubjectForm();
    initialiseSemesterHistory();
    initialiseFilters();
    initialiseAcademicGoals();

    renderAcademics();

    refreshAcademicIcons();

    console.log("StudySpace Academics ready.");

});


// ==========================================
// 04. HELPER FUNCTIONS
// ==========================================

function academicElement(id) {

    return document.getElementById(id);

}


function refreshAcademicIcons() {

    if (window.lucide) {

        lucide.createIcons();

    }

}


function hasGrade(subject) {

    return Object.hasOwn(GRADE_POINTS, subject.grade);

}


function formatAcademicGPA(value) {

    if (value === null || value === undefined) {

        return "—";

    }

    return Number(value).toFixed(2);

}


function escapeAcademicText(value) {

    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML;

}


function createAcademicId() {

    if (window.crypto && crypto.randomUUID) {

        return crypto.randomUUID();

    }

    return Date.now().toString(36) +

        Math.random().toString(36).slice(2);

}


function sameAcademicUser() {

    const activeUser = getUser();

    if (!activeUser || !academicUser) {

        return false;

    }

    return activeUser.id && academicUser.id

        ? activeUser.id === academicUser.id

        : String(activeUser.email).toLowerCase() ===
          String(academicUser.email).toLowerCase();

}


// ==========================================
// 05. PERSONAL STORAGE
// ==========================================

function academicStorageKey(key) {

    if (typeof getPersonalStorageKey === "function") {

        return getPersonalStorageKey(key);

    }

    const identifier = academicUser.id ||

        String(academicUser.email).toLowerCase();

    return `${key}_${identifier}`;

}


function readAcademicArray(key) {

    try {

        const data = JSON.parse(

            localStorage.getItem(
                academicStorageKey(key)
            ) || "[]"

        );

        return Array.isArray(data) ? data : [];

    } catch (error) {

        console.error(error);

        return [];

    }

}


function loadAcademicData() {

    academicSubjects = readAcademicArray(

        ACADEMIC_STORAGE_KEY

    );

    semesterRecords = readAcademicArray(

        SEMESTER_STORAGE_KEY

    );

    try {

        const savedTarget = Number(

            localStorage.getItem(

                academicStorageKey(TARGET_STORAGE_KEY)

            ) || 3.75

        );

        targetCGPA = Number.isFinite(savedTarget) &&
            savedTarget > 0 &&
            savedTarget <= 4

            ? savedTarget

            : 3.75;

    } catch (error) {

        targetCGPA = 3.75;

    }

}


function saveSubjects(subjects) {

    if (!sameAcademicUser()) {

        logout();

        return false;

    }

    try {

        localStorage.setItem(

            academicStorageKey(ACADEMIC_STORAGE_KEY),

            JSON.stringify(subjects)

        );

        academicSubjects = subjects;

        return true;

    } catch (error) {

        console.error(error);

        showAcademicToast("Unable to save subjects.");

        return false;

    }

}


function storeSemesterRecords(records) {

    if (!sameAcademicUser()) {

        logout();

        return false;

    }

    try {

        localStorage.setItem(

            academicStorageKey(SEMESTER_STORAGE_KEY),

            JSON.stringify(records)

        );

        semesterRecords = records;

        return true;

    } catch (error) {

        console.error(error);

        showAcademicToast("Unable to save semester.");

        return false;

    }

}


// ==========================================
// 06. STUDENT PROFILE AND AVATAR
// ==========================================

function initialiseAcademicProfile() {

    academicElement("sidebarName").textContent =

        academicUser.name || "Student";

    setAcademicAvatar("sidebarAvatar");
    setAcademicAvatar("academicAvatar");

    const color = Object.hasOwn(

        ACADEMIC_ACCENTS,

        academicUser.accentColor

    )

        ? academicUser.accentColor

        : "#D40000";

    document.documentElement.style.setProperty(

        "--primary",

        color

    );

    document.documentElement.style.setProperty(

        "--primary-hover",

        ACADEMIC_ACCENTS[color]

    );

}


function setAcademicAvatar(id) {

    const avatar = academicElement(id);

    if (!avatar) return;

    if (typeof renderStudentAvatar === "function") {

        renderStudentAvatar(id, academicUser);

        return;

    }

    avatar.replaceChildren();

    avatar.style.overflow = "hidden";

    if (academicUser.profilePicture) {

        const image = document.createElement("img");

        image.src = academicUser.profilePicture;
        image.alt = "Profile picture";

        image.style.width = "100%";
        image.style.height = "100%";
        image.style.objectFit = "cover";

        avatar.appendChild(image);

    } else {

        avatar.textContent =

            (academicUser.name || "Student")

                .charAt(0)

                .toUpperCase();

    }

}


// ==========================================
// 07. GPA CALCULATION
// ==========================================

function calculateGPA(subjects) {

    let totalCredits = 0;
    let totalPoints = 0;

    subjects.filter(hasGrade).forEach(subject => {

        const credits = Number(subject.credits);

        if (!Number.isFinite(credits) ||
            credits <= 0) return;

        totalCredits += credits;

        totalPoints += credits *

            GRADE_POINTS[subject.grade];

    });

    return totalCredits > 0

        ? totalPoints / totalCredits

        : null;

}


// ==========================================
// 08. GET ALL SEMESTERS
// ==========================================

function getSemesters() {

    return [...new Set([

        ...semesterRecords.map(record =>

            Number(record.semester)

        ),

        ...academicSubjects.map(subject =>

            Number(subject.semester)

        )

    ])].filter(number =>

        Number.isInteger(number) && number > 0

    ).sort((a, b) => a - b);

}


// ==========================================
// 09. BUILD ACADEMIC HISTORY
// ==========================================

function getAcademicHistory() {

    let cumulativePoints = 0;
    let cumulativeCredits = 0;

    return getSemesters().map(semester => {

        const record = semesterRecords.find(item =>

            Number(item.semester) === semester

        );

        const subjects = academicSubjects.filter(subject =>

            Number(subject.semester) === semester

        );

        const gradedSubjects = subjects.filter(subject =>

            hasGrade(subject) &&

            Number(subject.credits) > 0

        );

        const quick = record?.mode === "quick";

        const credits = quick

            ? Number(record.credits)

            : gradedSubjects.reduce(

                (sum, subject) =>

                    sum + Number(subject.credits),

                0

            );

        const points = quick

            ? Number(record.gpa) * credits

            : gradedSubjects.reduce(

                (sum, subject) =>

                    sum +

                    Number(subject.credits) *

                    GRADE_POINTS[subject.grade],

                0

            );

        const gpa = credits > 0

            ? points / credits

            : null;

        cumulativePoints += points;
        cumulativeCredits += credits;

        return {

            record,

            semester,

            subjects,

            mode: quick ? "quick" : "detailed",

            session: record?.session || "",

            status: record?.status || (

                subjects.length > 0 &&

                subjects.every(hasGrade)

                    ? "completed"

                    : "ongoing"

            ),

            credits,

            gpa,

            officialCGPA: record?.officialCGPA ?? null,

            cgpa: cumulativeCredits > 0

                ? cumulativePoints / cumulativeCredits

                : null,

            cumulativeCredits,

            cumulativePoints

        };

    });

}


// ==========================================
// 10. UPDATE ACADEMIC STATISTICS
// ==========================================

function updateAcademicStatistics() {

    const history = getAcademicHistory();

    const latest = history[history.length - 1];

    const latestGraded = [...history].reverse().find(

        item => item.gpa !== null

    );

    const selected =

        academicElement("semesterFilter").value;

    const current = selected === "all"

        ? latestGraded

        : history.find(item =>

            item.semester === Number(selected)

        );

    academicElement("cgpaValue").textContent =

        formatAcademicGPA(latest?.cgpa);

    academicElement("gpaValue").textContent =

        formatAcademicGPA(current?.gpa);

    academicElement("creditValue").textContent =

        latest?.cumulativeCredits || 0;

    academicElement("subjectValue").textContent =

        academicSubjects.length;

    academicElement("gpaDescription").textContent =

        current

            ? `Semester ${current.semester}`

            : "No graded semester yet";

}


// ==========================================
// 11. SYNCHRONISE DASHBOARD AND PROFILE
// ==========================================

function syncAcademicCGPA() {

    if (!sameAcademicUser()) return false;

    const history = getAcademicHistory();

    const latest = history[history.length - 1];

    const latestGraded = [...history].reverse().find(

        item => item.gpa !== null

    );

    const activeUser = getUser();

    const updatedUser = {

        ...activeUser,

        cgpa: latest?.cgpa == null

            ? 0

            : Number(latest.cgpa.toFixed(2)),

        academicCGPA: latest?.cgpa ?? null,

        latestGPA: latestGraded?.gpa ?? null,

        completedCredits:

            latest?.cumulativeCredits || 0

    };

    if (!saveUser(updatedUser)) {

        return false;

    }

    academicUser = updatedUser;

    return true;

}


// ==========================================
// 12. INITIALISE GRADE OPTIONS
// ==========================================

function initialiseGradeOptions() {

    const select = academicElement("subjectGrade");

    select.replaceChildren(

        new Option("Not graded yet", "")

    );

    Object.entries(GRADE_POINTS).forEach(

        ([grade, point]) => {

            select.appendChild(

                new Option(

                    `${grade} — ${point.toFixed(2)}`,

                    grade

                )

            );

        }

    );

    select.addEventListener(

        "change",

        updateGradePreview

    );

}


function updateGradePreview() {

    const grade = academicElement("subjectGrade").value;

    academicElement("gradePointPreview").textContent =

        Object.hasOwn(GRADE_POINTS, grade)

            ? GRADE_POINTS[grade].toFixed(2)

            : "—";

}


// ==========================================
// 13. INITIALISE SUBJECT FORM
// ==========================================

function initialiseSubjectForm() {

    academicElement("addSubjectButton")

        .addEventListener("click", () => {

            openSubjectDialog();

        });

    academicElement("emptyAddButton")

        .addEventListener("click", () => {

            openSubjectDialog();

        });

    academicElement("closeSubjectDialog")

        .addEventListener("click", () => {

            academicElement("subjectDialog").close();

        });

    academicElement("subjectForm")

        .addEventListener("submit", handleSubjectSubmit);

}


// ==========================================
// 14. OPEN SUBJECT DIALOG
// ==========================================

function openSubjectDialog(subject = null, semester = null) {

    academicElement("subjectForm").reset();

    showMessage("subjectMessage", "");

    const semesters = getSemesters();

    const latestSemester = semesters.length

        ? semesters[semesters.length - 1]

        : 1;

    const selected =

        academicElement("semesterFilter").value;

    academicElement("subjectId").value =

        subject?.id || "";

    academicElement("dialogTitle").textContent =

        subject ? "Edit subject." : "Add a subject.";

    academicElement("subjectCode").value =

        subject?.code || "";

    academicElement("subjectName").value =

        subject?.name || "";

    academicElement("subjectSemester").value =

        subject?.semester ??

        semester ??

        (selected === "all"

            ? latestSemester

            : Number(selected));

    academicElement("subjectCredits").value =

        subject?.credits ?? 3;

    academicElement("subjectGrade").value =

        subject?.grade || "";

    updateGradePreview();

    academicElement("subjectDialog").showModal();

    academicElement("subjectCode").focus();

}


// ==========================================
// 15. SAVE SUBJECT
// ==========================================

function handleSubjectSubmit(event) {

    event.preventDefault();

    const id = academicElement("subjectId").value;

    const code = academicElement("subjectCode")

        .value.trim().toUpperCase();

    const name = academicElement("subjectName")

        .value.trim();

    const semester = Number(

        academicElement("subjectSemester").value

    );

    const credits = Number(

        academicElement("subjectCredits").value

    );

    const grade =

        academicElement("subjectGrade").value;


    // Validate subject details

    if (!code || !name) {

        showMessage(

            "subjectMessage",

            "Please enter the subject code and name.",

            "error"

        );

        return;

    }


    // Validate semester

    if (!Number.isInteger(semester) ||

        semester < 1 || semester > 20) {

        showMessage(

            "subjectMessage",

            "Semester must be between 1 and 20.",

            "error"

        );

        return;

    }


    // Validate credits

    if (!Number.isInteger(credits) ||

        credits < 1 || credits > 20) {

        showMessage(

            "subjectMessage",

            "Credit hours must be between 1 and 20.",

            "error"

        );

        return;

    }


    // Validate grade

    if (grade !== "" &&

        !Object.hasOwn(GRADE_POINTS, grade)) {

        showMessage(

            "subjectMessage",

            "Please select a valid grade.",

            "error"

        );

        return;

    }


    // Prevent duplicate subjects

    const duplicate = academicSubjects.some(subject =>

        subject.code.toUpperCase() === code &&

        Number(subject.semester) === semester &&

        subject.id !== id

    );

    if (duplicate) {

        showMessage(

            "subjectMessage",

            "This subject already exists in this semester.",

            "error"

        );

        return;

    }


    // Check existing subject

    const existing = academicSubjects.find(

        subject => subject.id === id

    );

    if (id && !existing) {

        showMessage(

            "subjectMessage",

            "Subject could not be found.",

            "error"

        );

        return;

    }


    // Create subject object

    const subject = {

        id: id || createAcademicId(),

        code,

        name,

        semester,

        credits,

        grade,

        createdAt: existing?.createdAt ||

            new Date().toISOString()

    };


    // Add or update

    const updated = id

        ? academicSubjects.map(item =>

            item.id === id ? subject : item

        )

        : [...academicSubjects, subject];

    if (!saveSubjects(updated)) return;

    const synced = syncAcademicCGPA();

    academicElement("subjectDialog").close();

    academicElement("subjectSearch").value = "";

    renderAcademics();

    const semesterRecord = semesterRecords.find(

        record => Number(record.semester) === semester

    );

    if (!synced) {

        showAcademicToast(

            "Subject saved, but dashboard sync failed."

        );

    } else if (semesterRecord?.mode === "quick") {

        showAcademicToast(

            "Subject saved. Quick-entry GPA remains unchanged."

        );

    } else {

        showAcademicToast(

            id

                ? "Subject updated successfully."

                : "Subject added successfully."

        );

    }

}


// ==========================================
// 16. DELETE SUBJECT
// ==========================================

function deleteSubject(id) {

    const subject = academicSubjects.find(

        item => item.id === id

    );

    if (!subject) return;

    const confirmed = confirm(

        `Delete ${subject.code} - ${subject.name}?`

    );

    if (!confirmed) return;

    const updated = academicSubjects.filter(

        item => item.id !== id

    );

    if (!saveSubjects(updated)) return;

    const synced = syncAcademicCGPA();

    renderAcademics();

    showAcademicToast(

        synced

            ? "Subject removed successfully."

            : "Subject removed, but dashboard sync failed."

    );

}


// ==========================================
// 17. INITIALISE SEMESTER HISTORY
// ==========================================

function initialiseSemesterHistory() {

    academicElement("addSemesterButton")

        .addEventListener("click", () => {

            openSemesterDialog();

        });

    academicElement("closeSemesterDialog")

        .addEventListener("click", () => {

            academicElement("semesterDialog").close();

        });

    academicElement("semesterEntryMode")

        .addEventListener("change", updateEntryMode);

    academicElement("semesterForm")

        .addEventListener("submit", saveSemesterRecord);

}


// ==========================================
// 18. QUICK / DETAILED ENTRY
// ==========================================

function updateEntryMode() {

    const quick =

        academicElement("semesterEntryMode").value ===

        "quick";

    academicElement("quickEntryFields")

        .classList.toggle("hidden", !quick);

    academicElement("detailedEntryNotice")

        .classList.toggle("hidden", quick);

    [

        "previousGPA",

        "previousCGPA",

        "semesterCredits"

    ].forEach(id => {

        academicElement(id).disabled = !quick;

    });

    academicElement("previousGPA").required = quick;

    academicElement("semesterCredits").required = quick;

}


// ==========================================
// 19. OPEN SEMESTER DIALOG
// ==========================================

function openSemesterDialog(record = null) {

    academicElement("semesterForm").reset();

    showMessage("semesterMessage", "");

    const semesters = getSemesters();

    const nextSemester = semesters.length

        ? Math.max(...semesters) + 1

        : 1;

    academicElement("semesterRecordId").value =

        record?.id || "";

    academicElement("semesterDialogTitle").textContent =

        record?.id

            ? "Edit semester."

            : "Add semester.";

    academicElement("semesterNumber").value =

        record?.semester ?? Math.min(nextSemester, 20);

    academicElement("academicSession").value =

        record?.session || "";

    academicElement("semesterStatus").value =

        record?.status || "completed";

    academicElement("semesterEntryMode").value =

        record?.mode || "quick";

    academicElement("previousGPA").value =

        record?.gpa ?? "";

    academicElement("previousCGPA").value =

        record?.officialCGPA ?? "";

    academicElement("semesterCredits").value =

        record?.mode === "quick"

            ? record.credits

            : "";

    updateEntryMode();

    academicElement("semesterDialog").showModal();

}


// ==========================================
// 20. SAVE SEMESTER RECORD
// ==========================================

function saveSemesterRecord(event) {

    event.preventDefault();

    const id =

        academicElement("semesterRecordId").value;

    const semester = Number(

        academicElement("semesterNumber").value

    );

    const session =

        academicElement("academicSession").value.trim();

    const status =

        academicElement("semesterStatus").value;

    const mode =

        academicElement("semesterEntryMode").value;

    const quick = mode === "quick";

    const gpaInput =

        academicElement("previousGPA").value;

    const cgpaInput =

        academicElement("previousCGPA").value;

    const gpa = quick

        ? Number(gpaInput)

        : null;

    const officialCGPA = quick && cgpaInput !== ""

        ? Number(cgpaInput)

        : null;

    const credits = quick

        ? Number(academicElement("semesterCredits").value)

        : 0;


    // Validate semester

    if (!Number.isInteger(semester) ||

        semester < 1 || semester > 20) {

        showMessage(

            "semesterMessage",

            "Enter a semester between 1 and 20.",

            "error"

        );

        return;

    }


    // Prevent duplicate records

    const duplicate = semesterRecords.some(record =>

        Number(record.semester) === semester &&

        record.id !== id

    );

    if (duplicate) {

        showMessage(

            "semesterMessage",

            "This semester already exists. Edit its record.",

            "error"

        );

        return;

    }


    // Prevent invalid editing

    const existing = semesterRecords.find(

        record => record.id === id

    );

    if (id && !existing) {

        showMessage(

            "semesterMessage",

            "Semester record could not be found.",

            "error"

        );

        return;

    }


    // Prevent moving attached subjects

    if (existing &&

        Number(existing.semester) !== semester &&

        academicSubjects.some(subject =>

            Number(subject.semester) ===

            Number(existing.semester)

        )) {

        showMessage(

            "semesterMessage",

            "This semester has subjects attached. Keep its original number.",

            "error"

        );

        return;

    }


    // Validate GPA and credits

    if (quick && (

        gpaInput === "" ||

        !Number.isFinite(gpa) ||

        gpa < 0 || gpa > 4 ||

        !Number.isInteger(credits) ||

        credits < 1 || credits > 40

    )) {

        showMessage(

            "semesterMessage",

            "Enter a valid GPA and graded credit hours.",

            "error"

        );

        return;

    }


    // Validate official CGPA

    if (officialCGPA !== null && (

        !Number.isFinite(officialCGPA) ||

        officialCGPA < 0 ||

        officialCGPA > 4

    )) {

        showMessage(

            "semesterMessage",

            "CGPA must be between 0.00 and 4.00.",

            "error"

        );

        return;

    }


    // Warn about changing calculation method

    if (existing?.mode === "quick" &&

        mode === "detailed") {

        const confirmed = confirm(

            "Switch to detailed entry? Your GPA will now " +

            "be calculated from individual subjects instead " +

            "of your manually entered GPA."

        );

        if (!confirmed) return;

    }


    // Create semester object

    const record = {

        id: id || createAcademicId(),

        semester,

        session,

        status,

        mode,

        gpa,

        officialCGPA,

        credits

    };


    // Save record

    const updated = id

        ? semesterRecords.map(item =>

            item.id === id ? record : item

        )

        : [...semesterRecords, record];

    if (!storeSemesterRecords(updated)) return;

    const synced = syncAcademicCGPA();

    academicElement("semesterDialog").close();

    renderAcademics();

    showAcademicToast(

        !synced

            ? "Semester saved, but dashboard sync failed."

            : id

                ? "Semester updated successfully."

                : "Semester added successfully."

    );

}


// ==========================================
// 21. DELETE SEMESTER RECORD
// ==========================================

function deleteSemesterRecord(id) {

    const record = semesterRecords.find(

        item => item.id === id

    );

    if (!record) return;

    const confirmed = confirm(

        `Delete Semester ${record.semester}'s summary? ` +

        "Individual subjects will remain saved."

    );

    if (!confirmed) return;

    const updated = semesterRecords.filter(

        item => item.id !== id

    );

    if (!storeSemesterRecords(updated)) return;

    const synced = syncAcademicCGPA();

    renderAcademics();

    showAcademicToast(

        synced

            ? "Semester summary removed."

            : "Semester removed, but dashboard sync failed."

    );

}


// ==========================================
// 22. RENDER SEMESTER HISTORY
// ==========================================

function renderSemesterHistory() {

    const container = academicElement("semesterHistory");

    container.replaceChildren();

    const history = getAcademicHistory().reverse();

    if (!history.length) {

        container.innerHTML = `

            <div class="academic-empty">

                <i data-lucide="graduation-cap"></i>

                <h3>Your academic story starts here.</h3>

                <p>
                    Add your previous or current semester
                    to start tracking your results.
                </p>

            </div>

        `;

        return;

    }

    history.forEach(item => {

        const details = document.createElement("details");

        details.className = "semester-record";

        const statusClass = item.status === "ongoing"

            ? "ongoing"

            : "";

        const subjectRows = item.subjects.map(subject => `

            <div class="semester-subject-row">

                <div class="semester-subject-name">

                    <strong>
                        ${escapeAcademicText(subject.code)}
                    </strong>

                    <small>
                        ${escapeAcademicText(subject.name)}
                    </small>

                </div>

                <span>
                    ${Number(subject.credits)} CR
                </span>

                <span class="semester-subject-grade">
                    ${escapeAcademicText(
                        subject.grade || "Pending"
                    )}
                </span>

            </div>

        `).join("");

        details.innerHTML = `

            <summary>

                <div class="semester-record-header">

                    <div class="semester-number">

                        ${String(item.semester).padStart(2, "0")}

                    </div>

                    <div class="semester-information">

                        <h3>Semester ${item.semester}</h3>

                        <p>

                            ${escapeAcademicText(
                                item.session || "Academic record"
                            )}

                            · ${item.credits} graded credits

                        </p>

                    </div>

                    <span class="semester-status ${statusClass}">

                        ${item.status === "ongoing"
                            ? "Ongoing"
                            : "Completed"}

                    </span>

                    <i data-lucide="chevron-down"
                       class="semester-chevron"></i>

                </div>

                <div class="semester-statistics">

                    <div>

                        <span>GPA</span>

                        <strong class="semester-gpa">

                            ${formatAcademicGPA(item.gpa)}

                        </strong>

                    </div>

                    <div>

                        <span>Calculated CGPA</span>

                        <strong>

                            ${formatAcademicGPA(item.cgpa)}

                        </strong>

                    </div>

                    <div>

                        <span>Graded credits</span>

                        <strong>${item.credits}</strong>

                    </div>

                </div>

            </summary>

            <div class="semester-details">

                <p>

                    ${item.mode === "quick"

                        ? "Quick entry: GPA is based on your manually recorded result."

                        : "Detailed entry: GPA is calculated from your subject grades."

                    }

                </p>

                ${item.officialCGPA !== null

                    ? `

                        <p>

                            Official recorded CGPA:

                            <strong>

                                ${formatAcademicGPA(
                                    item.officialCGPA
                                )}

                            </strong>

                        </p>

                    `

                    : ""

                }

                ${subjectRows ||

                    "<p>No individual subjects recorded.</p>"

                }

                <div class="semester-record-actions">

                    <button type="button" data-action="edit">

                        <i data-lucide="pencil"></i>

                        Edit semester

                    </button>

                    <button type="button" data-action="subject">

                        <i data-lucide="plus"></i>

                        Add subject

                    </button>

                    ${item.record ? `

                        <button type="button" data-action="delete">

                            <i data-lucide="trash-2"></i>

                            Delete record

                        </button>

                    ` : ""}

                </div>

            </div>

        `;


        // Edit semester

        details.querySelector('[data-action="edit"]')

            .addEventListener("click", () => {

                openSemesterDialog(

                    item.record || {

                        id: "",

                        semester: item.semester,

                        session: "",

                        status: item.status,

                        mode: "detailed",

                        gpa: null,

                        officialCGPA: null,

                        credits: 0

                    }

                );

            });


        // Add subject to this semester

        details.querySelector('[data-action="subject"]')

            .addEventListener("click", () => {

                openSubjectDialog(null, item.semester);

            });


        // Delete semester

        const deleteButton = details.querySelector(

            '[data-action="delete"]'

        );

        if (deleteButton) {

            deleteButton.addEventListener("click", () => {

                deleteSemesterRecord(item.record.id);

            });

        }

        container.appendChild(details);

    });

}


// ==========================================
// 23. SEMESTER FILTER
// ==========================================

function renderSemesterFilter() {

    const select = academicElement("semesterFilter");

    const previousValue = select.value;

    select.replaceChildren(

        new Option("All semesters", "all")

    );

    getSemesters().forEach(semester => {

        select.appendChild(

            new Option(

                `Semester ${semester}`,

                String(semester)

            )

        );

    });

    const available = Array.from(select.options).some(

        option => option.value === previousValue

    );

    select.value = available

        ? previousValue

        : "all";

}


// ==========================================
// 24. SEARCH AND FILTER
// ==========================================

function initialiseFilters() {

    academicElement("subjectSearch")

        .addEventListener("input", renderSubjectTable);

    academicElement("semesterFilter")

        .addEventListener("change", () => {

            renderSubjectTable();

            updateAcademicStatistics();

        });

}


function getFilteredSubjects() {

    const search =

        academicElement("subjectSearch")

            .value.trim().toLowerCase();

    const semester =

        academicElement("semesterFilter").value;

    return academicSubjects.filter(subject => {

        const matchesSearch =

            subject.code.toLowerCase().includes(search) ||

            subject.name.toLowerCase().includes(search);

        const matchesSemester =

            semester === "all" ||

            String(subject.semester) === semester;

        return matchesSearch && matchesSemester;

    }).sort((a, b) =>

        Number(b.semester) - Number(a.semester) ||

        a.code.localeCompare(b.code)

    );

}


// ==========================================
// 25. GRADE COLOURS
// ==========================================

function getGradeClass(grade) {

    if (!Object.hasOwn(GRADE_POINTS, grade)) {

        return "grade-pending";

    }

    const point = GRADE_POINTS[grade];

    if (point >= 3.67) return "grade-excellent";

    if (point >= 3.00) return "grade-good";

    if (point >= 2.00) return "grade-average";

    return "grade-low";

}


// ==========================================
// 26. RENDER SUBJECT TABLE
// ==========================================

function renderSubjectTable() {

    const body = academicElement("subjectTableBody");

    const empty = academicElement("subjectEmpty");

    const subjects = getFilteredSubjects();

    body.replaceChildren();

    academicElement("subjectCount").textContent =

        `${academicSubjects.length} subjects`;

    academicElement("tableSummary").textContent =

        `Showing ${subjects.length} of ` +

        `${academicSubjects.length} subjects`;

    empty.classList.toggle(

        "hidden",

        subjects.length > 0

    );


    // Empty state

    if (!subjects.length) {

        const noSubjects = academicSubjects.length === 0;

        academicElement("emptyTitle").textContent =

            noSubjects

                ? "A fresh semester."

                : "No matching subjects.";

        academicElement("emptyDescription").textContent =

            noSubjects

                ? "Add your first subject to start tracking your results."

                : "Try changing your search or semester filter.";

        academicElement("emptyAddButton")

            .classList.toggle("hidden", !noSubjects);

        refreshAcademicIcons();

        return;

    }


    // Render subjects

    subjects.forEach(subject => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>

                <div class="subject-information">

                    <div class="subject-book-icon">

                        <i data-lucide="book-open"></i>

                    </div>

                    <div>

                        <strong>

                            ${escapeAcademicText(subject.code)}

                        </strong>

                        <small>

                            ${escapeAcademicText(subject.name)}

                        </small>

                    </div>

                </div>

            </td>

            <td>

                Semester ${Number(subject.semester)}

            </td>

            <td>

                ${Number(subject.credits)}

            </td>

            <td>

                <span class="grade-label ${getGradeClass(
                    subject.grade
                )}">

                    ${escapeAcademicText(
                        subject.grade || "Pending"
                    )}

                </span>

            </td>

            <td>

                ${hasGrade(subject)

                    ? GRADE_POINTS[subject.grade].toFixed(2)

                    : "—"

                }

            </td>

            <td>

                <div class="subject-actions">

                    <button type="button"

                            class="subject-action-button"

                            data-action="edit"

                            aria-label="Edit subject">

                        <i data-lucide="pencil"></i>

                    </button>

                    <button type="button"

                            class="subject-action-button delete"

                            data-action="delete"

                            aria-label="Delete subject">

                        <i data-lucide="trash-2"></i>

                    </button>

                </div>

            </td>

        `;

        row.querySelector('[data-action="edit"]')

            .addEventListener("click", () => {

                openSubjectDialog(subject);

            });

        row.querySelector('[data-action="delete"]')

            .addEventListener("click", () => {

                deleteSubject(subject.id);

            });

        body.appendChild(row);

    });

    refreshAcademicIcons();

}


// ==========================================
// 27. GPA AND CGPA PERFORMANCE CHART
// ==========================================

function renderAcademicChart() {

    const canvas = academicElement("academicChart");

    const empty = academicElement("chartEmpty");

    const history = getAcademicHistory();

    if (academicChart) {

        academicChart.destroy();

        academicChart = null;

    }


    // Empty chart

    if (!window.Chart ||

        !history.some(item => item.gpa !== null)) {

        canvas.classList.add("hidden");

        empty.classList.remove("hidden");

        empty.querySelector("h3").textContent =

            window.Chart

                ? "Your journey starts here."

                : "Chart unavailable.";

        empty.querySelector("p").textContent =

            window.Chart

                ? "Add semester results to see your progress."

                : "Check your internet connection.";

        return;

    }

    canvas.classList.remove("hidden");

    empty.classList.add("hidden");

    const accent = getComputedStyle(

        document.documentElement

    ).getPropertyValue("--primary").trim() || "#D40000";


    // Create chart

    academicChart = new Chart(canvas, {

        type: "line",

        data: {

            labels: history.map(item =>

                `Sem ${item.semester}`

            ),

            datasets: [

                {

                    label: "Semester GPA",

                    data: history.map(item => item.gpa),

                    borderColor: accent,

                    backgroundColor: accent,

                    borderWidth: 3,

                    pointRadius: 5,

                    pointHoverRadius: 7,

                    tension: 0.3,

                    spanGaps: false

                },

                {

                    label: "Cumulative CGPA",

                    data: history.map(item => item.cgpa),

                    borderColor: "#171717",

                    backgroundColor: "#171717",

                    borderDash: [6, 4],

                    borderWidth: 2,

                    pointRadius: 4,

                    tension: 0.3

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

                            family: "Inter",

                            size: 11

                        }

                    }

                },

                tooltip: {

                    callbacks: {

                        label: context =>

                            `${context.dataset.label}: ` +

                            formatAcademicGPA(context.parsed.y)

                    }

                }

            },

            scales: {

                y: {

                    min: 0,

                    max: 4,

                    ticks: {

                        stepSize: 1,

                        color: "#777777"

                    },

                    grid: {

                        color: "#EEEEEE"

                    },

                    border: {

                        display: false

                    }

                },

                x: {

                    ticks: {

                        color: "#777777"

                    },

                    grid: {

                        display: false

                    },

                    border: {

                        display: false

                    }

                }

            }

        }

    });

}


// ==========================================
// 28. GRADE DISTRIBUTION CHART
// ==========================================

function renderGradeChart() {

    const canvas = academicElement("gradeChart");

    const empty = academicElement("gradeEmpty");

    const legend = academicElement("gradeLegend");

    legend.replaceChildren();

    const accent = getComputedStyle(

        document.documentElement

    ).getPropertyValue("--primary").trim() || "#D40000";

    const groups = [

        {

            label: "A range",

            count: 0,

            color: accent

        },

        {

            label: "B range",

            count: 0,

            color: "#171717"

        },

        {

            label: "C range",

            count: 0,

            color: "#929292"

        },

        {

            label: "D and below",

            count: 0,

            color: "#D9D9D9"

        }

    ];

    academicSubjects.filter(hasGrade).forEach(subject => {

        if (subject.grade.startsWith("A")) {

            groups[0].count++;

        } else if (subject.grade.startsWith("B")) {

            groups[1].count++;

        } else if (subject.grade.startsWith("C")) {

            groups[2].count++;

        } else {

            groups[3].count++;

        }

    });

    const data = groups.filter(group => group.count > 0);

    if (gradeChart) {

        gradeChart.destroy();

        gradeChart = null;

    }


    // Empty state

    if (!window.Chart || !data.length) {

        canvas.classList.add("hidden");

        empty.classList.remove("hidden");

        empty.querySelector("h3").textContent =

            window.Chart

                ? "No subject grades yet."

                : "Chart unavailable.";

        empty.querySelector("p").textContent =

            window.Chart

                ? "Add individual subject grades to see your breakdown."

                : "Check your internet connection.";

        return;

    }

    canvas.classList.remove("hidden");

    empty.classList.add("hidden");


    // Create doughnut chart

    gradeChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: data.map(group => group.label),

            datasets: [

                {

                    data: data.map(group => group.count),

                    backgroundColor: data.map(

                        group => group.color

                    ),

                    borderColor: "#FFFFFF",

                    borderWidth: 4,

                    hoverOffset: 5

                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "72%",

            plugins: {

                legend: {

                    display: false

                }

            }

        }

    });


    // Custom legend

    data.forEach(group => {

        const item = document.createElement("div");

        item.className = "grade-legend-item";

        const dot = document.createElement("span");

        dot.className = "legend-dot";

        dot.style.backgroundColor = group.color;

        const label = document.createElement("span");

        label.textContent =

            `${group.label} (${group.count})`;

        item.append(dot, label);

        legend.appendChild(item);

    });

}


// ==========================================
// 29. INITIALISE ACADEMIC GOALS
// ==========================================

function initialiseAcademicGoals() {

    academicElement("targetCGPA").value = targetCGPA;

    academicElement("saveTargetButton")

        .addEventListener("click", saveAcademicTarget);

    academicElement("predictedGPA")

        .addEventListener("input", updateAcademicGoals);

    academicElement("predictedCredits")

        .addEventListener("input", updateAcademicGoals);

}


// ==========================================
// 30. SAVE TARGET CGPA
// ==========================================

function saveAcademicTarget() {

    if (!sameAcademicUser()) {

        logout();

        return;

    }

    const value = Number(

        academicElement("targetCGPA").value

    );

    if (!Number.isFinite(value) ||

        value <= 0 || value > 4) {

        showAcademicToast(

            "Enter a target between 0.01 and 4.00."

        );

        return;

    }

    try {

        localStorage.setItem(

            academicStorageKey(TARGET_STORAGE_KEY),

            String(value)

        );

        targetCGPA = value;

        updateAcademicGoals();

        showAcademicToast("Academic target saved.");

    } catch (error) {

        console.error(error);

        showAcademicToast("Unable to save target.");

    }

}


// ==========================================
// 31. TARGET CGPA AND GPA PREDICTOR
// ==========================================

function updateAcademicGoals() {

    const history = getAcademicHistory();

    const latest = history[history.length - 1];

    const cgpa = latest?.cgpa ?? null;


    // Target CGPA

    academicElement("targetCGPADisplay").textContent =

        targetCGPA.toFixed(2);

    const progress = cgpa === null

        ? 0

        : Math.min(100, cgpa / targetCGPA * 100);

    academicElement("targetProgress").style.width =

        `${progress}%`;

    academicElement("targetDescription").textContent =

        cgpa === null

            ? "Add academic results to track your target."

            : cgpa >= targetCGPA

                ? "You have reached your target CGPA."

                : `${(targetCGPA - cgpa).toFixed(2)} ` +

                  "points below your target.";


    // GPA predictor

    const gpaInput =

        academicElement("predictedGPA").value;

    const creditInput =

        academicElement("predictedCredits").value;

    const expectedGPA = Number(gpaInput);

    const expectedCredits = Number(creditInput);


    // Validate prediction

    if (gpaInput === "" ||

        creditInput === "" ||

        !Number.isFinite(expectedGPA) ||

        expectedGPA < 0 ||

        expectedGPA > 4 ||

        !Number.isInteger(expectedCredits) ||

        expectedCredits < 1 ||

        expectedCredits > 40) {

        academicElement("predictedCGPA").textContent = "—";

        return;

    }

    const previousPoints =

        latest?.cumulativePoints || 0;

    const previousCredits =

        latest?.cumulativeCredits || 0;

    const predictedCGPA = (

        previousPoints +

        expectedGPA * expectedCredits

    ) / (

        previousCredits +

        expectedCredits

    );

    academicElement("predictedCGPA").textContent =

        predictedCGPA.toFixed(2);

}


// ==========================================
// 32. RENDER ENTIRE ACADEMICS PAGE
// ==========================================

function renderAcademics() {

    renderSemesterFilter();

    updateAcademicStatistics();

    renderSemesterHistory();

    renderSubjectTable();

    renderAcademicChart();

    renderGradeChart();

    updateAcademicGoals();

    refreshAcademicIcons();

}


// ==========================================
// 33. MOBILE SIDEBAR NAVIGATION
// ==========================================

function initialiseAcademicNavigation() {

    const sidebar = academicElement("sidebar");

    const overlay = academicElement("sidebarOverlay");

    const menuButton = academicElement("menuButton");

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


    // Logout

    academicElement("logoutButton")

        .addEventListener("click", logout);


    // Future pages

    document.querySelectorAll("[data-future]")

        .forEach(link => {

            link.addEventListener("click", event => {

                event.preventDefault();

                showAcademicToast(

                    "This page is coming soon."

                );

                setSidebar(false);

            });

        });

}


// ==========================================
// 34. TOAST NOTIFICATIONS
// ==========================================

function showAcademicToast(message) {

    const toast = academicElement("academicToast");

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(academicToastTimeout);

    academicToastTimeout = setTimeout(() => {

        toast.classList.remove("visible");

    }, 3000);

}


// ==========================================
// 35. REFRESH RETURNING PAGE
// ==========================================

window.addEventListener("pageshow", event => {

    if (!event.persisted || !academicUser) return;

    if (!requireLogin()) return;

    if (!sameAcademicUser()) {

        window.location.reload();

        return;

    }

    academicUser = getUser();

    loadAcademicData();

    academicElement("targetCGPA").value = targetCGPA;

    initialiseAcademicProfile();

    renderAcademics();

});


// ==========================================
// END OF STUDYSPACE ACADEMICS JAVASCRIPT
// ==========================================