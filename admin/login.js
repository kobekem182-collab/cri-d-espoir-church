const form = document.querySelector("#login-form");
const field = document.querySelector("#admin-password");
const show = document.querySelector("#reveal");
show.onclick = () => {
  const reveal = field.type === "password";
  field.type = reveal ? "text" : "password";
  show.textContent = reveal ? "Masquer" : "Afficher";
  show.setAttribute("aria-pressed", String(reveal));
};
form.onsubmit = async (event) => {
  event.preventDefault();
  const button = form.querySelector("[type=submit]");
  const error = document.querySelector("#login-error");
  button.disabled = true;
  error.textContent = "";
  try {
    const result = await fetch("/api/v1/auth/login", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.querySelector("#login-id").value.trim(),
        display: form.querySelector("#admin-name").value.trim(),
        password: field.value,
      }),
    });
    if (result.status === 429) {
      error.textContent = "Trop de tentatives. Réessayez dans 15 minutes.";
      return;
    }
    if (result.status === 403) {
      error.textContent = "Origine refusée. Vérifiez PUBLIC_ORIGIN et le port.";
      return;
    }
    if (!result.ok) throw Error();
    location.replace("/admin/");
  } catch {
    error.textContent =
      "Connexion impossible. Vérifiez vos accès ou réessayez plus tard.";
  } finally {
    field.value = "";
    button.disabled = false;
  }
};
