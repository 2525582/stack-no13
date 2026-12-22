"use strict";
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(k, d){ try{ const v = localStorage.getItem("stack13:"+k); return v===null?d:JSON.parse(v);}catch(e){return d;} },
  set(k, v){ try{ localStorage.setItem("stack13:"+k, JSON.stringify(v)); }catch(e){} }
};
let DATA = null, byId = new Map(), byCat = new Map();
let visitor = store.get("visitor", null);
if(!visitor){ visitor = "R-" + String(Math.floor(1000 + Math.random()*9000)); store.set("visitor", visitor); }
let readSet = new Set(store.get("read", []));
let bookmarks = new Set(store.get("bookmarks", []));
let audio = null, audioNodes = [];

/* ---------- theme / clock ---------- */
function applyTheme(t){
  document.documentElement.dataset.theme = t;
  $("#themeBtn").textContent = t === "night" ? "昼" : "夜";
  store.set("theme", t);
}
applyTheme(store.get("theme", "night"));
$("#themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "night" ? "day" : "night";
  applyTheme(next);
  toast(next === "day" ? "昼の閲覧室に切り替えました" : "夜の閲覧室に切り替えました");
});
function tickClock(){
  const now = new Date(new Date().toLocaleString("en-US", {timeZone:"Asia/Tokyo"}));
  $("#clock").textContent = String(now.getHours()).padStart(2,"0") + ":" + String(now.getMinutes()).padStart(2,"0");
}
tickClock(); setInterval(tickClock, 20000);

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg){
  const el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 2600);
}

/* ---------- gate ---------- */
const gate = $("#gate");
$("#gateVisitor").textContent = visitor;
$("#footerVisitor").textContent = visitor;
function updateReadCount(){ $("#footerRead").textContent = readSet.size; }
updateReadCount();
function closeGate(instant){
  if(instant){ gate.classList.add("done"); return; }
  gate.classList.add("leaving");
  setTimeout(() => gate.classList.add("done"), 950);
}
function enterWithAuth(){
  const btn = $("#gateEnter"), status = $("#gateStatus");
  btn.disabled = true; btn.textContent = "認証しています…";
  const steps = ["閲覧証を確認中", "書架の位置を照合中", "入館を許可しました"];
  steps.forEach((s, i) => setTimeout(() => { status.textContent = s; }, 260 * (i + 1)));
  setTimeout(() => $("#gateStamp").classList.add("stamped"), 260 * steps.length + 120);
  setTimeout(() => { store.set("visited", true); closeGate(false); }, 260 * steps.length + 780);
}
$("#gateEnter").addEventListener("click", enterWithAuth);
$("#gateSkip").addEventListener("click", () => { store.set("visited", true); closeGate(false); });
if(store.get("visited", false) && !location.hash.includes("gate")) closeGate(true);
$("#replayGate").addEventListener("click", () => {
  gate.classList.remove("done", "leaving");
  $("#gateStamp").classList.remove("stamped");
  $("#gateStatus").textContent = "未認証";
  const btn = $("#gateEnter"); btn.disabled = false; btn.textContent = "閲覧証を発行して入館する";
  window.scrollTo({top:0});
});

/* ---------- curtain navigation ---------- */
const curtain = $("#curtain");
let navigating = false;
function navigate(hash, label, code, back){
  if(location.hash === hash || (hash === "#/" && (location.hash === "" || location.hash === "#/"))){
    window.scrollTo({top:0, behavior:"smooth"}); return;
  }
  if(navigating){ location.hash = hash; return; }
  navigating = true;
  $("#curtainLabel").textContent = label || "";
  $("#curtainCode").textContent = code || "STACK No.13";
  curtain.className = "curtain " + (back ? "back-in" : "in");
  setTimeout(() => {
    location.hash = hash;
    setTimeout(() => {
      curtain.className = "curtain out";
      setTimeout(() => { curtain.className = "curtain"; navigating = false; }, 540);
    }, 130);
  }, back ? 360 : 460);
}
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-nav]");
  if(!a) return;
  const hash = a.getAttribute("href");
  if(!hash || !hash.startsWith("#")) return;
  e.preventDefault();
  closeMenu();
  navigate(hash, a.dataset.nav, a.dataset.code, a.dataset.back === "1");
});

/* ---------- menu ---------- */
const menu = $("#menu");
function openMenu(){
  menu.hidden = false; document.body.style.overflow = "hidden";
  $("#menuBtn").setAttribute("aria-expanded", "true");
  setTimeout(() => $("#menuSearchInput").focus(), 60);
}
function closeMenu(){
  if(menu.hidden) return;
  menu.hidden = true; document.body.style.overflow = "";
  $("#menuBtn").setAttribute("aria-expanded", "false");
}
$("#menuBtn").addEventListener("click", openMenu);
$("#menuClose").addEventListener("click", closeMenu);
$("#menuSearch").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("#menuSearchInput").value.trim();
  closeMenu();
  navigate("#/search?q=" + encodeURIComponent(q), "SEARCH / 全記録検索", "INDEX SEARCH");
});
document.addEventListener("keydown", e => {
  if(e.key === "Escape"){ closeMenu(); closeLightbox(); }
});

/* ---------- lightbox ---------- */
function openLightbox(src, caption){
  $("#lightboxImg").src = src;
  $("#lightboxImg").alt = caption;
  $("#lightboxCaption").textContent = caption;
  $("#lightbox").hidden = false;
  document.body.style.overflow = "hidden";
  $("#lightboxClose").focus();
}
function closeLightbox(){
  if($("#lightbox").hidden) return;
  $("#lightbox").hidden = true;
  document.body.style.overflow = "";
}
$("#lightboxClose").addEventListener("click", closeLightbox);
$("#lightbox").addEventListener("click", e => { if(e.target.id === "lightbox") closeLightbox(); });

/* ---------- helpers ---------- */
function catOf(id){ return DATA.categories.find(c => c.id === id); }
function countOf(id){ return (byCat.get(id) || []).length; }
function tagsHtml(r){ return r.tags.map(t => `<span class="mini-tag">${esc(t)}</span>`).join(""); }
function thumbHtml(r, cls){
  return r.image
    ? `<div class="${cls}"><img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy"></div>`
    : `<div class="${cls}"><div class="no-img" aria-hidden="true">13</div></div>`;
}
function recordLink(r, inner, back){
  const c = catOf(r.category);
  return `<a href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)} / ${esc(c.en)}"${back?' data-back="1"':""}>${inner}</a>`;
}
function observeReveals(){
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if(en.isIntersecting){ en.target.classList.add("shown"); io.unobserve(en.target); } });
  }, {threshold:.08});
  $$(".reveal:not(.shown)").forEach(el => io.observe(el));
}
function setActiveNav(key){
  $$(".dock a").forEach(a => a.classList.toggle("active", a.dataset.dock === key));
  $$(".header-nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#/" + key));
}

/* ---------- views ---------- */
function viewHome(){
  setActiveNav("home");
  const chars = byCat.get("characters") || [];
  const total = DATA.records.length;
  const recent = [...DATA.records].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,6);
  const readPct = total ? Math.round(readSet.size / total * 100) : 0;
  return `
  <div class="wrap">
    <section class="hero">
      <p class="hero-vertical" aria-hidden="true">第十三書架・総合目録室</p>
      <p class="hero-eyebrow">CREATIVE RECORDS DEPOSITORY</p>
      <h1 class="hero-title"><span class="outline">STACK</span><span class="solid">No.<em>13</em></span></h1>
      <p class="hero-ja">第 十 三 書 架</p>
      <p class="hero-catch">存在しない書架に、確かにある記録。人物・世界・物語・信号・画像を、架空の保管庫の目録として閲覧できます。</p>
      <div class="hero-strip">
        ${chars.map(r => `<a href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)} / CHARACTERS" aria-label="${esc(r.title)}の記録を開く"><span class="strip-code">${esc(r.code)}</span><img src="${esc(r.image)}" alt="${esc(r.title)}"><figcaption>${esc(r.title)}</figcaption></a>`).join("")}
      </div>
      <dl class="hero-meta">
        <div><dt>TOTAL RECORDS</dt><dd>${total}<small> 件</small></dd></div>
        <div><dt>ROOMS</dt><dd>${DATA.categories.length}<small> 室</small></dd></div>
        <div><dt>YOUR READING</dt><dd>${readPct}<small> % 閲覧済み</small></dd></div>
        <div><dt>READER PASS</dt><dd style="font-size:19px;padding-top:5px">${esc(visitor)}</dd></div>
      </dl>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/characters" data-nav="CHARACTERS / 人物記録" data-code="ROOM 01">人物記録から読む →</a>
        <button class="btn btn-ghost" type="button" id="randomBtn">偶然の一冊を開く</button>
        <a class="btn btn-ghost" href="#/about" data-nav="ABOUT / 施設案内" data-code="GUIDE">施設案内</a>
      </div>
    </section>

    <section class="block reveal">
      <div class="section-head"><h2>書架目録</h2><span class="en">SHELF INDEX</span></div>
      <div class="shelf-list">
        ${DATA.categories.map(c => `
        <a class="shelf" href="#/${c.id}" data-nav="${esc(c.en)} / ${esc(c.ja)}" data-code="ROOM ${esc(c.no)}">
          <span class="no">${esc(c.no)}</span>
          <span><span class="en">${esc(c.en)}</span><span class="ja">${esc(c.ja)} ― ${esc(c.room)}</span><span class="desc">${esc(c.desc)}</span></span>
          <span class="count"><b>${countOf(c.id)}</b>RECORDS</span>
          <span class="arrow" aria-hidden="true">→</span>
        </a>`).join("")}
      </div>
    </section>

    <section class="block reveal">
      <div class="two-col">
        <div class="notice">
          <h3>NOTICE ― 施設からのお知らせ</h3>
          <ul>${DATA.facility.notice.map(n => `<li><time>${esc(n.date)}</time><span>${esc(n.text)}</span></li>`).join("")}</ul>
        </div>
        <div>
          <div class="section-head"><h2>最近の記録</h2><span class="en">RECENT LOG</span></div>
          <div class="recent-list">
            ${recent.map(r => `<a class="recent" href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)}"><span class="recent-code">${esc(r.code)}</span><span class="recent-title">${esc(r.title)}</span><span class="recent-cat">${esc(catOf(r.category).ja)}</span></a>`).join("")}
          </div>
          ${bookmarks.size ? `<div class="section-head" style="margin-top:34px"><h2>あなたの栞</h2><span class="en">BOOKMARKS</span></div>
          <div class="recent-list">${[...bookmarks].map(id => byId.get(id)).filter(Boolean).map(r => `<a class="recent" href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)}"><span class="recent-code">${esc(r.code)}</span><span class="recent-title">${esc(r.title)}</span><span class="recent-cat">栞</span></a>`).join("")}</div>` : ""}
        </div>
      </div>
    </section>
  </div>`;
}

function listItems(catId, items){
  if(catId === "characters"){
    return `<div class="char-grid">${items.map(r => `
      <a class="char-card" href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)} / CHARACTERS">
        ${readSet.has(r.id) ? `<span class="read-mark">READ</span>` : ""}
        ${thumbHtml(r, "thumb")}
        <div class="body"><span class="code">${esc(r.code)}</span><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p>
        <div class="meta-line">${tagsHtml(r)}</div></div>
      </a>`).join("")}</div>`;
  }
  if(catId === "gallery"){
    return `<div class="gallery-grid">${items.map((r, i) => `
      <button class="gal-item${i === 0 ? " wide" : ""}" type="button" data-lightbox="${esc(r.image)}" data-caption="${esc(r.title)} ― ${esc(r.summary)}" aria-label="${esc(r.title)}を拡大する">
        <img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy">
        <figcaption><small>${esc(r.code)}</small>${esc(r.title)}</figcaption>
      </button>`).join("")}</div>
      <p style="color:var(--muted);font-size:14px;margin-top:18px">画像をタップすると拡大できます。対応する人物記録は各画像の詳細から辿れます。</p>
      <div class="ledger" style="margin-top:10px">${items.map(r => ledgerRow(r)).join("")}</div>`;
  }
  return `<div class="ledger">${items.map(r => ledgerRow(r)).join("")}</div>`;
}
function ledgerRow(r){
  return `<a class="ledger-row" href="#/record/${r.id}" data-nav="${esc(r.title)}" data-code="${esc(r.code)} / ${esc(catOf(r.category).en)}">
    ${thumbHtml(r, "thumb")}
    <span>
      <span class="code">${esc(r.code)}${readSet.has(r.id) ? " ― READ" : ""}</span>
      <h3>${esc(r.title)}</h3>
      <p>${esc(r.summary)}</p>
      ${r.palette ? `<span class="palette" aria-hidden="true">${r.palette.map(c => `<span style="background:${esc(c)}"></span>`).join("")}</span>` : ""}
      <span class="meta-line">${tagsHtml(r)}<span>更新 ${esc(r.updatedAt)}</span></span>
    </span>
  </a>`;
}

function viewCategory(catId){
  const c = catOf(catId);
  setActiveNav(catId);
  const items = byCat.get(catId) || [];
  const allTags = [...new Set(items.flatMap(r => r.tags))];
  return `
  <div class="wrap">
    <section class="cat-hero">
      <div class="big-no" aria-hidden="true">${esc(c.no)}</div>
      <p class="room">${esc(c.room)} ― ROOM ${esc(c.no)}</p>
      <h1>${esc(c.en)}</h1>
      <p class="ja">${esc(c.ja)}</p>
      <p class="desc">${esc(c.desc)}</p>
    </section>
    <div class="tools">
      <div class="tools-row">
        <div class="search-box">
          <label class="visually-hidden" for="catSearch">${esc(c.ja)}を検索</label>
          <input id="catSearch" type="search" placeholder="名前・タグ・番号で検索" autocomplete="off">
        </div>
        <label class="visually-hidden" for="catSort">並び替え</label>
        <select id="catSort" class="sort-select">
          <option value="code">番号順</option>
          <option value="new">新着順</option>
          <option value="name">名前順</option>
        </select>
      </div>
      <div class="tag-row" id="tagRow">
        <button class="tag-chip on" type="button" data-tag="">すべて</button>
        ${allTags.map(t => `<button class="tag-chip" type="button" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}
      </div>
    </div>
    <p class="result-count" id="resultCount"></p>
    <div id="listArea"></div>
    <div style="height:30px"></div>
  </div>`;
}
function bindCategory(catId){
  const items = byCat.get(catId) || [];
  let query = "", tag = "", sort = "code";
  function render(){
    let out = items.filter(r => {
      const hay = (r.title + " " + r.subtitle + " " + r.summary + " " + r.code + " " + r.tags.join(" ")).toLowerCase();
      return (!query || hay.includes(query)) && (!tag || r.tags.includes(tag));
    });
    if(sort === "new") out = [...out].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt) || a.code.localeCompare(b.code));
    if(sort === "name") out = [...out].sort((a,b) => a.title.localeCompare(b.title, "ja"));
    if(sort === "code") out = [...out].sort((a,b) => a.code.localeCompare(b.code));
    $("#resultCount").innerHTML = `<b>${out.length}</b> / ${items.length} RECORDS`;
    $("#listArea").innerHTML = out.length ? listItems(catId, out) : `
      <div class="empty"><p class="big">この棚には、まだその記録がありません。</p>
      <p>検索の言葉やタグを変えると、別の記録が見つかるかもしれません。</p>
      <button type="button" id="resetFilter">絞り込みをリセットする</button></div>`;
    const reset = $("#resetFilter");
    if(reset) reset.addEventListener("click", () => {
      query = ""; tag = ""; $("#catSearch").value = "";
      $$("#tagRow .tag-chip").forEach(ch => ch.classList.toggle("on", ch.dataset.tag === ""));
      render();
    });
    bindLightboxButtons();
  }
  $("#catSearch").addEventListener("input", e => { query = e.target.value.trim().toLowerCase(); render(); });
  $("#catSort").addEventListener("change", e => { sort = e.target.value; render(); });
  $("#tagRow").addEventListener("click", e => {
    const chip = e.target.closest(".tag-chip"); if(!chip) return;
    tag = chip.dataset.tag;
    $$("#tagRow .tag-chip").forEach(ch => ch.classList.toggle("on", ch === chip));
    render();
  });
  render();
}
function bindLightboxButtons(){
  $$("[data-lightbox]").forEach(btn => {
    btn.addEventListener("click", () => openLightbox(btn.dataset.lightbox, btn.dataset.caption));
  });
}

function viewSearch(q){
  setActiveNav("home");
  const query = (q || "").trim().toLowerCase();
  const out = query ? DATA.records.filter(r =>
    (r.title + " " + r.subtitle + " " + r.summary + " " + r.code + " " + r.tags.join(" ")).toLowerCase().includes(query)) : [];
  return `
  <div class="wrap">
    <section class="cat-hero">
      <p class="room">INDEX SEARCH ― 全記録検索</p>
      <h1>SEARCH</h1>
      <p class="ja">全 記 録 検 索</p>
      <p class="desc">${query ? `「${esc(q)}」の検索結果は ${out.length} 件です。` : "右上の「目録」から、記録名・タグ・番号で検索できます。"}</p>
    </section>
    ${out.length ? `<div class="ledger">${out.map(r => ledgerRow(r)).join("")}</div>`
      : `<div class="empty"><p class="big">該当する記録が見つかりませんでした。</p><p>別の言葉で探すか、書架目録から辿ってみてください。</p>
         <button type="button" onclick="location.hash='#/'">総合目録へ戻る</button></div>`}
    <div style="height:30px"></div>
  </div>`;
}

function stopTone(){
  audioNodes.forEach(n => { try{ n.osc.stop(); }catch(e){} });
  audioNodes = [];
  const btn = $("#toneBtn");
  if(btn){ btn.classList.remove("playing"); btn.textContent = "信号音を再生する"; }
}
function playTone(freqs){
  if(audioNodes.length){ stopTone(); return; }
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if(audio.state === "suspended") audio.resume();
  const now = audio.currentTime;
  freqs.forEach((f, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = "sine"; osc.frequency.value = f;
    gain.gain.setValueAtTime(0, now + i * .18);
    gain.gain.linearRampToValueAtTime(.12, now + i * .18 + .25);
    gain.gain.exponentialRampToValueAtTime(.0001, now + 3.4);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + i * .18); osc.stop(now + 3.6);
    audioNodes.push({osc});
  });
  const btn = $("#toneBtn");
  if(btn){ btn.classList.add("playing"); btn.textContent = "信号音を止める"; }
  setTimeout(stopTone, 3700);
}

function viewRecord(id){
  const r = byId.get(id);
  if(!r) return viewSearch("");
  const c = catOf(r.category);
  setActiveNav(r.category);
  if(!readSet.has(r.id)){ readSet.add(r.id); store.set("read", [...readSet]); updateReadCount(); }
  const siblings = byCat.get(r.category) || [];
  const idx = siblings.findIndex(x => x.id === r.id);
  const prev = siblings[idx - 1], next = siblings[idx + 1];
  const related = (r.related || []).map(x => byId.get(x)).filter(Boolean);
  const marked = bookmarks.has(r.id);
  return `
  <div class="wrap detail">
    <a class="back-link" href="#/${r.category}" data-nav="${esc(c.en)} / ${esc(c.ja)}" data-code="ROOM ${esc(c.no)}" data-back="1">← ${esc(c.ja)}の一覧へ戻る</a>
    <div class="detail-head">
      <p class="detail-code">${esc(r.code)} ― ${esc(c.en)} / ${esc(c.room)}</p>
      <h1 class="detail-title">${esc(r.title)}</h1>
      <p class="detail-sub">${esc(r.subtitle)}</p>
      <div class="meta-line" style="margin-top:16px">${tagsHtml(r)}<span>更新 ${esc(r.updatedAt)}</span><span>閲覧済み</span></div>
    </div>
    <div class="detail-grid">
      <div>
        ${r.image ? `<button class="detail-figure" type="button" data-lightbox="${esc(r.image)}" data-caption="${esc(r.title)} ― ${esc(r.subtitle)}" aria-label="${esc(r.title)}の画像を拡大する">
          <span class="fig-code">${esc(r.code)}</span>
          <img src="${esc(r.image)}" alt="${esc(r.title)}">
          <span class="zoom-hint">タップで拡大</span>
        </button>` : `<div class="no-image">画像未収蔵 ― ${esc(r.code)}</div>`}
        ${r.palette ? `<div class="palette" style="margin-top:16px" aria-label="配色資料">${r.palette.map(col => `<span style="background:${esc(col)};width:52px;height:24px" title="${esc(col)}"></span>`).join("")}</div>
        <p style="font-family:var(--mono);font-size:12px;color:var(--muted)">${r.palette.map(esc).join(" / ")}</p>` : ""}
        <div class="detail-tools">
          <button class="btn btn-ghost bookmark-btn${marked ? " on" : ""}" type="button" id="bookmarkBtn">${marked ? "栞を外す" : "この記録に栞を挟む"}</button>
          ${r.tone ? `<button class="btn btn-ghost" type="button" id="toneBtn">信号音を再生する</button>` : ""}
          ${r.link ? `<a class="btn btn-primary" href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.linkLabel || "作品を開く")} ↗</a>` : ""}
        </div>
      </div>
      <div>
        <div class="paper-panel">
          <h2>RECORD ― 記録本文</h2>
          ${r.body.map(p => `<p>${esc(p)}</p>`).join("")}
        </div>
        ${r.profile && r.profile.length ? `
        <div class="section-head" style="margin-top:38px"><h2>資料票</h2><span class="en">DATA SHEET</span></div>
        <table class="profile-table"><tbody>
          ${r.profile.map(([k,v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}
        </tbody></table>` : ""}
      </div>
    </div>
    ${related.length ? `
    <section class="block reveal">
      <div class="section-head"><h2>関連記録</h2><span class="en">RELATED RECORDS</span></div>
      <div class="related-grid">
        ${related.map(x => `<a class="related-card" href="#/record/${x.id}" data-nav="${esc(x.title)}" data-code="${esc(x.code)} / ${esc(catOf(x.category).en)}">
          ${thumbHtml(x, "thumb")}
          <span><span class="code">${esc(x.code)} ― ${esc(catOf(x.category).ja)}</span><h3>${esc(x.title)}</h3></span>
          <span class="arrow" aria-hidden="true">→</span>
        </a>`).join("")}
      </div>
    </section>` : ""}
    <nav class="prev-next" aria-label="前後の記録">
      ${prev ? `<a href="#/record/${prev.id}" data-nav="${esc(prev.title)}" data-code="${esc(prev.code)}" data-back="1"><span class="dir">← PREV / 前の記録</span>${esc(prev.title)}</a>` : `<span></span>`}
      ${next ? `<a class="next" href="#/record/${next.id}" data-nav="${esc(next.title)}" data-code="${esc(next.code)}"><span class="dir">NEXT / 次の記録 →</span>${esc(next.title)}</a>` : `<span></span>`}
    </nav>
  </div>`;
}
function bindRecord(id){
  const r = byId.get(id); if(!r) return;
  bindLightboxButtons();
  const bm = $("#bookmarkBtn");
  if(bm) bm.addEventListener("click", () => {
    if(bookmarks.has(id)){ bookmarks.delete(id); bm.classList.remove("on"); bm.textContent = "この記録に栞を挟む"; toast("栞を外しました"); }
    else { bookmarks.add(id); bm.classList.add("on"); bm.textContent = "栞を外す"; toast("栞を挟みました。総合目録から開けます"); }
    store.set("bookmarks", [...bookmarks]);
  });
  const tone = $("#toneBtn");
  if(tone && r.tone) tone.addEventListener("click", () => playTone(r.tone));
}

function viewAbout(){
  setActiveNav("about");
  return `
  <div class="wrap">
    <section class="about-hero">
      <p class="eyebrow">ABOUT ― FACILITY GUIDE</p>
      <h1>第十三書架は、<br>存在しないはずの保管庫です。</h1>
      <p style="color:var(--muted);max-width:40em;margin-top:20px;font-size:16px">
        ここは、ぱんだの創作記録を保管する架空の施設です。人物・世界・物語・信号・画像は、
        すべて番号を与えられ、書架に収蔵されています。訪問者は閲覧証を発行し、目録を開き、
        気になる記録を辿っていく――それがこの施設の使い方です。</p>
    </section>
    <section class="block reveal">
      <div class="section-head"><h2>閲覧の手順</h2><span class="en">HOW TO READ</span></div>
      <div class="steps">
        <div class="step"><span class="num">1</span><div><h3>閲覧証を発行する</h3><p>初回入館時に短い認証を行います。2回目からは省略され、すぐに目録が開きます。入館演出はフッターからいつでも再生できます。</p></div></div>
        <div class="step"><span class="num">2</span><div><h3>書架目録から部屋を選ぶ</h3><p>人物記録・世界記録・物語記録・感覚資料・収蔵画像の5室があります。右上の「目録」から全記録の検索もできます。</p></div></div>
        <div class="step"><span class="num">3</span><div><h3>検索・タグ・並び替えで絞る</h3><p>各部屋の一覧では、名前や番号での検索、タグ絞り込み、新着順・名前順の並び替えが使えます。</p></div></div>
        <div class="step"><span class="num">4</span><div><h3>関連記録を辿る</h3><p>個別記録の下部には関連記録への入口があります。人物から世界へ、世界から物語へ。栞を挟めば、総合目録からいつでも戻れます。</p></div></div>
      </div>
    </section>
    <section class="block reveal">
      <div class="section-head"><h2>施設の約束</h2><span class="en">HOUSE RULES</span></div>
      <ul class="rules">
        <li><b>記録の著作権</b> ― 収蔵された文章・画像の権利は作者ぱんだに帰属します。無断転載・再配布はご遠慮ください。</li>
        <li><b>音声について</b> ― 信号音はボタンを押した時だけ再生されます。自動再生は行いません。</li>
        <li><b>昼と夜</b> ― 右上のボタンで、昼の閲覧室と夜の閲覧室を切り替えられます。好みは端末に保存されます。</li>
        <li><b>記録の追加</b> ― 新しい記録は目録データに追加される形で収蔵されます。書架はこれからも静かに増えていきます。</li>
      </ul>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/" data-nav="INDEX / 総合目録" data-code="STACK No.13" data-back="1">総合目録へ戻る</a>
        <button class="btn btn-ghost" type="button" id="aboutReplay">入館演出をもう一度見る</button>
      </div>
    </section>
  </div>`;
}

/* ---------- router ---------- */
const scrollMemory = new Map();
let currentRoute = "";
function route(){
  if(!DATA) return;
  stopTone();
  if(currentRoute) scrollMemory.set(currentRoute, window.scrollY);
  const hash = location.hash || "#/";
  const [path, queryString] = hash.replace(/^#\//, "").split("?");
  const parts = path.split("/").filter(Boolean);
  const main = $("#main");
  let html = "", after = null, title = "STACK No.13 ― 第十三書架";
  if(parts.length === 0){
    html = viewHome();
    after = () => { const b = $("#randomBtn"); if(b) b.addEventListener("click", () => {
      const r = DATA.records[Math.floor(Math.random() * DATA.records.length)];
      navigate("#/record/" + r.id, r.title, r.code + " / RANDOM");
    }); };
  } else if(parts[0] === "about"){
    html = viewAbout(); title = "施設案内 | STACK No.13";
    after = () => { const b = $("#aboutReplay"); if(b) b.addEventListener("click", () => $("#replayGate").click()); };
  } else if(parts[0] === "search"){
    const q = new URLSearchParams(queryString || "").get("q") || "";
    html = viewSearch(q); title = "全記録検索 | STACK No.13";
  } else if(parts[0] === "record" && parts[1]){
    html = viewRecord(parts[1]);
    const r = byId.get(parts[1]);
    if(r) title = r.title + " | STACK No.13";
    after = () => bindRecord(parts[1]);
  } else if(catOf(parts[0])){
    html = viewCategory(parts[0]);
    title = catOf(parts[0]).ja + " | STACK No.13";
    after = () => bindCategory(parts[0]);
  } else {
    html = viewSearch(""); title = "記録が見つかりません | STACK No.13";
  }
  document.title = title;
  main.innerHTML = html;
  if(after) after();
  observeReveals();
  const isBackToList = parts.length === 1 && catOf(parts[0]);
  const saved = scrollMemory.get(hash);
  window.scrollTo({top: isBackToList && saved ? saved : 0});
  currentRoute = hash;
}
window.addEventListener("hashchange", route);

/* ---------- boot ---------- */
$("#main").innerHTML = `<div class="loading">LOADING RECORDS ― 記録を読み込んでいます</div>`;
fetch("data/records.json")
  .then(res => { if(!res.ok) throw new Error(res.status); return res.json(); })
  .then(data => {
    DATA = data;
    DATA.records.forEach(r => {
      byId.set(r.id, r);
      if(!byCat.has(r.category)) byCat.set(r.category, []);
      byCat.get(r.category).push(r);
    });
    $("#menuList").innerHTML =
      `<a class="menu-item" href="#/" data-nav="INDEX / 総合目録" data-code="STACK No.13"><span class="no">00</span><span class="en">INDEX</span><span class="ja">総合目録</span><span class="count">${DATA.records.length} RECORDS</span></a>` +
      DATA.categories.map(c => `<a class="menu-item" href="#/${c.id}" data-nav="${esc(c.en)} / ${esc(c.ja)}" data-code="ROOM ${esc(c.no)}"><span class="no">${esc(c.no)}</span><span class="en">${esc(c.en)}</span><span class="ja">${esc(c.ja)}</span><span class="count">${countOf(c.id)} RECORDS</span></a>`).join("") +
      `<a class="menu-item" href="#/about" data-nav="ABOUT / 施設案内" data-code="GUIDE"><span class="no">--</span><span class="en">ABOUT</span><span class="ja">施設案内</span><span class="count">GUIDE</span></a>`;
    $("#menuFoot").textContent = `READER PASS ${visitor} ― 全 ${DATA.records.length} 件の記録を収蔵中`;
    route();
  })
  .catch(() => {
    $("#main").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="empty">
      <p class="big">記録の読み込みに失敗しました。</p>
      <p>通信状態を確認して、ページを再読み込みしてください。</p>
      <button type="button" onclick="location.reload()">再読み込みする</button></div></div>`;
  });
