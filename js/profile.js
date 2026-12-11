// ==========================================
// STUDYSPACE - PROFILE JAVASCRIPT
// ==========================================

let profileUser = null;
let profileToastTimeout = null;

const DEFAULT_COVER =
    "image/default-cover.jpg";

const PROFILE_THEMES = {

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


// ==========================================
// 01. INITIALISE PROFILE
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    if (!requireLogin()) return;

    profileUser = getUser();

    if (!profileUser) {

        logout();
        return;

    }

    renderProfile();

    initialiseNavigation();
    initialiseEditProfile();
    initialiseImageUploads();
    initialiseThemes();
    initialisePhotoReset();

    refreshProfileIcons();

    console.log("StudySpace profile ready.");

});


function refreshProfileIcons() {

    if (window.lucide) {

        lucide.createIcons();

    }

}


// ==========================================
// 02. RENDER PROFILE INFORMATION
// ==========================================

function renderProfile() {

    const name = profileUser.name || "Student";

    const username = profileUser.username ||
        name.toLowerCase().replace(/\s+/g, "");


    // Full name

    document.getElementById("displayName").textContent =
        name;


    // Username

    document.getElementById("displayUsername").textContent =
        "@" + username.replace(/^@/, "");


    // Bio

    document.getElementById("displayBio").textContent =
        profileUser.bio ||
        "Your story starts here. Tell us a little about yourself.";


    // Course

    document.getElementById("displayCourse").textContent =
        profileUser.course || "Add your course";


    // University

    document.getElementById("displayUniversity").textContent =
        profileUser.university || "Add your university";


    // Sidebar name

    document.getElementById("sidebarName").textContent =
        name;


    // CGPA

    const cgpa = Object.hasOwn(profileUser, "academicCGPA")
    ? profileUser.academicCGPA
    : Number(profileUser.cgpa) || null;

document.getElementById("displayCGPA").textContent =

    cgpa === null

        ? "—"

        : Number(cgpa).toFixed(2);


    // Daily study goal

    document.getElementById("displayGoal").textContent =
        profileUser.studyGoal || 120;


    // Member since

    const createdDate = new Date(
        profileUser.createdAt
    );

    document.getElementById("memberSince").textContent =
        Number.isNaN(createdDate.getTime())

            ? "—"

            : createdDate.toLocaleDateString("en-GB", {

                month: "short",
                year: "numeric"

            });


    // Profile pictures

    renderStudentAvatar(
        "profileAvatar",
        profileUser
    );

    renderStudentAvatar(
        "sidebarAvatar",
        profileUser
    );


    // Cover photo

    renderCover();


    // Favourite music

    renderMusic();


    // Accent colour

    applyProfileTheme(
        profileUser.accentColor || "#D40000"
    );

}


// ==========================================
// 03. COVER PHOTO
// ==========================================

function renderCover() {

    const image = document.getElementById(
        "coverImage"
    );

    image.onerror = function () {

        image.onerror = null;

        image.src = DEFAULT_COVER;

        image.onerror = function () {

            image.style.visibility = "hidden";

        };

    };

    image.style.visibility = "visible";

    image.src = isStudentImage(profileUser.coverPicture)

        ? profileUser.coverPicture

        : DEFAULT_COVER;

}


// ==========================================
// 04. MUSIC AND PLAYLIST
// ==========================================

function renderMusic() {

    const title = document.getElementById(
        "musicTitle"
    );

    const description = document.getElementById(
        "musicDescription"
    );

    const link = document.getElementById(
        "playlistLink"
    );

    title.textContent =
        profileUser.favouriteMusic ||
        "Your favourite playlist";

    const url = getSafePlaylistURL(
        profileUser.playlistUrl
    );

    if (url) {

        link.href = url;

        link.classList.remove("hidden");

        description.textContent =
            "Your personal study soundtrack.";

    } else {

        link.removeAttribute("href");

        link.classList.add("hidden");

        description.textContent =
            "Add a playlist URL in Edit profile.";

    }

}


function getSafePlaylistURL(value) {

    if (!value) return "";

    try {

        const url = new URL(value);

        if (url.protocol !== "https:") {

            return "";

        }

        return url.href;

    } catch {

        return "";

    }

}


// ==========================================
// 05. EDIT PROFILE
// ==========================================

function initialiseEditProfile() {

    const dialog = document.getElementById(
        "editProfileDialog"
    );

    const form = document.getElementById(
        "editProfileForm"
    );


    // Open edit dialog

    document.getElementById("editProfileButton")
        .addEventListener("click", function () {

            document.getElementById("editName").value =
                profileUser.name || "";

            document.getElementById("editUsername").value =
                profileUser.username || "";

            document.getElementById("editEmail").value =
                profileUser.email || "";

            document.getElementById("editBio").value =
                profileUser.bio || "";

            document.getElementById("editUniversity").value =
                profileUser.university || "";

            document.getElementById("editCourse").value =
                profileUser.course || "";

            document.getElementById("editCGPA").readOnly =
                Object.hasOwn(profileUser, "academicCGPA");

            document.getElementById("editGoal").value =
                profileUser.studyGoal || 120;

            document.getElementById("editMusic").value =
                profileUser.favouriteMusic || "";

            document.getElementById("editPlaylist").value =
                profileUser.playlistUrl || "";

            showMessage("editMessage", "");

            dialog.showModal();

        });


    // Close edit dialog

    document.getElementById("closeEdit")
        .addEventListener("click", function () {

            dialog.close();

        });


    // Save profile changes

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const name = document.getElementById("editName")
            .value.trim();

        const username = document
            .getElementById("editUsername")
            .value.trim().replace(/^@/, "");

        const cgpa = Number(

            document.getElementById("editCGPA").value

        );

        const goal = Number(

            document.getElementById("editGoal").value

        );

        const playlistUrl = document
            .getElementById("editPlaylist")
            .value.trim();


        // Validate name

        if (name.length < 2) {

            showMessage(
                "editMessage",
                "Please enter a valid name.",
                "error"
            );

            return;

        }


        // Validate username

        if (
            username &&
            !/^[a-zA-Z0-9_.]+$/.test(username)
        ) {

            showMessage(
                "editMessage",
                "Use letters, numbers, underscores or periods in your username.",
                "error"
            );

            return;

        }


        // Validate CGPA

        if (
            !Number.isFinite(cgpa) ||
            cgpa < 0 ||
            cgpa > 4
        ) {

            showMessage(
                "editMessage",
                "CGPA must be between 0 and 4.00.",
                "error"
            );

            return;

        }


        // Validate daily goal

        if (
            !Number.isInteger(goal) ||
            goal < 25 ||
            goal > 720
        ) {

            showMessage(
                "editMessage",
                "Study goal must be between 25 and 720 minutes.",
                "error"
            );

            return;

        }


        // Validate playlist URL

        if (
            playlistUrl &&
            !getSafePlaylistURL(playlistUrl)
        ) {

            showMessage(
                "editMessage",
                "Please enter a valid HTTPS playlist URL.",
                "error"
            );

            return;

        }


        // Prepare changes

        const changes = {

            name: name,

            username: username,

            bio: document.getElementById("editBio")
                .value.trim(),

            university: document
                .getElementById("editUniversity")
                .value.trim(),

            course: document
                .getElementById("editCourse")
                .value.trim(),

            cgpa: cgpa,

            studyGoal: goal,

            favouriteMusic: document
                .getElementById("editMusic")
                .value.trim(),

            playlistUrl: playlistUrl

        };


        // Save profile

        if (!updateProfile(changes)) {

            showMessage(
                "editMessage",
                "Unable to save profile changes.",
                "error"
            );

            return;

        }

        dialog.close();

        showProfileToast(
            "Your profile has been updated."
        );

    });

}


// ==========================================
// 06. SAVE PERSONAL PROFILE
// ==========================================

function updateProfile(changes) {

    const activeUser = getUser();

    if (
        !activeUser ||
        activeUser.id !== profileUser.id
    ) {

        logout();

        return false;

    }

    const updatedUser = {

        ...activeUser,
        ...changes

    };

    if (!saveUser(updatedUser)) {

        return false;

    }

    profileUser = updatedUser;

    renderProfile();

    return true;

}


// ==========================================
// 07. IMAGE UPLOADS
// ==========================================

function initialiseImageUploads() {

    const avatarInput = document.getElementById(
        "avatarInput"
    );

    const coverInput = document.getElementById(
        "coverInput"
    );


    // Profile picture

    avatarInput.addEventListener(
        "change",
        async function () {

            await handleImageUpload(
                this,
                "profilePicture",
                400
            );

        }
    );


    // Cover photo

    coverInput.addEventListener(
        "change",
        async function () {

            await handleImageUpload(
                this,
                "coverPicture",
                1400
            );

        }
    );

}


async function handleImageUpload(input, field, maxSize) {

    const file = input.files[0];

    if (!file) return;

    input.disabled = true;

    try {

        // Validate file type

        const allowedTypes = [

            "image/jpeg",
            "image/png",
            "image/webp"

        ];

        if (!allowedTypes.includes(file.type)) {

            throw new Error(
                "Please choose a JPG, PNG or WebP image."
            );

        }


        // Validate file size

        if (file.size > 10 * 1024 * 1024) {

            throw new Error(
                "Please choose an image smaller than 10 MB."
            );

        }


        // Compress image

        const compressedImage = await compressImage(
            file,
            maxSize
        );


        // Save image

        if (!updateProfile({

            [field]: compressedImage

        })) {

            throw new Error(
                "Unable to save photo. Browser storage may be full."
            );

        }


        // Success message

        showProfileToast(

            field === "profilePicture"

                ? "Profile picture updated."

                : "Cover photo updated."

        );

    } catch (error) {

        console.error(error);

        showProfileToast(
            error.message || "Unable to upload photo."
        );

    } finally {

        input.value = "";
        input.disabled = false;

    }

}


// ==========================================
// 08. IMAGE COMPRESSION
// ==========================================

function compressImage(file, maxSize) {

    return new Promise(function (resolve, reject) {

        const image = new Image();

        const objectURL = URL.createObjectURL(file);

        image.onload = function () {

            try {

                const scale = Math.min(

                    1,

                    maxSize / Math.max(
                        image.width,
                        image.height
                    )

                );

                const canvas = document.createElement(
                    "canvas"
                );

                canvas.width = Math.max(

                    1,

                    Math.round(image.width * scale)

                );

                canvas.height = Math.max(

                    1,

                    Math.round(image.height * scale)

                );

                const context = canvas.getContext("2d");

                if (!context) {

                    throw new Error(
                        "Image processing is unavailable."
                    );

                }

                context.fillStyle = "#FFFFFF";

                context.fillRect(

                    0,
                    0,
                    canvas.width,
                    canvas.height

                );

                context.drawImage(

                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height

                );

                resolve(

                    canvas.toDataURL(
                        "image/jpeg",
                        0.75
                    )

                );

            } catch (error) {

                reject(error);

            } finally {

                URL.revokeObjectURL(objectURL);

            }

        };

        image.onerror = function () {

            URL.revokeObjectURL(objectURL);

            reject(
                new Error("Unable to read this image.")
            );

        };

        image.src = objectURL;

    });

}


// ==========================================
// 09. RESET PROFILE PHOTOS
// ==========================================

function initialisePhotoReset() {

    document.getElementById("resetAvatarButton")
        .addEventListener("click", function () {

            const confirmed = confirm(

                "Reset your profile picture to the default photo?"

            );

            if (!confirmed) return;

            if (updateProfile({

                profilePicture: ""

            })) {

                showMessage(
                    "editMessage",
                    "Profile picture reset successfully.",
                    "success"
                );

            } else {

                showMessage(
                    "editMessage",
                    "Unable to reset profile picture.",
                    "error"
                );

            }

        });


    document.getElementById("resetCoverButton")
        .addEventListener("click", function () {

            const confirmed = confirm(

                "Reset your cover to the default photo?"

            );

            if (!confirmed) return;

            if (updateProfile({

                coverPicture: ""

            })) {

                showMessage(
                    "editMessage",
                    "Cover photo reset successfully.",
                    "success"
                );

            } else {

                showMessage(
                    "editMessage",
                    "Unable to reset cover photo.",
                    "error"
                );

            }

        });

}


// ==========================================
// 10. PERSONAL ACCENT COLOURS
// ==========================================

function initialiseThemes() {

    document.querySelectorAll(".theme-swatch")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                const color = button.dataset.color;

                if (!Object.hasOwn(PROFILE_THEMES, color)) {

                    return;

                }

                if (updateProfile({

                    accentColor: color

                })) {

                    showProfileToast(
                        "Workspace colour updated."
                    );

                } else {

                    showProfileToast(
                        "Unable to save colour preference."
                    );

                }

            });

        });

}


function applyProfileTheme(color) {

    if (!Object.hasOwn(PROFILE_THEMES, color)) {

        color = "#D40000";

    }

    const theme = PROFILE_THEMES[color];

    document.documentElement.style.setProperty(

        "--primary",
        color

    );

    document.documentElement.style.setProperty(

        "--primary-hover",
        theme.hover

    );

    document.getElementById("themeName").textContent =
        theme.name;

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


// ==========================================
// 11. NAVIGATION
// ==========================================

function initialiseNavigation() {

    const sidebar = document.getElementById(
        "sidebar"
    );

    const overlay = document.getElementById(
        "sidebarOverlay"
    );

    const menuButton = document.getElementById(
        "menuButton"
    );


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


    // Open mobile sidebar

    menuButton.addEventListener("click", function () {

        setSidebar(
            !sidebar.classList.contains("open")
        );

    });


    // Close mobile sidebar

    overlay.addEventListener("click", function () {

        setSidebar(false);

    });


    // Escape key

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            setSidebar(false);

        }

    });


    // Desktop resize

    window.addEventListener("resize", function () {

        if (window.innerWidth > 768) {

            setSidebar(false);

        }

    });


    // Future pages

    document.querySelectorAll("[data-future]")
        .forEach(function (link) {

            link.addEventListener("click", function (event) {

                event.preventDefault();

                showProfileToast(
                    "This page is coming soon."
                );

                setSidebar(false);

            });

        });


    // Sign out

    document.getElementById("logoutButton")
        .addEventListener("click", logout);

}


// ==========================================
// 12. TOAST NOTIFICATION
// ==========================================

function showProfileToast(message) {

    const toast = document.getElementById(
        "profileToast"
    );

    toast.textContent = message;

    toast.classList.add("visible");

    clearTimeout(profileToastTimeout);

    profileToastTimeout = setTimeout(function () {

        toast.classList.remove("visible");

    }, 3000);
  
}

// END OF PROFILE JAVASCRIPT