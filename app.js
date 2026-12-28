(() => {
  const cfg = window.SITE_CONFIG || {
    contactEmail: "rahul.shashidhar.tech@gmail.com",
    leadWebhookUrl: "",
  };

  const SOURCE_USERS = [
    { id: 1, label: "1 · Ana" },
    { id: 2, label: "2 · Ben" },
    { id: 3, label: "3 · Cleo" },
  ];

  const SOURCE_ORDERS = [
    { uid: 1, label: "1 · $20" },
    { uid: 2, label: "2 · $35" },
    { uid: 4, label: "4 · $60" },
  ];

  const JOIN_EXAMPLES = {
    inner: {
      useCase: "Use case: Verified paid orders with active users",
      bridgeTag: "MATCH ONLY",
      rowCount: "2 ROWS",
      userStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-dropped", badge: "DROP" },
      ],
      orderStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-dropped", badge: "DROP" },
      ],
      code: `SELECT u.id, u.name, o.user_id, o.amount
FROM users u
INNER JOIN orders o ON u.id = o.user_id;`,
      columns: ["u.id", "u.name", "o.user_id", "o.amount"],
      rows: [
        { cls: "res-match", cells: ["1", "Ana", "1", "$20"] },
        { cls: "res-match", cells: ["2", "Ben", "2", "$35"] },
      ],
      dropNote: "Unmatched left (3·Cleo) and orphan order (4·$60) are dropped.",
    },
    left: {
      useCase: "Use case: Full customer master table even with 0 orders",
      bridgeTag: "ALL LEFT + NULL",
      rowCount: "3 ROWS",
      userStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-kept", badge: "KEPT" },
      ],
      orderStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-dropped", badge: "DROP" },
      ],
      code: `SELECT u.id, u.name, o.user_id, o.amount
FROM users u
LEFT JOIN orders o ON u.id = o.user_id;`,
      columns: ["u.id", "u.name", "o.user_id", "o.amount"],
      rows: [
        { cls: "res-match", cells: ["1", "Ana", "1", "$20"] },
        { cls: "res-match", cells: ["2", "Ben", "2", "$35"] },
        { cls: "res-amber", cells: ["3", "Cleo", null, null] },
      ],
      dropNote: "Cleo stays with NULL order columns; orphan order (4·$60) is dropped.",
    },
    anti: {
      useCase: "Use case: Isolate churned users & missing incremental keys",
      bridgeTag: "UNMATCHED LEFT",
      rowCount: "1 ROW",
      userStates: [
        { state: "is-dropped", badge: "EXCLUDED" },
        { state: "is-dropped", badge: "EXCLUDED" },
        { state: "is-kept", badge: "ISOLATED" },
      ],
      orderStates: [
        { state: "is-dropped", badge: "FILTERED" },
        { state: "is-dropped", badge: "FILTERED" },
        { state: "is-dropped", badge: "DROP" },
      ],
      code: `SELECT u.id, u.name
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.user_id IS NULL;`,
      columns: ["u.id", "u.name", "o.user_id (filter)"],
      rows: [{ cls: "res-amber", cells: ["3", "Cleo", null] }],
      dropNote: "Matches 1 & 2 are filtered out by WHERE o.user_id IS NULL, keeping only Cleo.",
    },
    right: {
      useCase: "Use case: Audit orphan transactions missing user keys",
      bridgeTag: "ALL RIGHT + NULL",
      rowCount: "3 ROWS",
      userStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-dropped", badge: "DROP" },
      ],
      orderStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-kept-purple", badge: "KEPT" },
      ],
      code: `SELECT u.id, u.name, o.user_id, o.amount
FROM users u
RIGHT JOIN orders o ON u.id = o.user_id;`,
      columns: ["u.id", "u.name", "o.user_id", "o.amount"],
      rows: [
        { cls: "res-match", cells: ["1", "Ana", "1", "$20"] },
        { cls: "res-match", cells: ["2", "Ben", "2", "$35"] },
        { cls: "res-purple", cells: [null, null, "4", "$60"] },
      ],
      dropNote: "Every order stays: order 4 ($60) is exposed with NULL user fields.",
    },
    full: {
      useCase: "Use case: Bronze-to-Silver audit keeping zero dropped rows",
      bridgeTag: "ZERO DROPS",
      rowCount: "4 ROWS",
      userStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-kept", badge: "KEPT" },
      ],
      orderStates: [
        { state: "is-match", badge: "MATCH" },
        { state: "is-match", badge: "MATCH" },
        { state: "is-kept-purple", badge: "KEPT" },
      ],
      code: `SELECT u.id, u.name, o.user_id, o.amount
FROM users u
FULL OUTER JOIN orders o ON u.id = o.user_id;`,
      columns: ["u.id", "u.name", "o.user_id", "o.amount"],
      rows: [
        { cls: "res-match", cells: ["1", "Ana", "1", "$20"] },
        { cls: "res-match", cells: ["2", "Ben", "2", "$35"] },
        { cls: "res-amber", cells: ["3", "Cleo", null, null] },
        { cls: "res-purple", cells: [null, null, "4", "$60"] },
      ],
      dropNote: "Preserves both unmatched users (Cleo -> NULL) and orphan orders (NULL <- $60).",
    },
    pyspark: {
      useCase: "Use case: Native Spark DataFrame left_anti join (production ETL)",
      bridgeTag: "SPARK LEFT_ANTI",
      rowCount: "1 ROW",
      userStates: [
        { state: "is-dropped", badge: "EXCLUDED" },
        { state: "is-dropped", badge: "EXCLUDED" },
        { state: "is-kept", badge: "ISOLATED" },
      ],
      orderStates: [
        { state: "is-dropped", badge: "FILTERED" },
        { state: "is-dropped", badge: "FILTERED" },
        { state: "is-dropped", badge: "DROP" },
      ],
      code: `missing_users_df = users_df.join(
    orders_df,
    users_df.id == orders_df.user_id,
    "left_anti",
)`,
      columns: ["id", "name"],
      rows: [{ cls: "res-amber", cells: ["3", "Cleo"] }],
      dropNote: "Spark 'left_anti' keeps only unmatched left keys without adding right columns.",
    },
  };

  async function postOptionalWebhook(payload) {
    if (!cfg.leadWebhookUrl) return false;
    try {
      const res = await fetch(cfg.leadWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function copyText(text, btn, defaultLabel) {
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied ✓";
      setTimeout(() => {
        btn.textContent = defaultLabel;
      }, 1800);
    } catch {
      btn.textContent = "Select & Copy";
    }
  }

  // Day 2 SQL & PySpark Tabs + Visual Input/Output Tables
  const tabBtns = document.querySelectorAll(".tab-btn");
  const pgUseCase = document.getElementById("pg-usecase");
  const pgCode = document.getElementById("pg-code");
  const pgUsersRows = document.getElementById("pg-users-rows");
  const pgOrdersRows = document.getElementById("pg-orders-rows");
  const pgBridgeTag = document.getElementById("pg-bridge-tag");
  const pgRowCount = document.getElementById("pg-row-count");
  const pgResultHead = document.getElementById("pg-result-head");
  const pgResultBody = document.getElementById("pg-result-body");
  const pgDropNote = document.getElementById("pg-drop-note");
  const copySqlBtn = document.getElementById("copy-sql-btn");

  function renderMiniRows(container, sourceRows, states) {
    if (!container) return;
    container.replaceChildren(
      ...sourceRows.map((item, idx) => {
        const st = states[idx];
        const rowEl = document.createElement("div");
        rowEl.className = `mini-row ${st.state}`;
        const val = document.createElement("span");
        val.className = "row-val";
        val.textContent = item.label;
        const badge = document.createElement("span");
        badge.className = "row-badge";
        badge.textContent = st.badge;
        rowEl.append(val, badge);
        return rowEl;
      }),
    );
  }

  function renderResultTable(spec) {
    if (!pgResultHead || !pgResultBody) return;
    const trHead = document.createElement("tr");
    spec.columns.forEach((col) => {
      const th = document.createElement("th");
      th.textContent = col;
      trHead.appendChild(th);
    });
    pgResultHead.replaceChildren(trHead);

    pgResultBody.replaceChildren(
      ...spec.rows.map((r) => {
        const tr = document.createElement("tr");
        tr.className = r.cls;
        r.cells.forEach((cell) => {
          const td = document.createElement("td");
          if (cell === null) {
            const nullPill = document.createElement("span");
            nullPill.className = "null-pill";
            nullPill.textContent = "NULL";
            td.appendChild(nullPill);
          } else {
            td.textContent = cell;
          }
          tr.appendChild(td);
        });
        return tr;
      }),
    );
  }

  function applyJoinView(joinKey) {
    const spec = JOIN_EXAMPLES[joinKey];
    if (!spec) return;
    pgUseCase.textContent = spec.useCase;
    pgCode.textContent = spec.code;
    if (pgBridgeTag) pgBridgeTag.textContent = spec.bridgeTag;
    if (pgRowCount) pgRowCount.textContent = spec.rowCount;
    if (pgDropNote) pgDropNote.textContent = spec.dropNote;
    renderMiniRows(pgUsersRows, SOURCE_USERS, spec.userStates);
    renderMiniRows(pgOrdersRows, SOURCE_ORDERS, spec.orderStates);
    renderResultTable(spec);
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const joinKey = btn.dataset.join;
      if (!JOIN_EXAMPLES[joinKey]) return;
      tabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyJoinView(joinKey);
    });
  });

  applyJoinView("inner");

  if (copySqlBtn) {
    copySqlBtn.addEventListener("click", () => {
      copyText(pgCode.textContent || "", copySqlBtn, "Copy Code");
    });
  }

  // Hero Starter Pack Lead Magnet Form
  const leadForm = document.getElementById("lead-magnet-form");
  const leadStatus = document.getElementById("lead-form-status");
  const unlockedPanel = document.getElementById("starter-unlocked");
  const copyRoadmapBtn = document.getElementById("copy-roadmap-btn");

  if (leadForm) {
    leadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("lead-name").value.trim();
      const email = document.getElementById("lead-email").value.trim();
      const stage = document.getElementById("lead-stage").value;

      if (!name || !email || !email.includes("@") || !stage) {
        leadStatus.textContent = "Enter your name, a valid email, and current stage to unlock.";
        return;
      }

      leadStatus.textContent = "";
      const record = {
        type: "starter_pack",
        name,
        email,
        stage,
        submittedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem("rl_starter_lead", JSON.stringify(record));
      } catch {
        // Ignore storage restrictions
      }
      await postOptionalWebhook(record);

      // Prefill Advising form smoothly for seamless transition
      const advName = document.getElementById("adv-name");
      const advEmail = document.getElementById("adv-email");
      if (advName && !advName.value) advName.value = name;
      if (advEmail && !advEmail.value) advEmail.value = email;

      unlockedPanel.hidden = false;
      unlockedPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  if (copyRoadmapBtn) {
    const roadmapText = [
      "2026 Data Engineering Roadmap (@rahul.lakehouse)",
      "1. SQL Foundations — Joins (INNER, LEFT, LEFT ANTI, RIGHT, FULL), CTEs, Window Functions",
      "2. Python + APIs + Parquet — requests, pandas, boto3",
      "3. Cloud Storage — Amazon S3 partitioning & IAM",
      "4. PySpark & DataFrames — Narrow vs Shuffle ops",
      "5. Orchestration — Apache Airflow / Step Functions",
      "6. Medallion Lakehouse — Bronze -> Silver -> Gold (Delta Lake / Databricks)",
    ].join("\n");
    copyRoadmapBtn.addEventListener("click", () => {
      copyText(roadmapText, copyRoadmapBtn, "Copy 7-Step Roadmap");
    });
  }

  // Track Card Selection -> Advising Form Select Sync
  const trackCards = document.querySelectorAll(".track-card");
  const advTrackSelect = document.getElementById("adv-track");

  trackCards.forEach((card) => {
    card.addEventListener("click", () => {
      trackCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      if (advTrackSelect && card.dataset.track) {
        advTrackSelect.value = card.dataset.track;
      }
    });
  });

  // 1:1 Career Advising Lead Form
  const advForm = document.getElementById("advising-form");
  const advStatus = document.getElementById("adv-form-status");
  const advResult = document.getElementById("advising-result");
  const advSummaryNote = document.getElementById("advising-summary-note");
  const advMailtoBtn = document.getElementById("adv-mailto-btn");
  const advCopyBtn = document.getElementById("adv-copy-btn");
  let latestBrief = "";

  if (advForm) {
    advForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("adv-name").value.trim();
      const email = document.getElementById("adv-email").value.trim();
      const exp = document.getElementById("adv-exp").value;
      const track = document.getElementById("adv-track").value;
      const links = document.getElementById("adv-links").value.trim() || "Not provided";
      const blocker = document.getElementById("adv-blocker").value.trim();

      if (!name || !email || !email.includes("@") || !blocker) {
        advStatus.textContent = "Please fill in your name, valid email, and current blocker.";
        return;
      }

      advStatus.textContent = "";
      latestBrief = [
        `1:1 Data Engineering Career Advising Request (@rahul.lakehouse)`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Experience: ${exp}`,
        `Session Track: ${track}`,
        `GitHub / LinkedIn: ${links}`,
        `Main Blocker: ${blocker}`,
      ].join("\n");

      const sentWebhook = await postOptionalWebhook({
        type: "career_advising",
        name,
        email,
        exp,
        track,
        links,
        blocker,
        submittedAt: new Date().toISOString(),
      });

      const subject = encodeURIComponent(`[1:1 DE Advising] ${track} — ${name}`);
      const body = encodeURIComponent(latestBrief);
      advMailtoBtn.href = `mailto:${cfg.contactEmail}?subject=${subject}&body=${body}`;

      advSummaryNote.textContent = sentWebhook
        ? `Submitted directly and prepared below. You can also send via email or DM @rahul.lakehouse on Instagram:`
        : `Brief prepared for ${name}. Click below to send via Email or copy and DM @rahul.lakehouse directly:`;

      advResult.hidden = false;
      advResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  if (advCopyBtn) {
    advCopyBtn.addEventListener("click", () => {
      copyText(latestBrief, advCopyBtn, "Copy Brief for IG DM");
    });
  }
})();
