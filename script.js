// Demo sign-up form. It checks the fields and shows a message.
// It does not send, store or log the email. Read before-launch.md before changing that.
const form = document.getElementById("signup");
const email = document.getElementById("email");
const age = document.getElementById("age");
const done = document.getElementById("done");

function showError(input, message) {
  const box = document.getElementById(input.id + "-error");
  box.textContent = message;
  box.hidden = !message;
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  let emailMessage = "";
  if (email.validity.valueMissing) emailMessage = "Enter your email address.";
  else if (!email.validity.valid || !/\.[^.\s@]{2,}$/.test(email.value.trim())) {
    emailMessage = "Check your email address. It should look like name@example.com.";
  }
  showError(email, emailMessage);
  showError(age, age.checked ? "" : "You need to be 13 or older to join the list.");

  const firstProblem = form.querySelector('[aria-invalid="true"]');
  if (firstProblem) {
    firstProblem.focus();
    return;
  }

  form.reset(); // Clears the email from the page straight away.
  form.hidden = true;
  done.hidden = false;
  done.focus();
});

email.addEventListener("input", () => showError(email, ""));
age.addEventListener("change", () => showError(age, ""));

document.getElementById("again").addEventListener("click", () => {
  done.hidden = true;
  form.hidden = false;
  email.focus();
});

form.querySelector("button").disabled = false;
