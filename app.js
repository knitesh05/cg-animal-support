const complaintForm = document.getElementById("complaintForm");
const formMessage = document.getElementById("formMessage");
const languageBtn = document.getElementById("languageBtn");

let currentLanguage = "en";

languageBtn.addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "hi" : "en";

  document.documentElement.lang = currentLanguage;

  document.querySelectorAll("[data-en][data-hi]").forEach(element => {
    element.textContent = element.dataset[currentLanguage];
  });

  languageBtn.textContent = currentLanguage === "en" ? "हिन्दी" : "English";

  document.getElementById("name").placeholder =
    currentLanguage === "en" ? "Enter your name" : "अपना नाम लिखें";

  document.getElementById("phone").placeholder =
    currentLanguage === "en" ? "Enter mobile number" : "मोबाइल नंबर लिखें";

  document.getElementById("location").placeholder =
    currentLanguage === "en" ? "Area, landmark or address" : "इलाका या पता लिखें";

  document.getElementById("description").placeholder =
    currentLanguage === "en" ? "Describe the animal and the problem..." : "जानवर और समस्या का विवरण लिखें...";
});

complaintForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = complaintForm.querySelector("button[type='submit']");
  const complaint = Object.fromEntries(new FormData(complaintForm).entries());

  submitButton.disabled = true;
  submitButton.textContent = currentLanguage === "en" ? "Submitting..." : "भेजा जा रहा है...";
  formMessage.textContent = "";

  try {
    const response = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(complaint)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to submit complaint.");
    }

    formMessage.style.color = "green";
    formMessage.textContent = currentLanguage === "en"
      ? `Complaint registered successfully! Your ID: ${result.complaintId}`
      : `शिकायत दर्ज हो गई! आपकी ID: ${result.complaintId}`;

    complaintForm.reset();

  } catch (error) {
    formMessage.style.color = "red";
    formMessage.textContent = currentLanguage === "en"
      ? "Complaint failed: " + error.message
      : "शिकायत दर्ज नहीं हुई: " + error.message;

  } finally {
    submitButton.disabled = false;
    submitButton.textContent = currentLanguage === "en"
      ? "Submit Complaint"
      : "शिकायत दर्ज करें";
  }
});