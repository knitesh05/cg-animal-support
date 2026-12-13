const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const complaintList = document.getElementById("complaintList");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Checking login...";

  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: document.getElementById("username").value,
        password: document.getElementById("password").value
      })
    });

    const result = await response.json();

    if (!response.ok) throw new Error(result.message);

    loginSection.hidden = true;
    dashboardSection.hidden = false;
    loadComplaints();

  } catch (error) {
    loginMessage.textContent = error.message || "Login failed.";
  }
});

async function loadComplaints() {
  complaintList.textContent = "Loading complaints...";

  try {
    const response = await fetch("/api/admin/complaints");
    const result = await response.json();

    if (!response.ok) throw new Error(result.message);

    complaintList.replaceChildren();

    if (result.complaints.length === 0) {
      complaintList.textContent = "No complaints found.";
      return;
    }

    result.complaints.forEach((complaint) => {
      const card = document.createElement("div");
      card.className = "service-card";

      const heading = document.createElement("h3");
      heading.textContent = `Complaint #${complaint.id}`;

      const details = document.createElement("p");
      details.textContent =
        `${complaint.name} | ${complaint.district} | ${complaint.issue}`;

      const location = document.createElement("p");
      location.textContent = `Location: ${complaint.location}`;

      const status = document.createElement("p");
      status.textContent = `Status: ${complaint.status}`;

      card.append(heading, details, location, status);
      complaintList.appendChild(card);
    });

  } catch (error) {
    complaintList.textContent = error.message;
  }
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });

  dashboardSection.hidden = true;
  loginSection.hidden = false;
  loginForm.reset();
  loginMessage.textContent = "Logged out successfully.";
});