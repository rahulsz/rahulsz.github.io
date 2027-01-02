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
      leftKey: "/orders",
      leftCols: ["page", "cnt"],
      leftRows: [
        { c1: "p=1", c2: "100", state: "is-match", badge: "200" },
        { c1: "p=2", c2: "100", state: "is-match", badge: "200" },
        { c1: "eof", c2: "null", state: "is-match", badge: "END" },
      ],
      rightTitle: "RAW JSON",
      rightKey: "/bronze",
      rightCols: ["file", "cnt"],
      rightRows: [
        { c1: "p1.json", c2: "100", state: "is-kept-purple", badge: "SAVE" },
        { c1: "p2.json", c2: "100", state: "is-kept-purple", badge: "SAVE" },
        { c1: "total", c2: "200", state: "is-match", badge: "DONE" },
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
      leftCols: ["row", "val"],
      leftRows: [
        { c1: "1 Ana", c2: "$20", state: "is-match", badge: "OK" },
        { c1: "2 Ben", c2: "NULL", state: "is-dropped", badge: "DROP" },
        { c1: "3 Cleo", c2: "$45", state: "is-match", badge: "OK" },
      ],
      rightTitle: "PARQUET",
      rightKey: ".parquet",
      rightCols: ["row", "type"],
      rightRows: [
        { c1: "1 Ana", c2: "20.0", state: "is-kept-purple", badge: "KEEP" },
        { c1: "NULL", c2: "drop", state: "is-dropped", badge: "SKIP" },
        { c1: "3 Cleo", c2: "45.0", state: "is-kept-purple", badge: "KEEP" },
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
      leftTitle: "BOTO3 SDK",
      leftKey: "local",
      leftCols: ["call", "arg"],
      leftRows: [
        { c1: "upload", c2: "12MB", state: "is-match", badge: "PUSH" },
        { c1: "s3://", c2: "put", state: "is-match", badge: "FIRE" },
        { c1: "glue()", c2: "job", state: "is-match", badge: "RUN" },
      ],
      rightTitle: "AWS CLOUD",
      rightKey: "S3+Glue",
      rightCols: ["svc", "act"],
      rightRows: [
        { c1: "S3", c2: "saved", state: "is-kept-purple", badge: "OK" },
        { c1: "Lambda", c2: "check", state: "is-kept-purple", badge: "OK" },
        { c1: "Glue", c2: "etl", state: "is-match", badge: "RUN" },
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
      leftTitle: "50 GB",
      leftKey: "3 Parts",
      leftCols: ["slice", "size"],
      leftRows: [
        { c1: "Part 1", c2: "15GB", state: "is-match", badge: "SPLIT" },
        { c1: "Part 2", c2: "15GB", state: "is-match", badge: "SPLIT" },
        { c1: "Part 3", c2: "20GB", state: "is-match", badge: "SPLIT" },
      ],
      rightTitle: "SPARK",
      rightKey: "3 Nodes",
      rightCols: ["node", "sec"],
      rightRows: [
        { c1: "Node 1", c2: "1.2s", state: "is-match", badge: "DONE" },
        { c1: "Node 2", c2: "1.2s", state: "is-match", badge: "DONE" },
        { c1: "Node 3", c2: "1.4s", state: "is-match", badge: "DONE" },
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

  // Day 6: PySpark Partition & Wide Shuffle Workbench
  const D6_MODES = {
    narrow: {
      bridge: "0 MB SHUFFLE",
      leftTitle: "PARTS",
      leftKey: "3 slices",
      leftCols: ["part", "size"],
      leftRows: [
        { c1: "Part 0", c2: "128M", state: "is-match", badge: "LOCAL" },
        { c1: "Part 1", c2: "128M", state: "is-match", badge: "LOCAL" },
        { c1: "Part 2", c2: "128M", state: "is-match", badge: "LOCAL" },
      ],
      rightTitle: "NODES",
      rightKey: "Parallel",
      rightCols: ["node", "sec"],
      rightRows: [
        { c1: "W1", c2: "0.4s", state: "is-match", badge: "0 MB" },
        { c1: "W2", c2: "0.4s", state: "is-match", badge: "0 MB" },
        { c1: "W3", c2: "0.4s", state: "is-match", badge: "0 MB" },
      ],
      perfPill: "ZERO SHUFFLE",
      perfClass: "row-count-pill",
      useCase: "Narrow ops: filter() & select() keep every partition inside its own worker",
      code: `df.filter(col("amt") > 0) \\
  .select("order_id", "amt") \\
  .withColumn("usd", round(col("amt"), 2))`,
      tip: "Execution rule: Narrow transformations pipeline inside one task per partition — zero disk spill and zero network serialization.",
      resultLabel: "1. NARROW OPS TRACE",
      resultCols: ["Partition Stage", "Network & Disk Impact"],
      resultRows: [
        { cls: "res-match", cells: ["Part 0 -> filter()", "Worker 1 · 0 KB Shuffle ✓"] },
        { cls: "res-match", cells: ["Part 1 -> select()", "Worker 2 · 0 KB Shuffle ✓"] },
        { cls: "res-match", cells: ["Part 2 -> withColumn()", "Worker 3 · Linear Scale ✓"] },
      ],
      note: "P0, P1, and P2 process rows strictly inside local worker memory.",
    },
    shuffle: {
      bridge: "WIDE KEY SHUFFLE",
      leftTitle: "GROUP",
      leftKey: "skewed",
      leftCols: ["key", "rows"],
      leftRows: [
        { c1: "NULL", c2: "8.2M", state: "is-dropped", badge: "SKEW" },
        { c1: "IN", c2: "420K", state: "is-kept", badge: "MOVE" },
        { c1: "US", c2: "310K", state: "is-kept", badge: "MOVE" },
      ],
      rightTitle: "NODES",
      rightKey: "Network",
      rightCols: ["node", "rows"],
      rightRows: [
        { c1: "W1", c2: "8.2M", state: "is-dropped", badge: "OOM!" },
        { c1: "W2", c2: "420K", state: "is-kept", badge: "WAIT" },
        { c1: "W3", c2: "310K", state: "is-kept", badge: "WAIT" },
      ],
      perfPill: "DISK SPILL + OOM",
      perfClass: "row-count-pill pill-danger",
      useCase: "Wide shuffle: groupBy() & join() move identical keys across executors",
      code: `# Triggers expensive Spark exchange across network:
orders_df.groupBy("customer_id") \\
  .agg(sum("amt").alias("total"))
# If customer_id has 8M NULLs -> Worker 1 hits OOM!`,
      tip: "Debug tip: Check the Spark UI SQL/Stages tab for high 'Shuffle Write' and 99th-percentile task time far exceeding median task time.",
      resultLabel: "2. WIDE SHUFFLE TRACE",
      resultCols: ["Spark Stage Metric", "Cluster Consequence"],
      resultRows: [
        { cls: "res-amber", cells: ["Network Shuffle Write", "All workers serialize & hash keys"] },
        { cls: "res-purple", cells: ["Skewed Key (NULL = 8.2M)", "1 Executor stalls on Spill to Disk"] },
        { cls: "res-amber", cells: ["Memory Overflow", "ExecutorLostFailure / Spark OOM"] },
      ],
      note: "Filter NULLs early or enable AQE skew handling before wide groupBy/join stages.",
    },
    broadcast: {
      bridge: "BROADCAST < 10MB",
      leftTitle: "FACT",
      leftKey: "stays put",
      leftCols: ["part", "node"],
      leftRows: [
        { c1: "Fact 0", c2: "W1", state: "is-match", badge: "KEEP" },
        { c1: "Fact 1", c2: "W2", state: "is-match", badge: "KEEP" },
        { c1: "Fact 2", c2: "W3", state: "is-match", badge: "KEEP" },
      ],
      rightTitle: "DIM 5M",
      rightKey: "copied",
      rightCols: ["dest", "ram"],
      rightRows: [
        { c1: "d->W1", c2: "5MB", state: "is-kept-purple", badge: "COPY" },
        { c1: "d->W2", c2: "5MB", state: "is-kept-purple", badge: "COPY" },
        { c1: "d->W3", c2: "5MB", state: "is-kept-purple", badge: "COPY" },
      ],
      perfPill: "NO FACT SHUFFLE",
      perfClass: "row-count-pill",
      useCase: "Fix large joins: broadcast() copies small lookup dims instead of moving 100 GB facts",
      code: `from pyspark.sql.functions import broadcast

fact_df.join(
    broadcast(dim_customers_df),
    on="customer_id",
    how="left",
)`,
      tip: "Tuning tip: Databricks & Spark auto-broadcast under 10 MB, but large Delta/computed DataFrames often need explicit broadcast(dim) hints.",
      resultLabel: "3. BROADCAST JOIN TRACE",
      resultCols: ["Table Role", "Physical Execution"],
      resultRows: [
        { cls: "res-match", cells: ["100 GB Fact Table", "0 Bytes shuffled across workers ✓"] },
        { cls: "res-purple", cells: ["5 MB Lookup Dimension", "Broadcasted to each Executor RAM ✓"] },
        { cls: "res-match", cells: ["BroadcastHashJoin", "Skips SortMergeJoin shuffle step"] },
      ],
      note: "Only broadcast lookup tables that fit comfortably inside executor memory.",
    },
    write: {
      bridge: "COALESCE vs REPART",
      leftTitle: "BEFORE",
      leftKey: "tiny files",
      leftCols: ["files", "avg"],
      leftRows: [
        { c1: "10K", c2: "24KB", state: "is-dropped", badge: "SLOW" },
        { c1: "LIST", c2: "high", state: "is-dropped", badge: "COST" },
        { c1: "Skew", c2: "odd", state: "is-kept", badge: "FIX" },
      ],
      rightTitle: "AFTER",
      rightKey: "Parquet",
      rightCols: ["mode", "out"],
      rightRows: [
        { c1: "coal()", c2: "16", state: "is-match", badge: "0 MB" },
        { c1: "rep()", c2: "16", state: "is-kept-purple", badge: "EVEN" },
        { c1: "Scan", c2: "256M", state: "is-match", badge: "FAST" },
      ],
      perfPill: "CLEAN PARQUET",
      perfClass: "row-count-pill",
      useCase: "Write hygiene: coalesce() reduces files with zero shuffle; repartition() rebalances even skew",
      code: `# Shrink 10,000 tiny files WITHOUT full shuffle:
df.coalesce(16).write.mode("overwrite").parquet("s3://gold/")

# Or rebalance skewed partitions cleanly across cluster:
df.repartition(16, "order_date").write.parquet("s3://gold/")`,
      tip: "Rule of thumb: Always use coalesce(N) to scale down partition count before S3 writes unless severe skew requires repartition(N, col).",
      resultLabel: "4. PARQUET WRITE TRACE",
      resultCols: ["Method", "When to Use"],
      resultRows: [
        { cls: "res-match", cells: ["df.coalesce(16)", "Merge adjacent parts · Zero shuffle ✓"] },
        { cls: "res-purple", cells: ["df.repartition(16)", "Full shuffle · Evenly sized Parquet ✓"] },
        { cls: "res-match", cells: ["Never 10,000 tiny files", "Protects Athena & Spark metadata reads"] },
      ],
      note: "Prevent the Small File Problem cleanly before committing Parquet to S3 or Delta Lake.",
    },
  };

  const d6TabBtns = document.querySelectorAll("[data-d6]");
  const d6Bridge = document.getElementById("d6-bridge-tag");
  const d6BridgeMobile = document.getElementById("d6-bridge-tag-mobile");
  const d6LeftTitle = document.getElementById("d6-left-title");
  const d6LeftKey = document.getElementById("d6-left-key");
  const d6LeftHead = document.getElementById("d6-left-head");
  const d6LeftRows = document.getElementById("d6-left-rows");
  const d6RightTitle = document.getElementById("d6-right-title");
  const d6RightKey = document.getElementById("d6-right-key");
  const d6RightHead = document.getElementById("d6-right-head");
  const d6RightRows = document.getElementById("d6-right-rows");
  const d6UseCase = document.getElementById("d6-usecase");
  const d6Code = document.getElementById("d6-code");
  const d6Tip = document.getElementById("d6-tip");
  const d6ResultLabel = document.getElementById("d6-result-label");
  const d6PerfPill = document.getElementById("d6-perf-pill");
  const d6ResultHead = document.getElementById("d6-result-head");
  const d6ResultBody = document.getElementById("d6-result-body");
  const d6DropNote = document.getElementById("d6-drop-note");
  const d6CopyBtn = document.getElementById("d6-copy-btn");

  function applyDay6View(key) {
    const spec = D6_MODES[key];
    if (!spec || !d6Code) return;

    if (d6Bridge) d6Bridge.textContent = spec.bridge;
    if (d6BridgeMobile) d6BridgeMobile.textContent = spec.bridge;
    if (d6LeftTitle) d6LeftTitle.textContent = spec.leftTitle;
    if (d6LeftKey) d6LeftKey.textContent = spec.leftKey;
    if (d6RightTitle) d6RightTitle.textContent = spec.rightTitle;
    if (d6RightKey) d6RightKey.textContent = spec.rightKey;
    if (d6UseCase) d6UseCase.textContent = spec.useCase;
    d6Code.textContent = spec.code;
    if (d6Tip) d6Tip.textContent = spec.tip;
    if (d6ResultLabel) d6ResultLabel.textContent = spec.resultLabel;
    if (d6PerfPill) {
      d6PerfPill.textContent = spec.perfPill;
      d6PerfPill.className = spec.perfClass;
    }
    if (d6DropNote) d6DropNote.textContent = spec.note;

    setMiniHead(d6LeftHead, spec.leftCols);
    renderInputRows(
      d6LeftRows,
      spec.leftRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
      spec.leftRows.map((r) => ({ state: r.state, badge: r.badge })),
    );

    setMiniHead(d6RightHead, spec.rightCols);
    renderInputRows(
      d6RightRows,
      spec.rightRows.map((r) => ({ c1: r.c1, c2: r.c2 })),
      spec.rightRows.map((r) => ({ state: r.state, badge: r.badge })),
    );

    renderMatrixTable(d6ResultHead, d6ResultBody, spec.resultCols, spec.resultRows);
  }

  d6TabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.d6;
      if (!D6_MODES[k]) return;
      d6TabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyDay6View(k);
    });
  });

  if (d6TabBtns.length > 0) {
    applyDay6View("narrow");
  }

  if (d6CopyBtn && d6Code) {
    d6CopyBtn.addEventListener("click", () => {
      copyText(d6Code.textContent || "", d6CopyBtn, "Copy PySpark");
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
      "4. PySpark & DataFrames — Narrow vs Wide Shuffle + Broadcast + Coalesce",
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

  // Flagship Supply Chain Lakehouse Stage Switcher & Video Player
  const SC_STAGES = {
    video: {
      img: "assets/supply-chain/hero-dark-chalk.jpg",
      alt: "Omnichannel Supply Chain Medallion Lakehouse dark-chalk architecture banner",
      tag: "MEDALLION ARCHITECTURE · 60S EXPLAINER",
      title: "End-to-End Architecture (From the 10:50 Deep-Dive)",
      bullets: [
        "Hybrid Ingestion pulls 9 live SondaHub REST endpoints (20,730 rows) + 2 synthetic ERP procurement datasets into Unity Catalog Managed Volumes.",
        "Medallion Delta pipeline processes 11 Bronze Auto Loader tables -> 13 Silver deduped/quarantined tables -> 5 Fact + 5 Dimension Star Schema tables.",
        "Automated GitHub Actions CI/CD runs Ruff + 14 unit tests per commit and schedules conditional Serverless workflow triggers at 02:00 UTC.",
      ],
      tip: "Click ▶ Watch Video Highlight to play real scenes cut from the 10:50 Excalidraw documentary right inside this panel.",
      showCornerPlay: true,
    },
    overview: {
      img: "assets/supply-chain/stage-overview.jpg",
      alt: "Scene 01 Omnichannel Supply Chain and Inventory Lakehouse overview blueprint",
      tag: "SCENE 01 · BUSINESS CONTEXT",
      title: "4 Supply-Chain Blind Spots Solved Unified in Gold",
      bullets: [
        "Phantom Inventory: Separates physical on-hand stock from reserved quantity (available_qty = on_hand - reserved) to block overselling.",
        "Fulfillment & Cart Leakage: Tracks Placed -> Paid -> Shipped -> Delivered SLAs and explodes nested cart arrays (F.explode_outer) to separate stockout walkaways from price friction.",
        "Historical Context: Preserves historical product price & customer loyalty tiers via SHA-256 SCD Type 2 instead of overwriting past KPIs.",
      ],
      tip: "Architecture choice: Unity Catalog Managed Volumes + Serverless SQL views deliver governed lineage at $0 cloud cost.",
      showCornerPlay: false,
    },
    ingestion: {
      img: "assets/supply-chain/stage-ingestion.jpg",
      alt: "Scene 06 Hybrid Ingestion Architecture and 20,865 extracted records",
      tag: "SCENE 06 · HYBRID INGESTION (20,865 ROWS)",
      title: "Overcoming Databricks Free Edition Network Egress Blocks",
      bullets: [
        "Databricks Free Edition Serverless blocks outbound HTTP calls, so an external Python CLI triggered by GitHub Actions extracts paginated NDJSON cleanly.",
        "Handles silent 200-item API pagination clamps (looping by meta['pages']), HTTP 429 rate-limit pacing (2s), and 2-hour late-write lookback windows.",
        "Syncs watermarks.json inside UC pipeline_state Volumes so ephemeral GitHub runners never lose incremental cursor state.",
      ],
      tip: "Production resilience: Uploads 11 date-partitioned datasets via Databricks SDK and launches Databricks only when fresh files land.",
      showCornerPlay: false,
    },
    silver: {
      img: "assets/supply-chain/stage-silver-dq.jpg",
      alt: "Scene 09 Silver Layer Window Deduplication, MERGE INTO, and 5 percent DQ Quarantine Gate",
      tag: "SCENE 09 · SILVER CDC & 5% DQ BREAKER",
      title: "Deterministic Dedup, Idempotent MERGE & Quarantine",
      bullets: [
        "Window.partitionBy(pk).orderBy(updated_at DESC, _ingest_ts DESC) resolves overlapping 2-hour API lookback batches before merge.",
        "SQL MERGE INTO guarded by src.updated_at >= tgt.updated_at ensures stale retries never overwrite fresher Silver state.",
        "Bad rows (negative order totals, reserved > on_hand) route to silver_dq_quarantine with raw payloads; a 5% circuit breaker halts poisoned runs.",
      ],
      tip: "Data quality habit: Never silently DROP corrupted financial rows — quarantine them with batch ID and reason for replay.",
      showCornerPlay: false,
    },
    gold: {
      img: "assets/supply-chain/stage-gold-scd2.jpg",
      alt: "Scene 10 Gold Star Schema with 5 Dimensions, 5 Facts, and SHA-256 SCD Type 2",
      tag: "SCENE 10 · GOLD STAR SCHEMA & SCD2",
      title: "Strict Fact Grain, SHA-256 SCD2 & Unknown -1 Sentinels",
      bullets: [
        "Locks strict row grain across fact_orders, fact_order_items, fact_inventory_snapshot, fact_purchase_orders, and fact_cart_abandonment (avoiding 2.07x fan-out).",
        "Materializes SCD Type 2 deltas in 04_ops staging tables instead of lazy Spark Connect .cache() before closing expiring ranges.",
        "Every dimension seeds a -1 Unknown surrogate key so late-arriving facts join cleanly via effective timestamps without disappearing.",
      ],
      tip: "Serverless Spark Connect pitfall avoided: Static AST pytest contracts forbid .cache(), .persist(), and JVM DeltaTable APIs pre-push.",
      showCornerPlay: false,
    },
    proof: {
      img: "assets/supply-chain/proof-5of5-green.jpg",
      alt: "Databricks Free Edition 5 of 5 Serverless workflow green execution proof",
      tag: "LIVE PLATFORM PROOF · 5/5 SERVERLESS GREEN",
      title: "Verified Databricks Execution & Silver-to-Gold Parity",
      bullets: [
        "All 5 Serverless tasks succeeded in 4m 18s: 00 setup_uc (16s), 01 bronze (1m 46s), 02 silver_cdc_dq (1m 11s), 03 gold_star (49s), 04 recon_kpis (11s).",
        "04_ops.reconciliation_log checks Silver vs. Gold row counts & summed order totals within 0.01 tolerance (PASS/MISMATCH audit trail).",
        "Verified cleanly on CI with Ruff linting and 14/14 passing unit & Serverless notebook compatibility tests.",
      ],
      tip: "Green DAG icons alone are insufficient — automated Silver-to-Gold parity assertions verify zero silent join drift every run.",
      showCornerPlay: false,
    },
  };

  const scTabs = document.getElementById("sc-tabs");
  const scPosterView = document.getElementById("sc-poster-view");
  const scVideoView = document.getElementById("sc-video-view");
  const scVideoEl = document.getElementById("sc-preview-video");
  const scStageImg = document.getElementById("sc-stage-img");
  const scToggleVideoBtn = document.getElementById("sc-toggle-video-btn");
  const scCtaPlay = document.getElementById("sc-cta-play");
  const scCaptionTag = document.getElementById("sc-caption-tag");
  const scDetailTitle = document.getElementById("sc-detail-title");
  const scDetailPoints = document.getElementById("sc-detail-points");
  const scDetailTip = document.getElementById("sc-detail-tip");
  const scFullVideoLink = document.getElementById("sc-full-video-link");

  if (scFullVideoLink && cfg.supplyChainFullVideoUrl) {
    scFullVideoLink.href = cfg.supplyChainFullVideoUrl;
    scFullVideoLink.hidden = false;
  }

  let scVideoActive = false;

  const setScVideoOpen = (open) => {
    scVideoActive = open;
    if (scPosterView) scPosterView.hidden = open;
    if (scVideoView) scVideoView.hidden = !open;
    if (scToggleVideoBtn) {
      scToggleVideoBtn.textContent = open ? "← Back to Diagram" : "▶ Play 60s Video";
    }
    if (scVideoEl) {
      if (open) {
        scVideoEl.play().catch(() => {});
      } else {
        scVideoEl.pause();
      }
    }
  };

  const renderScStage = (key) => {
    const data = SC_STAGES[key] || SC_STAGES.video;
    setScVideoOpen(false);
    if (scStageImg) {
      scStageImg.src = data.img;
      scStageImg.alt = data.alt;
    }
    if (scCaptionTag) scCaptionTag.textContent = data.tag;
    if (scDetailTitle) scDetailTitle.textContent = data.title;
    if (scDetailTip) scDetailTip.textContent = data.tip;
    if (scDetailPoints) {
      scDetailPoints.innerHTML = data.bullets.map((line) => `<li>${line}</li>`).join("");
    }
  };

  if (scTabs) {
    const btns = scTabs.querySelectorAll("[data-sc-stage]");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        btns.forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        renderScStage(btn.dataset.scStage);
      });
    });
    renderScStage("video");
  }

  const openVideoWalkthrough = () => {
    setScVideoOpen(true);
    const frame = document.querySelector("#flagship-supply-chain .stage-frame");
    if (frame) frame.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  if (scCtaPlay) scCtaPlay.addEventListener("click", openVideoWalkthrough);
  if (scToggleVideoBtn) {
    scToggleVideoBtn.addEventListener("click", () => {
      setScVideoOpen(!scVideoActive);
    });
  }

  // --- Day 7: 3-Layer Medallion Lakehouse Interactive Workbench ---
  const D7_MODES = {
    bronze: {
      usecase: "1. Save raw webhooks append-only with _ingested_at + _rescued_data so every replay works",
      bridgeKey: "order_id · ts",
      bridgeOp: "APPEND RAW",
      mobileBridge: "webhooks -> bronze.orders_raw  |  Keep retries & bad rows untouched  ->  4 RAW",
      leftName: "webhooks",
      leftKey: "RAW",
      leftHead: ["id", "amt"],
      leftRows: [
        { cols: ["O1", "$120"], badge: "RAW", tone: "kept" },
        { cols: ["O1", "$120"], badge: "DUP", tone: "match" },
        { cols: ["O2", "$85"], badge: "RAW", tone: "kept" },
        { cols: ["O3", "-$45"], badge: "BAD", tone: "dropped" },
      ],
      rightName: "bronze_log",
      rightKey: "APPEND",
      rightHead: ["meta", "act"],
      rightRows: [
        { cols: ["10:00", "save"], badge: "KEEP", tone: "kept" },
        { cols: ["10:05", "save"], badge: "KEEP", tone: "match" },
        { cols: ["10:01", "save"], badge: "KEEP", tone: "kept" },
        { cols: ["10:02", "flag"], badge: "KEEP", tone: "kept-purple" },
      ],
      code:
        "# Bronze keeps ALL raw events (never delete before landing)\n" +
        "bronze_df = (\n" +
        "  raw_df.withColumn(\"_ingested_at\", F.current_timestamp())\n" +
        "        .withColumn(\"_rescued_data\", F.when(F.col(\"amount\") <= 0, \"amt_flag\"))\n" +
        ")\n" +
        "bronze_df.write.format(\"delta\").mode(\"append\").saveAsTable(\"bronze.orders_raw\")",
      tip:
        "Interview insight: Never filter out bad rows or retry duplicates in Bronze — if a downstream Silver rule has a bug, Bronze lets you deterministically replay history without asking upstream APIs again.",
      outputLabel: "OUTPUT TABLE · bronze.orders_raw",
      rowCount: "4 RAW ROWS KEPT",
      rowCountTone: "ok",
      resultHead: ["order_id", "customer", "amount", "layer_state"],
      resultRows: [
        ["O1", "C1", "$120.00", "SAVED (1st)"],
        ["O1", "C1", "$120.00", "SAVED (retry)"],
        ["O2", "C2", "$85.50", "SAVED"],
        ["O3", "C1", "-$45.00", "SAVED (flagged)"],
      ],
      dropNote: "0 rows dropped in Bronze — full raw webhook audit trail preserved.",
    },
    silver: {
      usecase: "2. Deduplicate retries via Window(rn=1) + route broken rows to dq_quarantine (5% circuit breaker)",
      bridgeKey: "rn=1 + amt>0",
      bridgeOp: "DEDUP + DQ",
      mobileBridge: "Window(order_id ORDER BY event_ts DESC) -> rn=1 | Quarantine amount <= 0",
      leftName: "bronze_in",
      leftKey: "4 ROWS",
      leftHead: ["id", "amt"],
      leftRows: [
        { cols: ["O1", "$120"], badge: "RN=1", tone: "match" },
        { cols: ["O1", "dup"], badge: "DROP", tone: "dropped" },
        { cols: ["O2", "$85"], badge: "RN=1", tone: "match" },
        { cols: ["O3", "-$45"], badge: "QTIN", tone: "dropped" },
      ],
      rightName: "dq_gate",
      rightKey: "5% MAX",
      rightHead: ["rule", "act"],
      rightRows: [
        { cols: ["dup", "skip"], badge: "MERGE", tone: "kept-purple" },
        { cols: ["-$45", "hold"], badge: "AUDIT", tone: "dropped" },
        { cols: ["rate", "<=5%"], badge: "PASS", tone: "match" },
      ],
      code:
        "latest = bronze_df.withColumn(\"rn\", F.row_number().over(win)).filter(\"rn = 1\")\n" +
        "silver_df = latest.filter((F.col(\"order_id\").isNotNull()) & (F.col(\"amount\") > 0))\n" +
        "quarantine_df = latest.filter(\"amount <= 0 OR order_id IS NULL\")\n" +
        "if (quarantine_df.count() / latest.count()) > 0.05:\n" +
        "    raise RuntimeError(\"Silver 5% DQ Circuit Breaker Tripped!\")",
      tip:
        "Interview insight: Deduplicate first with Window(rn=1), then split clean vs invalid rows. Never silently drop -45 dollars; quarantine + trip the job if bad volume exceeds 5%.",
      outputLabel: "OUTPUT TABLE · silver.orders_clean",
      rowCount: "2 CLEAN + 1 QUARANTINED",
      rowCountTone: "warn",
      resultHead: ["order_id", "customer", "amount", "silver_route"],
      resultRows: [
        ["O1", "C1", "$120.00", "MERGE -> SILVER"],
        ["O2", "C2", "$85.50", "MERGE -> SILVER"],
        ["O3", "C1", "-$45.00", "QUARANTINED"],
      ],
      dropNote: "O1 duplicate retry dropped (rn=2); broken -$45 O3 routed cleanly into silver.dq_quarantine.",
    },
    gold: {
      usecase: "3. Model clean 1-row Fact Grain joined with SCD Type 2 Dimensions (zero BI fan-out)",
      bridgeKey: "customer_id",
      bridgeOp: "STAR JOIN",
      mobileBridge: "silver.orders_clean JOIN dim_customers (is_current=true) -> gold.fact_daily_revenue",
      leftName: "silver_ok",
      leftKey: "2 CLEAN",
      leftHead: ["id", "amt"],
      leftRows: [
        { cols: ["O1", "$120"], badge: "OK", tone: "match" },
        { cols: ["O2", "$85"], badge: "OK", tone: "match" },
      ],
      rightName: "dim_cust",
      rightKey: "SCD2",
      rightHead: ["cust", "tier"],
      rightRows: [
        { cols: ["C1", "Gold"], badge: "CUR", tone: "kept" },
        { cols: ["C1", "Base"], badge: "HIST", tone: "dropped" },
        { cols: ["C2", "Silv"], badge: "CUR", tone: "kept" },
      ],
      code:
        "current_dim = dim_customers.filter(\"is_current = true\").select(\"customer_id\", \"tier\")\n" +
        "gold_fact = (\n" +
        "  silver_df.join(F.broadcast(current_dim), on=\"customer_id\", how=\"left\")\n" +
        "           .groupBy(\"order_date\", \"customer_id\", \"tier\")\n" +
        "           .agg(F.countDistinct(\"order_id\").alias(\"orders\"), F.sum(\"amount\").alias(\"revenue\"))\n" +
        ")",
      tip:
        "Interview insight: Gold locks one exact Fact grain (order_date, customer_id, tier) and filters SCD Type 2 dimensions to is_current = true or effective date range — stopping 2x Power BI double-counting.",
      outputLabel: "OUTPUT TABLE · gold.fact_daily_revenue",
      rowCount: "2 STAR FACT ROWS",
      rowCountTone: "ok",
      resultHead: ["date", "cust_tier", "orders", "gold_revenue"],
      resultRows: [
        ["2027-01-01", "C1 · Gold", "1", "$120.00"],
        ["2027-01-01", "C2 · Silver", "1", "$85.50"],
      ],
      dropNote: "C1 historical Basic SCD2 row ignored so $120.00 never fans out to $240.00 in BI tools.",
    },
    parity: {
      usecase: "4. Automated Silver-to-Gold reconciliation proves every cent matches (diff <= 0.01 PASS)",
      bridgeKey: "ABS(diff)",
      bridgeOp: "RECONCILE",
      mobileBridge: "Silver SUM = $205.50  vs  Gold SUM = $205.50  ->  DIFF $0.00 <= 0.01 PASS",
      leftName: "silver_sum",
      leftKey: "SRC",
      leftHead: ["src", "sum"],
      leftRows: [
        { cols: ["Silv", "$205"], badge: "OK", tone: "match" },
        { cols: ["Qtin", "-$45"], badge: "EXCL", tone: "dropped" },
      ],
      rightName: "gold_sum",
      rightKey: "TGT",
      rightHead: ["tgt", "sum"],
      rightRows: [
        { cols: ["Gold", "$205"], badge: "OK", tone: "match" },
        { cols: ["Diff", "$0"], badge: "PASS", tone: "kept" },
      ],
      code:
        "silver_sum = silver_df.agg(F.sum(\"amount\")).collect()[0][0]\n" +
        "gold_sum   = gold_df.agg(F.sum(\"gold_revenue\")).collect()[0][0]\n" +
        "diff = abs(float(silver_sum) - float(gold_sum))\n" +
        "assert diff <= 0.01, f\"Silver-Gold parity breach: {diff}\"  # $0.00 -> PASS",
      tip:
        "Interview insight: Seniors close the loop with an automated reconciliation gate after Gold writes. If ABS(silver_sum - gold_sum) > 0.01, fail loudly before executives refresh morning dashboards.",
      outputLabel: "PARITY AUDIT · ops.reconciliation_log",
      rowCount: "DIFF $0.00 · PASS",
      rowCountTone: "ok",
      resultHead: ["check_name", "silver_sum", "gold_sum", "status"],
      resultRows: [
        ["daily_revenue_parity", "$205.50", "$205.50", "PASS (diff=0.00)"],
      ],
      dropNote: "All 3 Medallion layers reconciled to $0.00 variance — production Gold table certified.",
    },
  };

  function d7BadgeClass(tone) {
    if (tone === "match") return "is-match";
    if (tone === "kept") return "is-kept";
    if (tone === "kept-purple") return "is-kept-purple";
    return "is-dropped";
  }

  function renderD7MiniTable(tableEl, headers, rows) {
    if (!tableEl) return;
    tableEl.innerHTML = "";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    headers.forEach((h) => {
      const th = document.createElement("th");
      th.textContent = h;
      hr.appendChild(th);
    });
    const thS = document.createElement("th");
    thS.textContent = "state";
    hr.appendChild(thS);
    thead.appendChild(hr);
    tableEl.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach((r) => {
      const tr = document.createElement("tr");
      if (r.tone === "dropped") tr.className = "row-is-dropped";
      r.cols.forEach((c) => {
        const td = document.createElement("td");
        td.textContent = c;
        tr.appendChild(td);
      });
      const tdB = document.createElement("td");
      const sp = document.createElement("span");
      sp.className = "row-badge " + d7BadgeClass(r.tone);
      sp.textContent = r.badge;
      tdB.appendChild(sp);
      tr.appendChild(tdB);
      tbody.appendChild(tr);
    });
    tableEl.appendChild(tbody);
  }

  const d7Usecase = document.getElementById("d7-usecase");
  const d7Code = document.getElementById("d7-code");
  const d7Tip = document.getElementById("d7-tip");
  const d7OutputLabel = document.getElementById("d7-output-label");
  const d7RowCount = document.getElementById("d7-row-count");
  const d7ResultTable = document.getElementById("d7-result-table");
  const d7DropNote = document.getElementById("d7-drop-note");
  const d7CopyBtn = document.getElementById("d7-copy-btn");
  const d7LeftName = document.getElementById("d7-left-name");
  const d7LeftKey = document.getElementById("d7-left-key");
  const d7RightName = document.getElementById("d7-right-name");
  const d7RightKey = document.getElementById("d7-right-key");
  const d7LeftTable = document.getElementById("d7-left-table");
  const d7RightTable = document.getElementById("d7-right-table");
  const d7BridgeKey = document.getElementById("d7-bridge-key");
  const d7BridgeOp = document.getElementById("d7-bridge-op");
  const d7MobileBridge = document.getElementById("d7-mobile-bridge");
  const d7Tabs = document.querySelectorAll("[data-d7]");

  function applyDay7View(key) {
    const spec = D7_MODES[key];
    if (!spec) return;
    if (d7Usecase) d7Usecase.textContent = spec.usecase;
    if (d7BridgeKey) d7BridgeKey.textContent = spec.bridgeKey;
    if (d7BridgeOp) d7BridgeOp.textContent = spec.bridgeOp;
    if (d7MobileBridge) d7MobileBridge.textContent = spec.mobileBridge;
    if (d7LeftName) d7LeftName.textContent = spec.leftName;
    if (d7LeftKey) d7LeftKey.textContent = spec.leftKey;
    if (d7RightName) d7RightName.textContent = spec.rightName;
    if (d7RightKey) d7RightKey.textContent = spec.rightKey;
    renderD7MiniTable(d7LeftTable, spec.leftHead, spec.leftRows);
    renderD7MiniTable(d7RightTable, spec.rightHead, spec.rightRows);
    if (d7Code) d7Code.textContent = spec.code;
    if (d7Tip) d7Tip.textContent = spec.tip;
    if (d7OutputLabel) d7OutputLabel.textContent = spec.outputLabel;
    if (d7RowCount) {
      d7RowCount.textContent = spec.rowCount;
      d7RowCount.className = "row-count-pill" + (spec.rowCountTone === "warn" ? " pill-warn" : "");
    }
    if (d7DropNote) d7DropNote.textContent = spec.dropNote;

    if (d7ResultTable) {
      d7ResultTable.innerHTML = "";
      const thead = document.createElement("thead");
      const hRow = document.createElement("tr");
      spec.resultHead.forEach((h) => {
        const th = document.createElement("th");
        th.textContent = h;
        hRow.appendChild(th);
      });
      thead.appendChild(hRow);
      d7ResultTable.appendChild(thead);

      const tbody = document.createElement("tbody");
      spec.resultRows.forEach((row) => {
        const tr = document.createElement("tr");
        row.forEach((cell) => {
          const td = document.createElement("td");
          if (cell.includes("QUARANTINED")) {
            const pill = document.createElement("span");
            pill.className = "null-pill";
            pill.textContent = cell;
            td.appendChild(pill);
          } else {
            td.textContent = cell;
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      d7ResultTable.appendChild(tbody);
    }
  }

  d7Tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.getAttribute("data-d7");
      if (!D7_MODES[k]) return;
      d7Tabs.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      applyDay7View(k);
    });
  });

  if (d7Tabs.length) {
    applyDay7View("bronze");
  }

  if (d7CopyBtn && d7Code) {
    d7CopyBtn.addEventListener("click", () => {
      copyText(d7Code.textContent, d7CopyBtn, "Copy Code");
    });
  }
})();
