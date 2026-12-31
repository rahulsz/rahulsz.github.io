(() => {
  const cfg = window.SITE_CONFIG || {
    contactEmail: "rahul.shashidhar.tech@gmail.com",
    leadWebhookUrl: "",
  };

  const SOURCE_USERS = [
    { id: "1", name: "Ana" },
    { id: "2", name: "Ben" },
    { id: "3", name: "Cleo" },
  ];

  const SOURCE_ORDERS = [
    { uid: "1", amount: "$20" },
    { uid: "2", amount: "$35" },
    { uid: "4", amount: "$60" },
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
      beamMode: "inner",
      tip: "Interview tip: Use INNER JOIN when reporting verified metrics like paid revenue from active accounts.",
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
      beamMode: "left",
      tip: "Interview tip: Filter orders in the ON clause (not WHERE) if you only want to match recent orders without dropping users.",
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
      beamMode: "anti",
      tip: "Senior SQL tip: Prefer LEFT ANTI (WHERE o.user_id IS NULL) over NOT IN (subquery), which silently returns 0 rows if any NULL exists.",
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
      beamMode: "right",
      tip: "DE audit tip: Most pipelines swap table order and use LEFT JOIN for readability, reserving RIGHT JOIN for quick orphan key checks.",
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
      beamMode: "full",
      tip: "Bronze -> Silver tip: Pair FULL OUTER JOIN with COALESCE(u.id, o.user_id) during source-to-target reconciliation.",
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
      beamMode: "anti",
      tip: "PySpark tip: 'left_anti' short-circuits duplicate right-side keys and runs cleaner than manually writing filter(col('right_id').isNull()).",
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
  const tabBtns = document.querySelectorAll("[data-join]");
  const pgUseCase = document.getElementById("pg-usecase");
  const pgCode = document.getElementById("pg-code");
  const pgUsersRows = document.getElementById("pg-users-rows");
  const pgOrdersRows = document.getElementById("pg-orders-rows");
  const pgBridgeTag = document.getElementById("pg-bridge-tag");
  const pgBridgeTagMobile = document.getElementById("pg-bridge-tag-mobile");
  const pgBeamsSvg = document.getElementById("pg-beams-svg");
  const pgTip = document.getElementById("pg-tip");
  const pgRowCount = document.getElementById("pg-row-count");
  const pgResultHead = document.getElementById("pg-result-head");
  const pgResultBody = document.getElementById("pg-result-body");
  const pgDropNote = document.getElementById("pg-drop-note");
  const copySqlBtn = document.getElementById("copy-sql-btn");

  function renderInputRows(tbody, cols, states) {
    if (!tbody) return;
    tbody.replaceChildren(
      ...cols.map((rowData, idx) => {
        const st = states[idx];
        const tr = document.createElement("tr");
        tr.className = st.state;

        const td1 = document.createElement("td");
        td1.textContent = rowData.c1;
        const td2 = document.createElement("td");
        td2.textContent = rowData.c2;
        const td3 = document.createElement("td");
        td3.className = "col-status";

        const badge = document.createElement("span");
        badge.className = "row-badge";
        badge.textContent = st.badge;
        td3.appendChild(badge);

        tr.append(td1, td2, td3);
        return tr;
      }),
    );
  }

  function renderBeams(mode) {
    if (!pgBeamsSvg) return;
    const isAnti = mode === "anti";
    const row12Stroke = isAnti ? "#EF4444" : "#22C55E";
    const row12Opacity = isAnti ? 0.35 : 0.95;

    let row3Markup = `<line x1="6" y1="98" x2="154" y2="98" stroke="#475569" stroke-width="2" stroke-dasharray="4 6" opacity="0.45" />`;
    if (mode === "left" || isAnti) {
      row3Markup = `
        <line x1="6" y1="98" x2="54" y2="98" stroke="#F59E0B" stroke-width="2.5" stroke-dasharray="4 4" />
        <rect x="54" y="86" width="52" height="24" rx="6" fill="#451A03" stroke="#F59E0B" stroke-width="1.5" />
        <text x="80" y="102" text-anchor="middle" fill="#FDE047" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">NULL</text>
        <line x1="106" y1="98" x2="154" y2="98" stroke="#EF4444" stroke-width="2" stroke-dasharray="4 6" opacity="0.35" />
      `;
    } else if (mode === "right") {
      row3Markup = `
        <line x1="6" y1="98" x2="54" y2="98" stroke="#EF4444" stroke-width="2" stroke-dasharray="4 6" opacity="0.35" />
        <rect x="54" y="86" width="52" height="24" rx="6" fill="#2E1065" stroke="#C084FC" stroke-width="1.5" />
        <text x="80" y="102" text-anchor="middle" fill="#E9D5FF" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">NULL</text>
        <line x1="106" y1="98" x2="154" y2="98" stroke="#C084FC" stroke-width="2.5" stroke-dasharray="4 4" />
      `;
    } else if (mode === "full") {
      row3Markup = `
        <line x1="6" y1="88" x2="52" y2="88" stroke="#F59E0B" stroke-width="2.5" stroke-dasharray="4 4" />
        <rect x="52" y="76" width="46" height="20" rx="5" fill="#451A03" stroke="#F59E0B" stroke-width="1.4" />
        <text x="75" y="90" text-anchor="middle" fill="#FDE047" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">NULL</text>
        <line x1="108" y1="108" x2="154" y2="108" stroke="#C084FC" stroke-width="2.5" stroke-dasharray="4 4" />
        <rect x="62" y="98" width="46" height="20" rx="5" fill="#2E1065" stroke="#C084FC" stroke-width="1.4" />
        <text x="85" y="112" text-anchor="middle" fill="#E9D5FF" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">NULL</text>
      `;
    }

    pgBeamsSvg.innerHTML = `
      <line x1="6" y1="22" x2="154" y2="22" stroke="${row12Stroke}" stroke-width="3" stroke-dasharray="6 5" opacity="${row12Opacity}" />
      ${isAnti ? "" : '<circle cx="80" cy="22" r="4.5" fill="#4ADE80" />'}
      <line x1="6" y1="60" x2="154" y2="60" stroke="${row12Stroke}" stroke-width="3" stroke-dasharray="6 5" opacity="${row12Opacity}" />
      ${isAnti ? "" : '<circle cx="80" cy="60" r="4.5" fill="#4ADE80" />'}
      ${row3Markup}
    `;
  }

  function renderMatrixTable(headEl, bodyEl, cols, rows) {
    if (!headEl || !bodyEl) return;
    const trHead = document.createElement("tr");
    cols.forEach((col) => {
      const th = document.createElement("th");
      th.textContent = col;
      trHead.appendChild(th);
    });
    headEl.replaceChildren(trHead);

    bodyEl.replaceChildren(
      ...rows.map((r) => {
        const tr = document.createElement("tr");
        tr.className = r.cls;
        r.cells.forEach((val) => {
          const td = document.createElement("td");
          if (val === null) {
            const nullPill = document.createElement("span");
            nullPill.className = "null-pill";
            nullPill.textContent = "NULL";
            td.appendChild(nullPill);
          } else {
            td.textContent = val;
          }
          tr.appendChild(td);
        });
        return tr;
      }),
    );
  }

  function renderResultTable(spec) {
    renderMatrixTable(pgResultHead, pgResultBody, spec.columns, spec.rows);
  }

  function applyJoinView(joinKey) {
    const spec = JOIN_EXAMPLES[joinKey];
    if (!spec) return;
    pgUseCase.textContent = spec.useCase;
    pgCode.textContent = spec.code;
    if (pgBridgeTag) pgBridgeTag.textContent = spec.bridgeTag;
    if (pgBridgeTagMobile) pgBridgeTagMobile.textContent = spec.bridgeTag;
    if (pgRowCount) pgRowCount.textContent = spec.rowCount;
    if (pgDropNote) pgDropNote.textContent = spec.dropNote;
    if (pgTip) pgTip.textContent = spec.tip || "";
    renderInputRows(
      pgUsersRows,
      SOURCE_USERS.map((u) => ({ c1: u.id, c2: u.name })),
      spec.userStates,
    );
    renderInputRows(
      pgOrdersRows,
      SOURCE_ORDERS.map((o) => ({ c1: o.uid, c2: o.amount })),
      spec.orderStates,
    );
    renderBeams(spec.beamMode);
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

  // Day 3: DELETE vs TRUNCATE vs DROP Workbench
  const D3_STAGE_ROWS = [
    { c1: "1", c2: "Ana" },
    { c1: "2", c2: "Ben" },
    { c1: "3", c2: "Cleo" },
    { c1: "4", c2: "Dan" },
  ];

  const D3_MODES = {
    delete: {
      bridge: "DML · LOGGED",
      afterCount: "3 rows left",
      schemaPill: "SCHEMA KEPT ✓",
      schemaClass: "row-count-pill",
      useCase: "DE Use Case: Surgically remove bad rows with ROLLBACK safety",
      code: `DELETE FROM orders_stage
WHERE id = 2;

-- Recoverable before commit:
ROLLBACK;`,
      tip: "Interview tip: DELETE writes row-level undo logs, making it slower on huge tables but recoverable with ROLLBACK.",
      beforeStates: [
        { state: "is-match", badge: "KEEP" },
        { state: "is-dropped", badge: "TARGET" },
        { state: "is-match", badge: "KEEP" },
        { state: "is-match", badge: "KEEP" },
      ],
      afterRows: [
        { c1: "1", c2: "Ana", state: "is-match", badge: "KEPT" },
        { c1: "3", c2: "Cleo", state: "is-match", badge: "KEPT" },
        { c1: "4", c2: "Dan", state: "is-match", badge: "KEPT" },
      ],
      afterShell: null,
      resultLabel: "EXECUTION FACTS",
      resultCols: ["Property", "DELETE Behavior"],
      resultRows: [
        { cls: "res-match", cells: ["Type", "DML (Row-by-Row)"] },
        { cls: "res-match", cells: ["WHERE Clause", "YES (Filters id = 2)"] },
        { cls: "res-match", cells: ["Schema Kept?", "YES (Columns stay)"] },
        { cls: "res-match", cells: ["ROLLBACK?", "YES (From Tx Log)"] },
      ],
      note: "Only row (2 · Ben) is removed; remaining 3 rows and table schema stay untouched.",
    },
    truncate: {
      bridge: "DDL · INSTANT",
      afterCount: "0 rows · empty",
      schemaPill: "SCHEMA KEPT ✓",
      schemaClass: "row-count-pill pill-warn",
      useCase: "DE Use Case: Fast wipe of daily Bronze/Silver staging tables before reload",
      code: `TRUNCATE TABLE orders_stage;

-- Fast batch reload ready:
INSERT INTO orders_stage ...;`,
      tip: "Staging tip: TRUNCATE deallocates data pages in milliseconds instead of logging every row deletion.",
      beforeStates: [
        { state: "is-dropped", badge: "WIPE" },
        { state: "is-dropped", badge: "WIPE" },
        { state: "is-dropped", badge: "WIPE" },
        { state: "is-dropped", badge: "WIPE" },
      ],
      afterRows: null,
      afterShell: {
        destroyed: false,
        title: "0 Rows Left",
        sub: "Empty Schema Intact ✓ Columns & constraints ready for INSERT.",
      },
      resultLabel: "EXECUTION FACTS",
      resultCols: ["Property", "TRUNCATE Behavior"],
      resultRows: [
        { cls: "res-match", cells: ["Type", "DDL (Page Wipe)"] },
        { cls: "res-amber", cells: ["WHERE Clause", "NO (Wipes all rows)"] },
        { cls: "res-match", cells: ["Schema Kept?", "YES (Empty shell stays)"] },
        { cls: "res-amber", cells: ["Identity/Auto-Inc", "Resets in most SQL engines"] },
      ],
      note: "All rows are wiped cleanly while orders_stage definition, indexes, and permissions stay ready.",
    },
    drop: {
      bridge: "DDL · DESTROYED",
      afterCount: "NO TABLE",
      schemaPill: "SCHEMA GONE ✕",
      schemaClass: "row-count-pill pill-danger",
      useCase: "DE Use Case: Retire deprecated temporary or legacy tables permanently",
      code: `DROP TABLE orders_stage;

-- Query fails until recreated:
-- Table does not exist`,
      tip: "Safety tip: Check downstream BI views, Databricks/Glue Catalog references, and Airflow DAGs before running DROP.",
      beforeStates: [
        { state: "is-dropped", badge: "GONE" },
        { state: "is-dropped", badge: "GONE" },
        { state: "is-dropped", badge: "GONE" },
        { state: "is-dropped", badge: "GONE" },
      ],
      afterRows: null,
      afterShell: {
        destroyed: true,
        title: "ERROR: No Such Table",
        sub: "Data + schema + grants deleted. Re-run CREATE TABLE required.",
      },
      resultLabel: "EXECUTION FACTS",
      resultCols: ["Property", "DROP Behavior"],
      resultRows: [
        { cls: "res-purple", cells: ["Type", "DDL (Destructive)"] },
        { cls: "res-purple", cells: ["WHERE Clause", "N/A (Whole table)"] },
        { cls: "res-purple", cells: ["Schema Kept?", "NO (Definition deleted)"] },
        { cls: "res-purple", cells: ["To Use Again", "Must run CREATE TABLE"] },
      ],
      note: "Removes both data pages and table metadata from the database catalog.",
    },
    compare: {
      bridge: "3-WAY MATRIX",
      afterCount: "3 Outcomes",
      schemaPill: "SAVE THIS RULE",
      schemaClass: "row-count-pill pill-warn",
      useCase: "Production decision rule: DELETE = rows · TRUNCATE = wipe · DROP = destroy",
      code: `-- 1. Surgical row fix:
DELETE FROM orders_stage WHERE id = 2;
-- 2. Staging table reload:
TRUNCATE TABLE orders_stage;
-- 3. Decommission legacy table:
DROP TABLE orders_stage;`,
      tip: "Interview golden rule: Always clarify whether ROLLBACK and WHERE filtering are needed (DELETE) vs full staging reload (TRUNCATE).",
      beforeStates: [
        { state: "is-match", badge: "KEEP" },
        { state: "is-dropped", badge: "DEL" },
        { state: "is-match", badge: "KEEP" },
        { state: "is-match", badge: "KEEP" },
      ],
      afterRows: [
        { c1: "1", c2: "Ana", state: "is-match", badge: "DEL✓" },
        { c1: "-", c2: "Empty", state: "is-kept", badge: "TRUNC" },
        { c1: "×", c2: "Gone", state: "is-dropped", badge: "DROP" },
      ],
      afterShell: null,
      resultLabel: "SIDE-BY-SIDE COMPARISON",
      resultCols: ["Rule", "DELETE", "TRUNCATE", "DROP"],
      resultRows: [
        { cls: "res-match", cells: ["Type", "DML", "DDL", "DDL"] },
        { cls: "res-match", cells: ["WHERE?", "YES", "NO", "N/A"] },
        { cls: "res-amber", cells: ["Speed", "Row-by-row", "Instant", "Instant"] },
        { cls: "res-purple", cells: ["Schema?", "Kept", "Kept", "Gone"] },
      ],
      note: "Bookmark Day 3: Never run DROP or TRUNCATE when you only meant a filtered DELETE.",
    },
  };

  const d3TabBtns = document.querySelectorAll("[data-d3]");
  const d3BeforeRows = document.getElementById("d3-before-rows");
  const d3AfterTable = document.getElementById("d3-after-table");
  const d3AfterRows = document.getElementById("d3-after-rows");
  const d3AfterShell = document.getElementById("d3-after-shell");
  const d3BridgeTag = document.getElementById("d3-bridge-tag");
  const d3BridgeMobile = document.getElementById("d3-bridge-tag-mobile");
  const d3AfterCount = document.getElementById("d3-after-count");
  const d3UseCase = document.getElementById("d3-usecase");
  const d3Code = document.getElementById("d3-code");
  const d3Tip = document.getElementById("d3-tip");
  const d3ResultLabel = document.getElementById("d3-result-label");
  const d3SchemaPill = document.getElementById("d3-schema-pill");
  const d3ResultHead = document.getElementById("d3-result-head");
  const d3ResultBody = document.getElementById("d3-result-body");
  const d3DropNote = document.getElementById("d3-drop-note");
  const d3CopyBtn = document.getElementById("d3-copy-btn");

  function applyDay3View(key) {
    const spec = D3_MODES[key];
    if (!spec || !d3Code) return;

    if (d3BridgeTag) d3BridgeTag.textContent = spec.bridge;
    if (d3BridgeMobile) d3BridgeMobile.textContent = spec.bridge;
    if (d3AfterCount) d3AfterCount.textContent = spec.afterCount;
    if (d3UseCase) d3UseCase.textContent = spec.useCase;
    d3Code.textContent = spec.code;
    if (d3Tip) d3Tip.textContent = spec.tip;
    if (d3ResultLabel) d3ResultLabel.textContent = spec.resultLabel;
    if (d3SchemaPill) {
      d3SchemaPill.textContent = spec.schemaPill;
      d3SchemaPill.className = spec.schemaClass;
    }
    if (d3DropNote) d3DropNote.textContent = spec.note;

    renderInputRows(d3BeforeRows, D3_STAGE_ROWS, spec.beforeStates);

    if (spec.afterRows && d3AfterTable && d3AfterRows && d3AfterShell) {
      d3AfterTable.hidden = false;
      d3AfterShell.hidden = true;
      renderInputRows(
        d3AfterRows,
        spec.afterRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
        spec.afterRows.map((r) => ({ state: r.state, badge: r.badge })),
      );
    } else if (spec.afterShell && d3AfterTable && d3AfterShell) {
      d3AfterTable.hidden = true;
      d3AfterShell.hidden = false;
      d3AfterShell.className = `d3-empty-state${spec.afterShell.destroyed ? " is-destroyed" : ""}`;
      d3AfterShell.innerHTML = "";
      const titleEl = document.createElement("strong");
      titleEl.textContent = spec.afterShell.title;
      const brEl = document.createElement("br");
      const subEl = document.createElement("span");
      subEl.textContent = spec.afterShell.sub;
      d3AfterShell.append(titleEl, brEl, subEl);
    }

    renderMatrixTable(d3ResultHead, d3ResultBody, spec.resultCols, spec.resultRows);
  }

  d3TabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.d3;
      if (!D3_MODES[k]) return;
      d3TabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyDay3View(k);
    });
  });

  if (d3TabBtns.length > 0) {
    applyDay3View("delete");
  }

  if (d3CopyBtn && d3Code) {
    d3CopyBtn.addEventListener("click", () => {
      copyText(d3Code.textContent || "", d3CopyBtn, "Copy Code");
    });
  }

  // Day 4: WHERE vs HAVING Execution Order Workbench
  const D4_RAW_ROWS = [
    { c1: "1", c2: "IN" },
    { c1: "2", c2: "UK" },
    { c1: "3", c2: "IN" },
    { c1: "4", c2: "CA" },
    { c1: "5", c2: "IN" },
    { c1: "6", c2: "IN" },
  ];

  const D4_MODES = {
    where: {
      bridge: "BEFORE GROUP BY",
      leftTitle: "RAW ROWS",
      leftKey: "6 rows",
      leftCols: ["id", "cty"],
      leftStates: [
        { state: "is-match", badge: "PASS" },
        { state: "is-dropped", badge: "DROP" },
        { state: "is-match", badge: "PASS" },
        { state: "is-dropped", badge: "DROP" },
        { state: "is-match", badge: "PASS" },
        { state: "is-match", badge: "PASS" },
      ],
      rightTitle: "CLEAN ROWS",
      rightKey: "4 passed",
      rightCols: ["cty", "val"],
      rightRows: [
        { c1: "IN", c2: "$20", state: "is-match", badge: "KEEP" },
        { c1: "IN", c2: "$45", state: "is-match", badge: "KEEP" },
        { c1: "IN", c2: "$50", state: "is-match", badge: "KEEP" },
        { c1: "IN", c2: "$30", state: "is-match", badge: "KEEP" },
      ],
      perfPill: "99% LESS SCAN",
      perfClass: "row-count-pill",
      useCase: "Production rule: Filter row columns in WHERE BEFORE grouping",
      code: `SELECT country, COUNT(*) AS orders
FROM orders
WHERE country = 'IN'
GROUP BY country;`,
      tip: "Partition pruning tip: In Parquet/Delta/Athena, WHERE country = 'IN' skips irrelevant partition folders before reading a single byte.",
      resultLabel: "GATE 1 FACTS",
      resultCols: ["Property", "WHERE Behavior"],
      resultRows: [
        { cls: "res-match", cells: ["Runs When", "BEFORE GROUP BY"] },
        { cls: "res-match", cells: ["Scope", "Individual Rows"] },
        { cls: "res-match", cells: ["Scan Speed", "80K rows (0.3s)"] },
        { cls: "res-match", cells: ["Aggregates?", "NO (No SUM/COUNT)"] },
      ],
      note: "UK & CA rows drop immediately before memory buckets or shuffles form.",
    },
    having: {
      bridge: "AFTER GROUP BY",
      leftTitle: "GROUP BUCKETS",
      leftKey: "3 groups",
      leftCols: ["cty", "cnt"],
      leftRows: [
        { c1: "IN", c2: "8", state: "is-match", badge: ">5✓" },
        { c1: "CA", c2: "4", state: "is-dropped", badge: "<=5" },
        { c1: "UK", c2: "2", state: "is-dropped", badge: "<=5" },
      ],
      rightTitle: "OUTPUT",
      rightKey: "1 bucket",
      rightCols: ["cty", "sum"],
      rightRows: [{ c1: "IN", c2: "$390", state: "is-match", badge: "KEPT" }],
      perfPill: "TOTALS ONLY ✓",
      perfClass: "row-count-pill pill-warn",
      useCase: "DE Use Case: Filter aggregated bucket totals AFTER GROUP BY completes",
      code: `SELECT country, COUNT(*) AS orders
FROM orders
GROUP BY country
HAVING COUNT(*) > 5;`,
      tip: "Interview catch: HAVING cannot filter ungrouped raw columns efficiently — and non-aggregated columns inside HAVING fail strict SQL engines.",
      resultLabel: "GATE 2 FACTS",
      resultCols: ["Property", "HAVING Behavior"],
      resultRows: [
        { cls: "res-amber", cells: ["Runs When", "AFTER GROUP BY"] },
        { cls: "res-amber", cells: ["Scope", "Grouped Totals"] },
        { cls: "res-amber", cells: ["Use Case", "COUNT(*), SUM > N"] },
        { cls: "res-match", cells: ["Best Pair", "WHERE first -> HAVING"] },
      ],
      note: "Buckets CA (4) & UK (2) fail HAVING COUNT(*) > 5; only IN (8) returns.",
    },
    compare: {
      bridge: "FAST vs SLOW",
      leftTitle: "BAD (HAVING)",
      leftKey: "100M rows",
      leftCols: ["step", "rows"],
      leftRows: [
        { c1: "GROUP", c2: "100M", state: "is-dropped", badge: "SLOW" },
        { c1: "TIME", c2: "14.2s", state: "is-dropped", badge: "CPU!" },
        { c1: "KEEP", c2: "80K", state: "is-kept", badge: "LATE" },
      ],
      rightTitle: "FIX (WHERE)",
      rightKey: "80K rows",
      rightCols: ["step", "rows"],
      rightRows: [
        { c1: "WHERE", c2: "80K", state: "is-match", badge: "CUT" },
        { c1: "TIME", c2: "0.3s", state: "is-match", badge: "47×✓" },
        { c1: "GROUP", c2: "TINY", state: "is-match", badge: "FAST" },
      ],
      perfPill: "SAVE THIS RULE",
      perfClass: "row-count-pill pill-warn",
      useCase: "Execution order: FROM -> WHERE (Rows) -> GROUP BY -> HAVING (Buckets)",
      code: `-- Fast Production Pattern:
SELECT country, COUNT(*) AS orders
FROM orders
WHERE country = 'IN'      -- Gate 1: raw rows
GROUP BY country
HAVING COUNT(*) > 5;      -- Gate 2: group totals`,
      tip: "Golden rule: Push every row-level filter into WHERE and save HAVING strictly for aggregates like COUNT(*) > 5.",
      resultLabel: "WHERE vs HAVING",
      resultCols: ["Rule", "WHERE", "HAVING"],
      resultRows: [
        { cls: "res-match", cells: ["When", "Before GROUP", "After GROUP"] },
        { cls: "res-match", cells: ["Filters", "Raw Rows", "Group Totals"] },
        { cls: "res-amber", cells: ["Speed", "80K (0.3s)", "100M (14.2s)"] },
        { cls: "res-purple", cells: ["Agg Fn?", "NO", "YES"] },
      ],
      note: "Combining WHERE + HAVING gives clean business logic AND 99% lower scan cost.",
    },
  };

  const d4TabBtns = document.querySelectorAll("[data-d4]");
  const d4Bridge = document.getElementById("d4-bridge-tag");
  const d4BridgeMobile = document.getElementById("d4-bridge-tag-mobile");
  const d4LeftTitle = document.getElementById("d4-left-title");
  const d4LeftKey = document.getElementById("d4-left-key");
  const d4LeftHead = document.getElementById("d4-left-head");
  const d4LeftRows = document.getElementById("d4-left-rows");
  const d4RightTitle = document.getElementById("d4-right-title");
  const d4RightKey = document.getElementById("d4-right-key");
  const d4RightHead = document.getElementById("d4-right-head");
  const d4RightRows = document.getElementById("d4-right-rows");
  const d4UseCase = document.getElementById("d4-usecase");
  const d4Code = document.getElementById("d4-code");
  const d4Tip = document.getElementById("d4-tip");
  const d4ResultLabel = document.getElementById("d4-result-label");
  const d4PerfPill = document.getElementById("d4-perf-pill");
  const d4ResultHead = document.getElementById("d4-result-head");
  const d4ResultBody = document.getElementById("d4-result-body");
  const d4DropNote = document.getElementById("d4-drop-note");
  const d4CopyBtn = document.getElementById("d4-copy-btn");

  function setMiniHead(headEl, colNames) {
    if (!headEl) return;
    const tr = document.createElement("tr");
    [...colNames, "state"].forEach((name, idx) => {
      const th = document.createElement("th");
      if (idx === 2) th.className = "col-status";
      th.textContent = name;
      tr.appendChild(th);
    });
    headEl.replaceChildren(tr);
  }

  function applyDay4View(key) {
    const spec = D4_MODES[key];
    if (!spec || !d4Code) return;

    if (d4Bridge) d4Bridge.textContent = spec.bridge;
    if (d4BridgeMobile) d4BridgeMobile.textContent = spec.bridge;
    if (d4LeftTitle) d4LeftTitle.textContent = spec.leftTitle;
    if (d4LeftKey) d4LeftKey.textContent = spec.leftKey;
    if (d4RightTitle) d4RightTitle.textContent = spec.rightTitle;
    if (d4RightKey) d4RightKey.textContent = spec.rightKey;
    if (d4UseCase) d4UseCase.textContent = spec.useCase;
    d4Code.textContent = spec.code;
    if (d4Tip) d4Tip.textContent = spec.tip;
    if (d4ResultLabel) d4ResultLabel.textContent = spec.resultLabel;
    if (d4PerfPill) {
      d4PerfPill.textContent = spec.perfPill;
      d4PerfPill.className = spec.perfClass;
    }
    if (d4DropNote) d4DropNote.textContent = spec.note;

    setMiniHead(d4LeftHead, spec.leftCols);
    if (spec.leftRows) {
      renderInputRows(
        d4LeftRows,
        spec.leftRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
        spec.leftRows.map((r) => ({ state: r.state, badge: r.badge })),
      );
    } else {
      renderInputRows(d4LeftRows, D4_RAW_ROWS, spec.leftStates);
    }

    setMiniHead(d4RightHead, spec.rightCols);
    renderInputRows(
      d4RightRows,
      spec.rightRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
      spec.rightRows.map((r) => ({ state: r.state, badge: r.badge })),
    );

    renderMatrixTable(d4ResultHead, d4ResultBody, spec.resultCols, spec.resultRows);
  }

  d4TabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.d4;
      if (!D4_MODES[k]) return;
      d4TabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyDay4View(k);
    });
  });

  if (d4TabBtns.length > 0) {
    applyDay4View("where");
  }

  if (d4CopyBtn && d4Code) {
    d4CopyBtn.addEventListener("click", () => {
      copyText(d4Code.textContent || "", d4CopyBtn, "Copy Code");
    });
  }

  // Day 5: 4 Core Python Libraries for Data Engineers Workbench
  const D5_MODES = {
    requests: {
      bridge: "PAGINATED API → JSON",
      leftTitle: "REST API",
      leftKey: "GET /orders",
      leftCols: ["endpoint", "items"],
      leftRows: [
        { c1: "page=1", c2: "100 rows", state: "is-match", badge: "200 OK" },
        { c1: "page=2", c2: "100 rows", state: "is-match", badge: "200 OK" },
        { c1: "cursor", c2: "null", state: "is-match", badge: "EOF" },
      ],
      rightTitle: "RAW JSON",
      rightKey: "Bronze /landing",
      rightCols: ["artifact", "rows"],
      rightRows: [
        { c1: "orders_p1.json", c2: "100", state: "is-kept-purple", badge: "SAVED" },
        { c1: "orders_p2.json", c2: "100", state: "is-kept-purple", badge: "SAVED" },
        { c1: "landing_done", c2: "200", state: "is-match", badge: "DONE" },
      ],
      perfPill: "2 JSON FILES",
      perfClass: "row-count-pill",
      useCase: "Use case: Pull paginated SaaS, Stripe & REST endpoints into raw Bronze JSON",
      code: `import json, requests

page = 1
while True:
    data = requests.get(
        "https://api.store.io/orders",
        params={"page": page, "limit": 100},
        timeout=15,
    ).json()
    if not data["items"]:
        break
    open(f"orders_p{page}.json", "w").write(json.dumps(data["items"]))
    if not data.get("next_cursor"):
        break
    page += 1`,
      tip: "Production tip: Always set timeout= and raise_for_status() on API calls so hung SaaS endpoints never freeze your DAG.",
      resultLabel: "1. REQUESTS RESULT",
      resultCols: ["API Call", "Landing Output"],
      resultRows: [
        { cls: "res-match", cells: ["GET /orders?page=1", "orders_p1.json (200 OK)"] },
        { cls: "res-match", cells: ["GET /orders?page=2", "orders_p2.json (200 OK)"] },
        { cls: "res-match", cells: ["next_cursor = None", "200 Raw Records Ready"] },
      ],
      note: "Replace 50 unused libraries with clean cursor/page loops writing raw immutable JSON.",
    },
    pandas: {
      bridge: "CSV → TYPED PARQUET",
      leftTitle: "CSV EXTRACT",
      leftKey: "orders.csv",
      leftCols: ["row", "price"],
      leftRows: [
        { c1: "1 · Ana", c2: "$20", state: "is-match", badge: "VALID" },
        { c1: "2 · Ben", c2: "NULL", state: "is-dropped", badge: "DROPPED" },
        { c1: "3 · Cleo", c2: "$45", state: "is-match", badge: "VALID" },
      ],
      rightTitle: "PARQUET OUT",
      rightKey: "clean.parquet",
      rightCols: ["row", "dtype"],
      rightRows: [
        { c1: "1 · Ana", c2: "20.00", state: "is-kept-purple", badge: "TYPED" },
        { c1: "NULL row", c2: "filtered", state: "is-dropped", badge: "BLOCKED" },
        { c1: "3 · Cleo", c2: "45.00", state: "is-kept-purple", badge: "TYPED" },
      ],
      perfPill: "2 CLEAN ROWS",
      perfClass: "row-count-pill pill-warn",
      useCase: "Use case: Inspect <1 GB extracts locally and catch NULL price bugs before cloud load",
      code: `import pandas as pd

df = pd.read_csv("orders.csv")
# Notice row 2 (Ben) has broken NULL price!
clean_df = df.dropna(subset=["price"]).copy()
clean_df["price"] = clean_df["price"].astype("float64")
clean_df.to_parquet("clean.parquet", index=False)`,
      tip: "Schema guard: Export CSVs to typed Parquet locally before uploading — downstream Athena/Redshift queries stay 5-10x faster.",
      resultLabel: "2. PANDAS RESULT",
      resultCols: ["CSV Input", "Parquet Output"],
      resultRows: [
        { cls: "res-match", cells: ["1 · Ana · \"$20\"", "float64: 20.00 (KEEP)"] },
        { cls: "res-amber", cells: ["2 · Ben · NULL", "DROPPED (NULL Price)"] },
        { cls: "res-match", cells: ["3 · Cleo · \"$45\"", "float64: 45.00 (KEEP)"] },
      ],
      note: "Row 2 (NULL price) is blocked cleanly; only schema-valid rows serialize to Parquet.",
    },
    boto3: {
      bridge: "SDK → S3 + GLUE",
      leftTitle: "PYTHON SDK",
      leftKey: "boto3.client",
      leftCols: ["sdk_call", "status"],
      leftRows: [
        { c1: "clean.parquet", c2: "12 MB", state: "is-match", badge: "UPLOADED" },
        { c1: "s3://bronze/", c2: "put", state: "is-match", badge: "EVENT" },
        { c1: "start_job_run", c2: "glue", state: "is-match", badge: "FIRED" },
      ],
      rightTitle: "AWS CLOUD",
      rightKey: "S3 + Triggers",
      rightCols: ["service", "state"],
      rightRows: [
        { c1: "S3 Bronze", c2: "stored", state: "is-kept-purple", badge: "STORED" },
        { c1: "AWS Lambda", c2: "event", state: "is-kept-purple", badge: "INVOKED" },
        { c1: "Glue ETL", c2: "silver", state: "is-match", badge: "RUNNING" },
      ],
      perfPill: "3 AWS ACTIONS",
      perfClass: "row-count-pill",
      useCase: "Use case: Zero-click S3 Parquet landing + event-driven Glue & Lambda orchestration",
      code: `import boto3

s3 = boto3.client("s3")
s3.upload_file("clean.parquet", "lake-bronze", "orders.parquet")

glue = boto3.client("glue")
glue.start_job_run(
    JobName="silver_orders_etl",
    Arguments={"--source": "s3://lake-bronze/orders.parquet"},
)`,
      tip: "AWS automation tip: Pair S3 PutObject events with Lambda schema validators or Airflow operators — never upload datasets manually.",
      resultLabel: "3. BOTO3 RESULT",
      resultCols: ["Boto3 Call", "Cloud Event"],
      resultRows: [
        { cls: "res-match", cells: ["s3.upload_file(...)", "s3://bronze/orders.parquet"] },
        { cls: "res-match", cells: ["ObjectCreated:Put", "Lambda Validator Invoked"] },
        { cls: "res-match", cells: ["glue.start_job_run()", "Silver ETL Started (0 Manual)"] },
      ],
      note: "Boto3 turns local validated files into automated S3 → Lambda → Glue pipelines.",
    },
    pyspark: {
      bridge: "1 NODE OOM → CLUSTER",
      leftTitle: "50 GB INPUT",
      leftKey: "Parquet Parts",
      leftCols: ["slice", "size"],
      leftRows: [
        { c1: "Part 1", c2: "15 GB", state: "is-match", badge: "SPLIT" },
        { c1: "Part 2", c2: "15 GB", state: "is-match", badge: "SPLIT" },
        { c1: "Part 3", c2: "20 GB", state: "is-match", badge: "SPLIT" },
      ],
      rightTitle: "SPARK CLUSTER",
      rightKey: "3 Nodes",
      rightCols: ["executor", "time"],
      rightRows: [
        { c1: "Worker 1", c2: "1.2s", state: "is-match", badge: "DONE ✓" },
        { c1: "Worker 2", c2: "1.2s", state: "is-match", badge: "DONE ✓" },
        { c1: "Worker 3", c2: "1.4s", state: "is-match", badge: "DONE ✓" },
      ],
      perfPill: "3 WORKERS · 0 OOM",
      perfClass: "row-count-pill",
      useCase: "Use case: Scale Pandas DataFrame transforms to TBs on Databricks & AWS Glue",
      code: `from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("scale-gold").getOrCreate()
df = spark.read.parquet("s3://lake-bronze/orders/*.parquet")
(
    df.filter(df.price.isNotNull())
      .repartition(8, "country")
      .write.mode("overwrite").parquet("s3://lake-gold/orders/")
)`,
      tip: "Rule of thumb: Use Pandas under ~1 GB for quick local inspection; switch to PySpark the moment data grows beyond a single node's RAM.",
      resultLabel: "4. PYSPARK RESULT",
      resultCols: ["Partition Slice", "Worker Output"],
      resultRows: [
        { cls: "res-match", cells: ["Part 0..7 (15 GB)", "Worker 1 → Gold Parquet ✓"] },
        { cls: "res-match", cells: ["Part 8..15 (15 GB)", "Worker 2 → Gold Parquet ✓"] },
        { cls: "res-match", cells: ["Part 16..23 (20 GB)", "Worker 3 → 50M Rows ✓"] },
      ],
      note: "Single-node Pandas hits MemoryError at 50 GB; PySpark splits cleanly across parallel workers.",
    },
  };

  const d5TabBtns = document.querySelectorAll("[data-d5]");
  const d5Bridge = document.getElementById("d5-bridge-tag");
  const d5BridgeMobile = document.getElementById("d5-bridge-tag-mobile");
  const d5LeftTitle = document.getElementById("d5-left-title");
  const d5LeftKey = document.getElementById("d5-left-key");
  const d5LeftHead = document.getElementById("d5-left-head");
  const d5LeftRows = document.getElementById("d5-left-rows");
  const d5RightTitle = document.getElementById("d5-right-title");
  const d5RightKey = document.getElementById("d5-right-key");
  const d5RightHead = document.getElementById("d5-right-head");
  const d5RightRows = document.getElementById("d5-right-rows");
  const d5UseCase = document.getElementById("d5-usecase");
  const d5Code = document.getElementById("d5-code");
  const d5Tip = document.getElementById("d5-tip");
  const d5ResultLabel = document.getElementById("d5-result-label");
  const d5PerfPill = document.getElementById("d5-perf-pill");
  const d5ResultHead = document.getElementById("d5-result-head");
  const d5ResultBody = document.getElementById("d5-result-body");
  const d5DropNote = document.getElementById("d5-drop-note");
  const d5CopyBtn = document.getElementById("d5-copy-btn");

  function applyDay5View(key) {
    const spec = D5_MODES[key];
    if (!spec || !d5Code) return;

    if (d5Bridge) d5Bridge.textContent = spec.bridge;
    if (d5BridgeMobile) d5BridgeMobile.textContent = spec.bridge;
    if (d5LeftTitle) d5LeftTitle.textContent = spec.leftTitle;
    if (d5LeftKey) d5LeftKey.textContent = spec.leftKey;
    if (d5RightTitle) d5RightTitle.textContent = spec.rightTitle;
    if (d5RightKey) d5RightKey.textContent = spec.rightKey;
    if (d5UseCase) d5UseCase.textContent = spec.useCase;
    d5Code.textContent = spec.code;
    if (d5Tip) d5Tip.textContent = spec.tip;
    if (d5ResultLabel) d5ResultLabel.textContent = spec.resultLabel;
    if (d5PerfPill) {
      d5PerfPill.textContent = spec.perfPill;
      d5PerfPill.className = spec.perfClass;
    }
    if (d5DropNote) d5DropNote.textContent = spec.note;

    setMiniHead(d5LeftHead, spec.leftCols);
    renderInputRows(
      d5LeftRows,
      spec.leftRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
      spec.leftRows.map((r) => ({ state: r.state, badge: r.badge })),
    );

    setMiniHead(d5RightHead, spec.rightCols);
    renderInputRows(
      d5RightRows,
      spec.rightRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
      spec.rightRows.map((r) => ({ state: r.state, badge: r.badge })),
    );

    renderMatrixTable(d5ResultHead, d5ResultBody, spec.resultCols, spec.resultRows);
  }

  d5TabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.d5;
      if (!D5_MODES[k]) return;
      d5TabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyDay5View(k);
    });
  });

  if (d5TabBtns.length > 0) {
    applyDay5View("requests");
  }

  if (d5CopyBtn && d5Code) {
    d5CopyBtn.addEventListener("click", () => {
      copyText(d5Code.textContent || "", d5CopyBtn, "Copy Python");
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
