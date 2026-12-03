/* ============================================================
   高級組物理 · 2017–2026 真題複習
   ============================================================ */
(() => {
  "use strict";

  const D = window.PHYS;
  const $ = (s, r = document) => r.querySelector(s);
  const ALL = [];
  D.papers.forEach((p) =>
    p.questions.forEach((q) => {
      ALL.push({ ...q, heading: p.heading, sectionTitle: (p.sections.find((s) => s.id === q.section) || {}).title || "" });
    })
  );
  const byId = new Map(ALL.map((q) => [q.id, q]));
  const YEARS = D.meta.years;
  const TAGS = D.meta.tags.map((t) => t.name);
  const SEC_LABEL = D.meta.sections;
  const SEC_ORDER = { concept: 0, calc: 1, brief: 2 };

  const K = { mastered: "phys17.mastered", stars: "phys17.stars", theme: "phys17.theme" };
  const store = {
    get(k, d) {
      try {
        const v = JSON.parse(localStorage.getItem(k));
        return v == null ? d : v;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
    },
  };

  const S = {
    view: "overview",
    f: { years: new Set(), tags: new Set(), sections: new Set(), levels: new Set(), status: new Set() },
    q: "",
    sort: "year",
    focus: null,
    topic: 0,
    mastered: new Set(store.get(K.mastered, [])),
    stars: new Set(store.get(K.stars, [])),
    opened: new Set(),
  };

  /* ---------- math ---------- */
  function renderMath(root) {
    if (!window.renderMathInElement || !root) return;
    try {
      renderMathInElement(root, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
          { left: "$$", right: "$$", display: true },
        ],
        throwOnError: false,
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
      });
    } catch (e) {
      /* keep going */
    }
  }

  /* ---------- derived counts ---------- */
  const yearCount = new Map();
  YEARS.forEach((y) => yearCount.set(y, { total: 0, concept: 0, calc: 0, brief: 0, mastered: 0 }));
  const tagCount = new Map(TAGS.map((t) => [t, 0]));
  ALL.forEach((q) => {
    const y = yearCount.get(q.year);
    y.total++;
    y[q.section] = (y[q.section] || 0) + 1;
    q.tags.forEach((t) => tagCount.set(t, (tagCount.get(t) || 0) + 1));
  });
  function refreshMasteredCounts() {
    YEARS.forEach((y) => (yearCount.get(y).mastered = 0));
    S.mastered.forEach((id) => {
      const q = byId.get(id);
      if (q) yearCount.get(q.year).mastered++;
    });
  }
  refreshMasteredCounts();

  const total = ALL.length;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  /* ---------- shared UI bits ---------- */
  function lvlDots(n, cls = "lvl") {
    return `<span class="${cls}" role="img" aria-label="難度 ${n} 分（滿分 5）">${[1, 2, 3, 4, 5]
      .map((i) => `<i class="${i <= n ? "on" : ""}"></i>`)
      .join("")}</span>`;
  }
  function tagsHTML(q, act = true) {
    return q.tags.map((t) => `<span class="tag"${act ? ` data-act="tag" data-tag="${t}"` : ""}>${t}</span>`).join("");
  }
  function updateGlobal() {
    const g = $("#globalbar");
    if (g) g.style.width = pct(S.mastered.size, total) + "%";
    document.querySelectorAll("[data-mastered-count]").forEach((el) => {
      el.textContent = S.mastered.size;
    });
    document.querySelectorAll("[data-percent]").forEach((el) => {
      el.textContent = pct(S.mastered.size, total) + "%";
    });
  }

  /* ---------- views ---------- */
  function updateNav() {
    document.querySelectorAll(".nav a").forEach((a) => {
      a.classList.toggle("is-on", a.dataset.view === S.view);
      a.setAttribute("aria-current", a.dataset.view === S.view ? "page" : "false");
    });
  }
  function showView(view) {
    S.view = view;
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("is-on", v.id === "view-" + view));
  }

  /* ============ overview ============ */
  function renderOverview() {
    const el = $("#view-overview");
    const done = S.mastered.size;
    const cards = YEARS.map((y) => {
      const c = yearCount.get(y);
      const p = pct(c.mastered, c.total);
      const meta = [];
      if (c.concept) meta.push(`概念 ${c.concept}`);
      if (c.calc) meta.push(`計算 ${c.calc}`);
      if (c.brief) meta.push(`簡答 ${c.brief}`);
      return `<button class="ycard" data-year="${y}" aria-label="查看 ${y} 年題目">
        <div class="ycard__year">${y}</div>
        <div class="ycard__big">${c.total}<span style="font-size:14px;color:var(--muted);letter-spacing:0"> 題</span></div>
        <div class="ycard__meta">${meta.map((m) => `<span>${m}</span>`).join("")}</div>
        <div class="bar" title="已掌握 ${c.mastered}/${c.total}"><i style="width:${p}%"></i></div>
      </button>`;
    }).join("");

    const maxTag = Math.max(...TAGS.map((t) => tagCount.get(t) || 1));
    const tagRows = TAGS.sort((a, b) => (tagCount.get(b) || 0) - (tagCount.get(a) || 0))
      .map((t) => {
        const n = tagCount.get(t) || 0;
        return `<div class="topic-row"><b>${t}</b><div class="bar"><i style="width:${(n / maxTag) * 100}%"></i></div><span>${n} 題</span></div>`;
      })
      .join("");

    el.innerHTML = `
      <div class="hero">
        <div>
          <span class="hero__kicker">HKPhO Senior Group · 2017–2026</span>
          <h1>十年真題，<em>${total} 道題</em><br>一次複習完</h1>
          <p>2016 年之後的高級組試卷（2017–2026）全部收錄：概念題、簡答題與計算題，逐題附上答案、解題步驟與易錯點。按年份、範疇、難度篩選，或直接進入複習筆記背公式。</p>
          <div class="hero__cta">
            <a class="btn btn--primary" href="#/bank">開始刷題 <span aria-hidden="true">→</span></a>
            <a class="btn btn--ghost" href="#/notes">公式速查</a>
            <button class="btn btn--ghost" id="heroRandom" type="button">隨機一題</button>
            <a class="btn btn--ghost" href="solutions-2017-2026.pdf" download>解答 PDF</a>
          </div>
        </div>
        <aside class="hero__card">
          <h3>YOUR PROGRESS</h3>
          <div class="mini-stats">
            <div><b data-mastered-count>${done}</b><span>已掌握題目</span></div>
            <div><b data-percent>${pct(done, total)}%</b><span>完成度</span></div>
            <div><b>${S.stars.size}</b><span>收藏題目</span></div>
            <div><b>${total - done}</b><span>待攻克</span></div>
          </div>
          <div class="bar" style="margin-top:16px"><i style="width:${pct(done, total)}%"></i></div>
        </aside>
      </div>

      <div class="stats">
        <div class="stat"><b>${D.papers.length}</b><span>份試卷</span><small>2017 – 2026</small></div>
        <div class="stat"><b>${total}</b><span>道題目</span><small>概念 · 簡答 · 計算</small></div>
        <div class="stat"><b>${TAGS.length}</b><span>個範疇</span><small>力學到天體物理</small></div>
        <div class="stat"><b>${ALL.reduce((n, q) => n + q.steps.length, 0)}</b><span>個解題步驟</span><small>逐步推導</small></div>
      </div>

      <div class="section-head"><h2>年份一覽</h2><p>點擊任何一年，只看該年題目</p><span class="spacer"></span>
        <a href="#/bank" style="font-size:13px;color:var(--accent)">全部題目 →</a></div>
      <div class="years">${cards}</div>

      <div class="section-head"><h2>範疇分佈</h2><p>依題目標籤統計</p></div>
      <div class="topics">${tagRows}</div>

      <div class="section-head"><h2>使用方式</h2><p>三種節奏，按需要選</p></div>
      <div class="stats" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat"><b style="font-size:16px">① 按年份</b><span>整卷計時，模擬考試</span><small>每份 6–15 題，約 3 小時</small></div>
        <div class="stat"><b style="font-size:16px">② 按範疇</b><span>集中補弱項</span><small>力學／電磁／熱／光／近代／天體</small></div>
        <div class="stat"><b style="font-size:16px">③ 按難度</b><span>由淺入深</span><small>先 1–2 星，再攻 4–5 星</small></div>
      </div>`;

    el.querySelectorAll(".ycard").forEach((b) =>
      b.addEventListener("click", () => {
        S.f.years = new Set([b.dataset.year]);
        S.f.tags.clear();
        go("bank");
      })
    );
    const hr = $("#heroRandom");
    if (hr) hr.addEventListener("click", randomQuestion);
    updateGlobal();
  }

  /* ============ bank ============ */
  function chip(kind, value, label, count, on) {
    const cnt = count == null ? "" : `<em>${count}</em>`;
    return `<button class="chip${on ? " is-on" : ""}" type="button" data-f="${kind}" data-v="${value}" aria-pressed="${on}">${label}${cnt}</button>`;
  }
  function renderFilters() {
    const secCounts = {};
    const lvlCounts = {};
    ALL.forEach((q) => {
      secCounts[q.section] = (secCounts[q.section] || 0) + 1;
      lvlCounts[q.level] = (lvlCounts[q.level] || 0) + 1;
    });
    const yrs = YEARS.map((y) => chip("year", y, y, yearCount.get(y).total, S.f.years.has(String(y)))).join("");
    const tags = TAGS.map((t) => chip("tag", t, t, tagCount.get(t), S.f.tags.has(t))).join("");
    const secs = ["concept", "calc", "brief"]
      .filter((s) => secCounts[s])
      .map((s) => chip("section", s, SEC_LABEL[s], secCounts[s], S.f.sections.has(s)))
      .join("");
    const lvls = [1, 2, 3, 4, 5].map((l) => chip("level", l, `L${l}`, lvlCounts[l], S.f.levels.has(String(l)))).join("");
    const status = chip("status", "unmastered", "未掌握", null, S.f.status.has("unmastered")) + chip("status", "starred", "已收藏", null, S.f.status.has("starred"));

    $("#filters").innerHTML = `
      <div class="fgroup"><h4>年份</h4><div class="chips">${yrs}</div></div>
      <div class="fgroup"><h4>範疇</h4><div class="chips">${tags}</div></div>
      <div class="fgroup"><h4>題型</h4><div class="chips">${secs}</div></div>
      <div class="fgroup"><h4>難度</h4><div class="chips">${lvls}</div></div>
      <div class="fgroup"><h4>狀態</h4><div class="chips">${status}</div></div>
      <button class="btn btn--ghost" id="clearFilters" type="button">清除所有篩選</button>`;
  }

  function renderToolbar() {
    $("#toolbar").innerHTML = `
      <button class="btn btn--ghost only-mobile" id="filtersBtn" type="button" style="padding:6px 14px;font-size:13px" aria-expanded="false">篩選</button>
      <div class="count" id="listCount">顯示 <b>0</b> / ${total} 題</div>
      <button class="btn btn--ghost" id="randomBtn" type="button" style="padding:6px 14px;font-size:13px">隨機練習</button>
      <select id="sortSel" aria-label="排序方式">
        <option value="year">依年份</option>
        <option value="level">難度（高→低）</option>
        <option value="unmastered">未掌握優先</option>
      </select>`;
    $("#sortSel").value = S.sort;
    $("#sortSel").addEventListener("change", (e) => {
      S.sort = e.target.value;
      renderList();
    });
    $("#randomBtn").addEventListener("click", randomQuestion);
    const fb = $("#filtersBtn");
    if (fb)
      fb.addEventListener("click", () => {
        const f = $("#filters");
        const open = f.classList.toggle("is-open");
        fb.setAttribute("aria-expanded", String(open));
        fb.textContent = open ? "收起篩選" : "篩選";
      });
  }

  function filtered() {
    const kw = S.q.trim().toLowerCase();
    let out = ALL.filter((q) => {
      if (S.f.years.size && !S.f.years.has(String(q.year))) return false;
      if (S.f.tags.size && !q.tags.some((t) => S.f.tags.has(t))) return false;
      if (S.f.sections.size && !S.f.sections.has(q.section)) return false;
      if (S.f.levels.size && !S.f.levels.has(String(q.level))) return false;
      if (S.f.status.has("unmastered") && S.mastered.has(q.id)) return false;
      if (S.f.status.has("starred") && !S.stars.has(q.id)) return false;
      if (kw) {
        const hay = [q.year, q.title, q.question, q.answer, q.tags.join(" "), q.steps.join(" "), q.note]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
    const ord = (q) => (q.year * 100 + SEC_ORDER[q.section] * 30 + Number(q.num));
    if (S.sort === "level") out.sort((a, b) => b.level - a.level || ord(a) - ord(b));
    else if (S.sort === "unmastered")
      out.sort((a, b) => (S.mastered.has(a.id) ? 1 : 0) - (S.mastered.has(b.id) ? 1 : 0) || ord(a) - ord(b));
    else out.sort((a, b) => ord(a) - ord(b));
    return out;
  }

  function cardHTML(q) {
    const isM = S.mastered.has(q.id);
    const isS = S.stars.has(q.id);
    const fig = q.fig
      ? `<figure class="qcard__fig"><img src="assets/figs/${q.fig}" alt="題目附圖：${esc(q.title)}" data-act="zoom" loading="lazy"></figure>`
      : "";
    const long = q.question.replace(/<[^>]+>/g, "").length > 92;
    return `<article class="qcard" id="q-${q.id}" data-id="${q.id}">
      <div class="qcard__top">
        <div class="qcard__ids">
          <span class="badge-year">${q.year}</span>
          <span class="badge-no">${SEC_LABEL[q.section]} ${q.num}</span>
          ${lvlDots(q.level)}
        </div>
        <div class="qcard__acts">
          <button class="mini${isS ? " is-on" : ""}" type="button" data-act="star" aria-pressed="${isS}">${isS ? "★" : "☆"} 收藏</button>
          <button class="mini${isM ? " is-on" : ""}" type="button" data-act="master" aria-pressed="${isM}">${isM ? "✓ 已掌握" : "○ 標記掌握"}</button>
        </div>
      </div>
      <h3 class="qcard__title">${q.title}</h3>
      <div class="qcard__q">${q.question}</div>
      ${long ? '<button class="qcard__more" type="button" data-act="more">展開全文</button>' : ""}
      ${fig}
      <div class="qcard__foot">
        <div class="tags">${tagsHTML(q)}</div>
        <button class="btn-sol" type="button" data-act="toggle" aria-expanded="false">顯示解答</button>
      </div>
      <div class="sol" hidden>
        <div class="sol__ans"><b>答案</b><div>${q.answer}</div></div>
        <ol class="sol__steps">${q.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
        <div class="sol__note"><b>提示</b> ${q.note}</div>
      </div>
    </article>`;
  }

  function renderList() {
    const list = filtered();
    const box = $("#qlist");
    box.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : `<div class="empty"><b>沒有符合條件的題目</b>試試放寬篩選，或清除全部條件。</div>`;
    const cnt = $("#listCount");
    if (cnt) cnt.innerHTML = `顯示 <b>${list.length}</b> / ${total} 題`;
    list.forEach((q) => {
      const card = document.getElementById("q-" + q.id);
      if (card) renderMath(card.querySelector(".qcard__q"));
    });
    if (S.focus) {
      const id = S.focus;
      S.focus = null;
      focusCard(id);
    }
  }

  function focusCard(id) {
    const card = document.getElementById("q-" + id);
    if (!card) return;
    document.querySelectorAll(".qcard.is-focus").forEach((c) => c.classList.remove("is-focus"));
    card.classList.add("is-focus");
    openSolution(card, true);
    setTimeout(() => card.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function openSolution(card, force) {
    const sol = card.querySelector(".sol");
    const btn = card.querySelector('[data-act="toggle"]');
    const open = force === true ? true : sol.hidden;
    sol.hidden = !open;
    btn.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "收起解答 ▴" : "顯示解答";
    if (open && !sol.dataset.rendered) {
      renderMath(sol);
      sol.dataset.rendered = "1";
    }
  }

  function renderBank() {
    renderFilters();
    renderToolbar();
    renderList();
    updateGlobal();
  }

  /* ============ notes ============ */
  function renderNotes() {
    const N = D.notes;
    const topics = N.topics;
    S.topic = Math.min(S.topic, topics.length - 1);
    const t = topics[S.topic];

    const tabs = topics
      .map(
        (x, i) =>
          `<button class="tab${i === S.topic ? " is-on" : ""}" type="button" data-topic="${i}">${x.title}<span>${x.en}</span></button>`
      )
      .join("");

    const groups = t.groups
      .map(
        (g) => `<div class="gh"><h3>${g.h}</h3></div>
        <div class="fgrid">${g.items
          .map(
            (it) => `<div class="fcard"><h4>${it.name}</h4>
              <div class="eq">\\[${it.eq}\\]</div>
              <p>${it.note}</p></div>`
          )
          .join("")}</div>`
      )
      .join("");

    const tips = `<div class="gh"><h3>答題要點</h3></div><ul class="tips">${t.tips
      .map((x) => `<li>${x}</li>`)
      .join("")}</ul>`;

    const strategy = N.strategy
      .map(
        (s) => `<div class="gh"><h3>${s.h}</h3></div><ul class="tips">${s.items
          .map((x) => `<li>${x}</li>`)
          .join("")}</ul>`
      )
      .join("");

    const consts = `<table class="consts"><thead><tr><th>符號</th><th>數值</th><th>名稱</th></tr></thead><tbody>
      ${N.constants
        .map((c) => `<tr><td>\\(${c[0]}\\)</td><td>${c[1]}</td><td>${c[2]}</td></tr>`)
        .join("")}
      </tbody></table>`;

    $("#notes").innerHTML = `
      <div style="padding-top:26px">
        <div class="section-head" style="margin-top:0">
          <h2>複習筆記</h2><p>六大範疇的公式速查、答題要點與常數表</p>
        </div>
        <div class="tabs" role="tablist">${tabs}</div>
        <div class="note-intro">${t.intro}</div>
        ${groups}
        ${tips}
        <div class="section-head"><h2>應試策略</h2><p>時間分配、答題模板、常見失分點</p></div>
        ${strategy}
        <div class="section-head"><h2>常用常數</h2><p>計算時可直接取用</p></div>
        <div class="panel" style="padding:6px 18px">${consts}</div>
      </div>`;

    $("#notes").querySelectorAll(".tab").forEach((b) =>
      b.addEventListener("click", () => {
        S.topic = Number(b.dataset.topic);
        renderNotes();
        window.scrollTo({ top: 0, behavior: "smooth" });
      })
    );
    renderMath($("#notes"));
  }

  /* ============ progress ============ */
  function renderProgress() {
    const done = S.mastered.size;
    const p = pct(done, total);
    const c = 2 * Math.PI * 74;
    const off = c * (1 - p / 100);

    const yearRows = YEARS.map((y) => {
      const s = yearCount.get(y);
      return `<div class="prow"><b>${y}</b><div class="bar"><i style="width:${pct(s.mastered, s.total)}%"></i></div><span>${s.mastered}/${s.total}</span></div>`;
    }).join("");

    const tagRows = TAGS.map((t) => {
      const qs = ALL.filter((q) => q.tags.includes(t));
      const m = qs.filter((q) => S.mastered.has(q.id)).length;
      return `<div class="prow"><b>${t}</b><div class="bar"><i style="width:${pct(m, qs.length)}%"></i></div><span>${m}/${qs.length}</span></div>`;
    }).join("");

    $("#progress").innerHTML = `
      <div class="section-head" style="margin-top:26px"><h2>學習進度</h2><p>資料只保存在此瀏覽器</p></div>
      <div class="ring-card">
        <div class="ring">
          <svg width="180" height="180" viewBox="0 0 180 180" aria-hidden="true">
            <defs><linearGradient id="gradRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#2f4fd8"/><stop offset="1" stop-color="#7a5cf0"/>
            </linearGradient></defs>
            <circle class="ring__c" cx="90" cy="90" r="74"/>
            <circle class="ring__v" cx="90" cy="90" r="74" stroke-dasharray="${c}" stroke-dashoffset="${off}"/>
          </svg>
          <div class="ring__txt"><b>${p}%</b><span>已掌握</span></div>
        </div>
        <div>
          <div class="kpis">
            <div class="kpi"><b>${done}</b><span>已掌握</span></div>
            <div class="kpi"><b>${total - done}</b><span>待複習</span></div>
            <div class="kpi"><b>${S.stars.size}</b><span>已收藏</span></div>
          </div>
          <p style="color:var(--muted);font-size:13px;margin:14px 0 0">在題庫中按「標記掌握」即可累積進度；按「收藏」把難題留下來。</p>
          <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/bank">繼續刷題</a>
            <button class="btn btn--ghost" id="resetProgress" type="button">重設進度</button>
          </div>
        </div>
      </div>
      <div class="pgrid">
        <div class="panel"><h3>各年份</h3>${yearRows}</div>
        <div class="panel"><h3>各範疇</h3>${tagRows}</div>
      </div>`;

    const rp = $("#resetProgress");
    if (rp)
      rp.addEventListener("click", () => {
        if (!confirm("確定要清除所有「已掌握」與「收藏」記錄嗎？")) return;
        S.mastered.clear();
        S.stars.clear();
        store.set(K.mastered, []);
        store.set(K.stars, []);
        refreshMasteredCounts();
        renderProgress();
        updateGlobal();
      });
    updateGlobal();
  }

  /* ============ routing ============ */
  function go(view, params = {}) {
    const sp = new URLSearchParams(params).toString();
    location.hash = "#/" + view + (sp ? "?" + sp : "");
  }

  function route() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [name, qs] = raw.split("?");
    const view = ["overview", "bank", "notes", "progress"].includes(name) ? name : "overview";
    const params = new URLSearchParams(qs || "");
    if (params.has("year")) S.f.years = new Set([params.get("year")]);
    if (params.has("tag")) S.f.tags = new Set([params.get("tag")]);
    if (params.has("focus")) S.focus = params.get("focus");
    showView(view);
    updateNav();
    document.title =
      { overview: "高級組物理 · 2017–2026 真題複習", bank: "題庫 · 高級組物理", notes: "複習筆記 · 高級組物理", progress: "學習進度 · 高級組物理" }[view] || document.title;
    if (view === "overview") renderOverview();
    if (view === "bank") renderBank();
    if (view === "notes") renderNotes();
    if (view === "progress") renderProgress();
    if (!params.has("focus")) window.scrollTo({ top: 0, behavior: "auto" });
    updateGlobal();
  }

  function randomQuestion() {
    const pool = ALL.filter((q) => !S.mastered.has(q.id));
    const list = pool.length ? pool : ALL;
    const q = list[Math.floor(Math.random() * list.length)];
    S.focus = q.id;
    if (S.view !== "bank") {
      showView("bank");
      updateNav();
      renderBank();
    } else {
      renderList();
    }
  }

  /* ============ events ============ */
  function initEvents() {
    window.addEventListener("hashchange", route);

    const search = $("#search");
    search.addEventListener("input", (e) => {
      S.q = e.target.value;
      if (S.view !== "bank") {
        showView("bank");
        updateNav();
        renderBank();
      } else renderList();
    });
    search.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        search.value = "";
        S.q = "";
        renderList();
        search.blur();
      }
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select";
      if (e.key === "/" && !typing) {
        e.preventDefault();
        search.focus();
      }
      if (e.key === "Escape") closeZoom();
    });

    $("#filters").addEventListener("click", (e) => {
      const clear = e.target.closest("#clearFilters");
      if (clear) {
        Object.values(S.f).forEach((s) => s.clear());
        renderFilters();
        renderList();
        return;
      }
      const chipEl = e.target.closest(".chip");
      if (!chipEl) return;
      const kind = chipEl.dataset.f;
      const v = chipEl.dataset.v;
      let set;
      if (kind === "year") set = S.f.years;
      else if (kind === "tag") set = S.f.tags;
      else if (kind === "section") set = S.f.sections;
      else if (kind === "level") set = S.f.levels;
      else if (kind === "status") set = S.f.status;
      if (!set) return;
      if (set.has(v)) set.delete(v);
      else set.add(v);
      chipEl.classList.toggle("is-on", set.has(v));
      chipEl.setAttribute("aria-pressed", String(set.has(v)));
      renderList();
    });

    $("#qlist").addEventListener("click", (e) => {
      const img = e.target.closest('[data-act="zoom"]');
      if (img) {
        const z = $("#zoom");
        z.querySelector("img").src = img.src;
        z.hidden = false;
        document.body.style.overflow = "hidden";
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const card = btn.closest(".qcard");
      if (!card) return;
      const q = byId.get(card.dataset.id);
      if (!q) return;
      const act = btn.dataset.act;
      if (act === "toggle") openSolution(card);
      else if (act === "more") {
        const open = card.classList.toggle("is-open-q");
        btn.textContent = open ? "收起" : "展開全文";
      } else if (act === "master") {
        if (S.mastered.has(q.id)) S.mastered.delete(q.id);
        else S.mastered.add(q.id);
        store.set(K.mastered, [...S.mastered]);
        refreshMasteredCounts();
        const on = S.mastered.has(q.id);
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? "✓ 已掌握" : "○ 標記掌握";
        updateGlobal();
        if (S.view === "overview") renderOverview();
        if (S.view === "progress") renderProgress();
      } else if (act === "star") {
        if (S.stars.has(q.id)) S.stars.delete(q.id);
        else S.stars.add(q.id);
        store.set(K.stars, [...S.stars]);
        const on = S.stars.has(q.id);
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? "★ 收藏" : "☆ 收藏";
        if (S.view === "progress") renderProgress();
        if (S.view === "overview") renderOverview();
      } else if (act === "tag") {
        S.f.tags = new Set([btn.dataset.tag]);
        S.f.years.clear();
        if (S.view !== "bank") {
          showView("bank");
          updateNav();
          renderBank();
        } else {
          renderFilters();
          renderList();
        }
      }
    });

    const zoom = $("#zoom");
    zoom.addEventListener("click", (e) => {
      if (e.target === zoom || e.target.closest("button")) closeZoom();
    });

    const themeBtn = $("#theme");
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      themeBtn.textContent = next === "dark" ? "☀" : "☾";
      store.set(K.theme, next);
    });
  }

  function closeZoom() {
    const z = $("#zoom");
    if (!z.hidden) {
      z.hidden = true;
      document.body.style.overflow = "";
    }
  }

  /* ============ boot ============ */
  function boot() {
    const saved = store.get(K.theme, "light");
    document.documentElement.dataset.theme = saved;
    const themeBtn = $("#theme");
    if (themeBtn) themeBtn.textContent = saved === "dark" ? "☀" : "☾";
    refreshMasteredCounts();
    initEvents();
    if (!location.hash) history.replaceState(null, "", "#/overview");
    route();
    updateGlobal();
  }

  boot();
})();
