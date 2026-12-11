// ==========================================
// STUDYSPACE - AUTHENTICATION
// ==========================================


// 01. INITIALISE AUTHENTICATION

document.addEventListener("DOMContentLoaded", function () {

    initialiseAuth();

});


function initialiseAuth() {

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    if (!loginForm || !registerForm) return;

    document.getElementById("showRegister")
        .addEventListener("click", showRegisterForm);

    document.getElementById("showLogin")
        .addEventListener("click", showLoginForm);

    initialisePasswordToggle();
    initialiseRegistration();
    initialiseLogin();
    initialiseDemoLogin();

    console.log("StudySpace authentication ready.");

}


// 02. SHOW REGISTRATION FORM

function showRegisterForm() {

    document.getElementById("loginForm")
        .classList.add("hidden");

    document.getElementById("registerForm")
        .classList.remove("hidden");

    showMessage("loginMessage", "");
    showMessage("registerMessage", "");

}


// 03. SHOW LOGIN FORM

function showLoginForm() {

    document.getElementById("registerForm")
        .classList.add("hidden");

    document.getElementById("loginForm")
        .classList.remove("hidden");

    showMessage("loginMessage", "");
    showMessage("registerMessage", "");

}


// 04. PASSWORD VISIBILITY

function initialisePasswordToggle() {

    document.querySelectorAll(".password-toggle")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                const input = document.getElementById(
                    button.dataset.target
                );

                if (!input) return;

                if (input.type === "password") {

                    input.type = "text";
                    button.textContent = "Hide";

                } else {

                    input.type = "password";
                    button.textContent = "Show";

                }

            });

        });

}


// 05. REGISTER NEW ACCOUNT

function initialiseRegistration() {

    const form = document.getElementById(
        "registerFormElement"
    );

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = document.getElementById(
            "registerName"
        ).value.trim();

        const email = document.getElementById(
            "registerEmail"
        ).value.trim().toLowerCase();

        const password = document.getElementById(
            "registerPassword"
        ).value;

        const confirmPassword = document.getElementById(
            "confirmPassword"
        ).value;


        // Validate name

        if (name.length < 2) {

            showMessage(
                "registerMessage",
                "Please enter your full name.",
                "error"
            );

            return;

        }


        // Validate password length

        if (password.length < 6) {

            showMessage(
                "registerMessage",
                "Password must contain at least 6 characters.",
                "error"
            );

            return;

        }


        // Validate matching passwords

        if (password !== confirmPassword) {

            showMessage(
                "registerMessage",
                "Passwords do not match.",
                "error"
            );

            return;

        }


        // Check duplicate email only

        if (findUser(email)) {

            showMessage(
                "registerMessage",
                "This email is already registered. Please sign in.",
                "error"
            );

            return;

        }


        const submitButton = form.querySelector(
            "button[type='submit']"
        );

        submitButton.disabled = true;

        showMessage(
            "registerMessage",
            "Creating your account..."
        );


        try {

            // Create password hash

            const salt = crypto.randomUUID();

            const passwordHash = await hashPassword(
                password,
                salt
            );


            // Create new profile

            let newUser = createStudentProfile(
                name,
                email
            );


            // Recover old profile if email matches

            const legacyUser = JSON.parse(
                localStorage.getItem(
                    STORAGE_KEYS.legacyUser
                ) || "null"
            );

            if (
                legacyUser &&
                legacyUser.email.toLowerCase() === email
            ) {

                newUser = {
                    ...newUser,
                    ...legacyUser,
                    id: newUser.id,
                    name: name,
                    email: email
                };

            }


            // Save password hash

            newUser.passwordSalt = salt;
            newUser.passwordHash = passwordHash;


            // Retrieve all registered accounts

            const users = getUsers();


            // Check again before saving

            if (users.some(user => user.email === email)) {

                showMessage(
                    "registerMessage",
                    "This email is already registered.",
                    "error"
                );

                return;

            }


            // Add new account

            users.push(newUser);

            if (!saveUsers(users)) {

                throw new Error("Unable to save account.");

            }


            // Clear registration form

            form.reset();


            // Return to login

            showLoginForm();


            // Automatically fill registered email

            document.getElementById("loginEmail").value =
                email;

            document.getElementById("loginPassword").value =
                "";


            // Registration success

            showMessage(
                "loginMessage",
                "Account created successfully! Please sign in.",
                "success"
            );

            document.getElementById(
                "loginPassword"
            ).focus();

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                "registerMessage",
                "Unable to create account. Please use Live Server and try again.",
                "error"
            );

        } finally {

            submitButton.disabled = false;

        }

    });

}


// 06. LOGIN REGISTERED ACCOUNT

function initialiseLogin() {

    const form = document.getElementById(
        "loginFormElement"
    );

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById(
            "loginEmail"
        ).value.trim().toLowerCase();

        const password = document.getElementById(
            "loginPassword"
        ).value;


        // Find registered account

        const user = findUser(email);

        if (!user) {

            showMessage(
                "loginMessage",
                "Account not found. Please create an account first.",
                "error"
            );

            return;

        }


        const submitButton = form.querySelector(
            "button[type='submit']"
        );

        submitButton.disabled = true;


        try {

            // Verify registered password

            const enteredHash = await hashPassword(
                password,
                user.passwordSalt
            );

            if (enteredHash !== user.passwordHash) {

                showMessage(
                    "loginMessage",
                    "Incorrect password. Please try again.",
                    "error"
                );

                return;

            }


            // Create personal login session

            if (!createSession(user.id)) {

                throw new Error("Unable to create session.");

            }


            // Successful login

            showMessage(
                "loginMessage",
                "Welcome back, " + user.name + "!",
                "success"
            );


            // Redirect to dashboard

            openDashboard();

        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                "loginMessage",
                "Unable to sign in. Please try again.",
                "error"
            );

        } finally {

            submitButton.disabled = false;

        }

    });

}


// 07. DEMO ACCOUNT

function initialiseDemoLogin() {

    const button = document.getElementById(
        "demoLoginButton"
    );

    if (!button) return;

    button.addEventListener("click", function () {

        try {

            let demoUser = JSON.parse(
                localStorage.getItem(
                    STORAGE_KEYS.demoUser
                ) || "null"
            );


            // Create demo profile

            if (!demoUser) {

                demoUser = createStudentProfile(
                    "Demo Student",
                    "demo@studyspace.com"
                );

                demoUser.username = "demostudent";
                demoUser.cgpa = 3.75;

            }

            demoUser.id = "demo";


            // Save demo profile

            localStorage.setItem(
                STORAGE_KEYS.demoUser,
                JSON.stringify(demoUser)
            );


            // Create demo session

            if (!createSession("demo")) {

                throw new Error("Unable to create demo session.");

            }


            showMessage(
                "loginMessage",
                "Opening demo workspace...",
                "success"
            );

            openDashboard();

        } catch (error) {

            console.error("Demo login error:", error);

            showMessage(
                "loginMessage",
                "Unable to open demo account.",
                "error"
            );

        }

    });

}


// 08. OPEN DASHBOARD

function openDashboard() {

    if (!isLoggedIn()) {

        showMessage(
            "loginMessage",
            "Unable to verify login session.",
            "error"
        );

        return;

    }

    window.location.href = "./dashboard.html";

}