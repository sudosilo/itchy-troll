// Upper left menu shared by both game modes. Opens as an overlay over the left side so nothing on the page moves.
(function () {
  const MODES = [["field", "🔧 Field service", "Run repair and install crews."], ["eats", "🍔 Food delivery", "Run couriers between kitchens and customers."]];
  const css = document.createElement("style");
  css.textContent =
    "#fdMenuBtn{flex:none;width:40px;height:40px;margin:-6px 4px -6px -6px;border:0;border-radius:8px;background:#E3EDFF;color:#1F6FEB;font-size:22px;line-height:1}" +
    "#fdBack{position:fixed;inset:0;background:rgba(22,34,46,.25);z-index:1500;display:none}" +
    "#fdMenu{position:fixed;top:0;left:0;bottom:0;width:min(80vw,320px);background:#fff;z-index:1501;box-shadow:4px 0 18px rgba(22,34,46,.2);" +
    "transform:translateX(-105%);transition:transform .2s ease;overflow-y:auto;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 20px;border-right:4px solid #1F6FEB}" +
    "#fdMenu.open{transform:none}" +
    "#fdMenu h2{margin:0 0 10px;font-size:17px;color:#1F6FEB}" +
    "#fdMenu details{border-top:1px solid #D5DDE3;padding:8px 0}" +
    "#fdMenu summary{font-weight:600;padding:6px 0;cursor:pointer}" +
    ".fdMode{display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;border:1px solid #D5DDE3;border-radius:8px;background:#fff;font:inherit;color:#16222E}" +
    ".fdMode small{display:block;color:#5B6B7A;font-size:12px}" +
    ".fdMode.on{border-color:#1F6FEB;background:#E3EDFF;font-weight:600}";
  document.head.appendChild(css);
  const btn = document.createElement("button");
  btn.id = "fdMenuBtn"; btn.type = "button"; btn.setAttribute("aria-label", "Menu"); btn.textContent = "☰";
  const header = document.querySelector("header"); header.insertBefore(btn, header.firstChild);
  const back = document.createElement("div"); back.id = "fdBack";
  const menu = document.createElement("div"); menu.id = "fdMenu";
  menu.innerHTML = "<h2>Field Dispatch</h2><details open><summary>Game mode</summary>" +
    MODES.map(m => '<button type="button" class="fdMode' + (m[0] === MODE ? " on" : "") + '" data-mode="' + m[0] + '">' + m[1] + "<small>" + m[2] + "</small></button>").join("") +
    '</details><details><summary>Saves</summary><div class="meta">Each mode keeps its own save. Switching modes never wipes the other one.</div></details>';
  document.body.appendChild(back); document.body.appendChild(menu);
  const open = on => { menu.classList.toggle("open", on); back.style.display = on ? "block" : "none"; };
  btn.addEventListener("click", e => { e.stopPropagation(); open(true); });
  back.addEventListener("click", () => open(false));
  menu.addEventListener("click", e => {
    const b = e.target.closest("[data-mode]"); if (!b) return;
    if (b.dataset.mode === MODE) return open(false);
    try { localStorage.setItem("field-dispatch-mode", b.dataset.mode); } catch (x) {}
    location.reload();
  });
})();
