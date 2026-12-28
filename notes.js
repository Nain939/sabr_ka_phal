/* Sabr ka Phal: notes, links and to-do list. Load after calendar.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  #pad { background: var(--card); border: 2.5px solid var(--ink); border-radius: 22px;
    box-shadow: 6px 6px 0 var(--ink); padding: 14px; }
  #pad textarea { width: 100%; min-height: 110px; padding: 10px; font: inherit; color: var(--ink);
    background: var(--field); border: 2px solid var(--ink); border-radius: 12px; }
  #pad ul { list-style: none; padding: 0; }
  #pad li { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 6px 0; }
  #pad li span, #pad li a { overflow-wrap: anywhere; }
  #pad li input { width: auto; margin-right: 8px; }
  #pad a { color: inherit; }
  #pad .done { text-decoration: line-through; opacity: .6; }
  #pad .row input { flex: 1; width: auto; }
</style>`);

$("cal").insertAdjacentHTML("afterend", `
  <section class="sec" id="pad">
    <h2>My notes 📒</h2>

    <h3>To do</h3>
    <div class="row">
      <input id="todoText" maxlength="80" placeholder="e.g. Submit lab file">
      <button id="todoAdd">Add task</button>
    </div>
    <ul id="todos"></ul>

    <h3>Links</h3>
    <div class="row">
      <input id="linkName" maxlength="40" placeholder="Name">
      <input id="linkUrl" placeholder="Paste link">
      <button id="linkAdd">Add link</button>
    </div>
    <ul id="links"></ul>

    <h3>Important notes</h3>
    <textarea id="memo" placeholder="Formulas, dates, things to remember"></textarea>
  </section>`);

const pad = load("sabr_pad", { todos: [], links: [], memo: "" });

function drawPad() {
  const remove = (list, i) =>
    `<button class="ghost" data-list="${list}" data-i="${i}" aria-label="Delete">✕</button>`;

  $("todos").innerHTML = pad.todos.map((t, i) => `
    <li><label class="${t.done ? "done" : ""}">
      <input type="checkbox" data-tick="${i}" ${t.done ? "checked" : ""}>${esc(t.text)}
    </label>${remove("todos", i)}</li>`).join("");

  $("links").innerHTML = pad.links.map((l, i) => `
    <li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.name)}</a>
    ${remove("links", i)}</li>`).join("");
}

function savePad() {
  keep("sabr_pad", pad);
  drawPad();
}

function addTodo() {
  const text = $("todoText").value.trim();
  if (!text) return;

  pad.todos.push({ text, done: false });
  $("todoText").value = "";
  savePad();
}

function addLink() {
  let url = $("linkUrl").value.trim();
  if (!url) return;
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;   // web links only

  pad.links.push({ url, name: $("linkName").value.trim() || url });
  $("linkName").value = $("linkUrl").value = "";
  savePad();
}

$("pad").addEventListener("click", e => {
  const t = e.target;
  if (t.id === "todoAdd") addTodo();
  if (t.id === "linkAdd") addLink();

  if (t.dataset.list) {
    pad[t.dataset.list].splice(Number(t.dataset.i), 1);
    savePad();
  }
});

$("pad").addEventListener("change", e => {
  if (e.target.dataset.tick) {
    pad.todos[e.target.dataset.tick].done = e.target.checked;
    savePad();
  }
});

$("pad").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.id === "todoText") addTodo();
  if (e.target.id === "linkUrl" || e.target.id === "linkName") addLink();
});

$("memo").value = pad.memo;
$("memo").addEventListener("input", () => {
  pad.memo = $("memo").value;
  keep("sabr_pad", pad);
});

drawPad();