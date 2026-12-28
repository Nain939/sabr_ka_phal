/* Sabr ka Phal: backup and restore without sign in. Load after report.js */

$("pad").insertAdjacentHTML("afterend", `
  <section class="sec" id="backup">
    <h2>Backup 💾</h2>
    <p class="tag">Save all your data in one file and keep it somewhere safe.</p>
    <div class="row">
      <button id="backupSave">Download backup</button>
      <button class="ghost" id="backupLoad">Restore from file</button>
    </div>
    <input type="file" id="backupFile" accept=".json,application/json" hidden>
  </section>`);

$("backupSave").addEventListener("click", () => {
  const data = { app: "sabr-ka-phal", saved: Date.now(), me: mine(), storage: {} };

  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith("sabr_"))
      .forEach(k => { data.storage[k] = localStorage.getItem(k); });
  } catch (e) {}

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "sabr-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  toast("Backup downloaded ✅");
});

$("backupLoad").addEventListener("click", () => $("backupFile").click());

$("backupFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    if (data.app !== "sabr-ka-phal" || !data.storage) throw new Error("wrong file");

    const when = new Date(data.saved).toLocaleString();
    if (!confirm("Replace your current data with the backup from " + when + "?")) return;

    // Shared orchard: goals live in the database, so wait for the save
    if (db && data.me) await db.doc("players/" + uid).set(data.me);

    Object.entries(data.storage)
      .filter(([k]) => k.startsWith("sabr_"))
      .forEach(([k, v]) => localStorage.setItem(k, v));

    if (!db && data.me) localStorage.setItem("sabr_local", JSON.stringify(data.me));

    location.reload();
  } catch (err) {
    toast("Couldn’t restore. Choose a Sabr ka Phal backup file.");
  }
});