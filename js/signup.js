// Render backend URL
const BASE_URL = "https://finance-tracker-backend-ng8p.onrender.com";

// getting the signup form element from the HTML page
const signupForm = document.getElementById("signupForm");

// getting the message box where we show success or error messages
const message = document.getElementById("message");


// when the user clicks "Submit" on the signup form
signupForm.addEventListener("submit", async (e) => {
  // stop the page from refreshing automatically
  e.preventDefault();

  // reading the values entered by the user
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    // sending data to backend API (Node.js) for signup
    const res = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });

    // converting server response into a readable object
    const data = await res.json();

    // if signup is successful (status: 200 or 201)
    if (res.ok) {
      message.textContent = "Signup successful! Redirecting to login...";
      message.style.color = "green";

      // wait 1.5 seconds then go to login page
      setTimeout(() => { 
        window.location.href = "index.html"; 
      }, 1500);

    } else {
      // if signup failed (email already exists or validation error)
      message.textContent = data.message || data.error;
      message.style.color = "red";
    }

  } catch (err) {
    // if server is not running or any technical issue
    message.textContent = "Server error!";
    message.style.color = "red";
  }
});
