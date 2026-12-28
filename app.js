(() => {
  const cfg = window.SITE_CONFIG || {
    contactEmail: "rahul.shashidhar.tech@gmail.com",
    leadWebhookUrl: "",
  };

  const JOIN_EXAMPLES = {
    inner: {
      useCase: "Use case: Verified paid orders with active users (2 rows)",
      code: `SELECT u.id, u.name, o.amount
FROM users u
INNER JOIN orders o ON u.id = o.user_id;`,
      output: "1·Ana ↔ $20  |  2·Ben ↔ $35  (Cleo & order 4 dropped)",
    },
    left: {
      useCase: "Use case: Full customer master table even with 0 orders (3 rows)",
      code: `SELECT u.id, u.name, o.amount
FROM users u
LEFT JOIN orders o ON u.id = o.user_id;`,
      output: "1·Ana ↔ $20  |  2·Ben ↔ $35  |  3·Cleo → NULL",
    },
    anti: {
      useCase: "Use case: Isolate churned users & missing incremental keys (1 row)",
      code: `SELECT u.id, u.name
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.user_id IS NULL;`,
      output: "ONLY: 3·Cleo → NULL  (Ana & Ben filtered out)",
    },
    right: {
      useCase: "Use case: Audit orphan transactions missing user keys (3 rows)",
      code: `SELECT u.id, u.name, o.amount
FROM users u
RIGHT JOIN orders o ON u.id = o.user_id;`,
      output: "1·Ana ↔ $20  |  2·Ben ↔ $35  |  NULL ← $60 (uid 4)",
    },
    full: {
      useCase: "Use case: Bronze-to-Silver audit keeping zero dropped rows (4 rows)",
      code: `SELECT u.id, u.name, o.amount
FROM users u
FULL OUTER JOIN orders o ON u.id = o.user_id;`,
      output: "1·Ana ↔ $20 | 2·Ben ↔ $35 | 3·Cleo → NULL | NULL ← $60",
    },
    pyspark: {
      useCase: "Use case: Native Spark DataFrame left_anti join (production ETL)",
      code: `missing_users_df = users_df.join(
    orders_df,
    users_df.id == orders_df.user_id,
    "left_anti",
)`,
      output: "ONLY: 3·Cleo  (distributed without creating extra NULL cols)",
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

  // Day 2 SQL & PySpark Tabs
  const tabBtns = document.querySelectorAll(".tab-btn");
  const pgUseCase = document.getElementById("pg-usecase");
  const pgCode = document.getElementById("pg-code");
  const pgOutput = document.getElementById("pg-output");
  const copySqlBtn = document.getElementById("copy-sql-btn");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const spec = JOIN_EXAMPLES[btn.dataset.join];
      if (!spec) return;
      tabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      pgUseCase.textContent = spec.useCase;
      pgCode.textContent = spec.code;
      pgOutput.textContent = spec.output;
    });
  });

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
