// Render backend URL
const BASE_URL = "https://finance-tracker-backend-ng8p.onrender.com";

// getting the login form element from the page
const loginForm = document.getElementById("loginForm");

// getting the message area where we show login success or errors
const message = document.getElementById("message");


// when the user submits the login form
loginForm.addEventListener("submit", async (e) => {
  // stopping the page from refreshing automatically
  e.preventDefault();

  // taking the email and password typed by the user
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    // sending user login data to backend API
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password })
});

    // converting server response into a usable object
    const data = await res.json();

    // if login is successful
    if (res.ok) {
      // storing the token inside localStorage so user stays logged in
      localStorage.setItem("token", data.token);

      // redirecting to dashboard after successful login
      window.location.href = "dashboard.html";

    } else {
      // showing error message if email/password is wrong
      message.textContent = data.message || data.error;
      message.style.color = "red";
    }

  } catch (err) {
    // if backend is not running or any network issue happens
    message.textContent = "Server error!";
    message.style.color = "red";
  }
});
