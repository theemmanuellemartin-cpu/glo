// Tells the glo team that something is waiting at /desk. Netlify Forms can email them about it. The forms are in __forms.html.
export async function tellTeam(req, form, subject) {
  const site = new URL(req.url).origin;
  await fetch(`${site}/`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(10_000), body: new URLSearchParams({ "form-name": form, subject, message: `Open ${site}/desk to read the agent’s report and decide.` }).toString() })
    .then((r) => { if (!r.ok) throw new Error(r.status); }).catch((error) => console.error("The team wasn’t told:", error.message));
}
