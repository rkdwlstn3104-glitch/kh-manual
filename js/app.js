(function () {
  const D = window.MANUAL_DATA;
  if (!D) {
    console.error("MANUAL_DATA is missing.");
    return;
  }

  const SLIDES = [
    { id: "cover", icon: "🏠", group: "기본 · 체계", title: "표지 & 이번 달 당번", ref: "종합 매뉴얼" },
    { id: "committee", icon: "👥", group: "기본 · 체계", title: "운영 위원회 · 합의서", ref: "양돌 15-20 / S-46" },
    { id: "calendar", icon: "📅", group: "기본 · 체계", title: "연간 캘린더 · 점검", ref: "윤번 및 정기 일정" },
    { id: "finance", icon: "💳", group: "기본 · 체계", title: "재정 · 지출 기준", ref: "S-42b / S-46" },
    { id: "cleaning", icon: "🧹", group: "청소 · 시설 관리", title: "집회 전·후 청소", ref: "한/중 전환 지원" },
    { id: "waxing", icon: "✨", group: "청소 · 시설 관리", title: "바닥 왁스 가이드", ref: "6단계 표준 절차" },
    { id: "waste", icon: "♻️", group: "청소 · 시설 관리", title: "쓰레기 분리배출", ref: "부천시 배출 기준" },
    { id: "supplies", icon: "🛒", group: "청소 · 시설 관리", title: "비품 구매 목록", ref: "발주처 / 구매 링크" },
    { id: "assets", icon: "🧰", group: "청소 · 시설 관리", title: "주요 자산 · A/S", ref: "설비 / 유지보수" },
    { id: "safety-general", icon: "🔐", group: "안전 · 보안 · 부록", title: "일반 안전 · 출입 관리", ref: "S-288 1~4항" },
    { id: "emergency", icon: "🚨", group: "안전 · 보안 · 부록", title: "방해 · 비상 대응", ref: "S-288 10~18항" },
    { id: "safety-review", icon: "📋", group: "안전 · 보안 · 부록", title: "사고 보고 · S-5", ref: "TO-5i / TO-5 / S-5" },
    { id: "cybersecurity", icon: "🛡️", group: "안전 · 보안 · 부록", title: "사이버 보안 지침", ref: "S-287 1~23항" },
    { id: "guidelines", icon: "📚", group: "안전 · 보안 · 부록", title: "근거 지침 · 서류철", ref: "지침 / 서류 보관" },
    { id: "help", icon: "❓", group: "안전 · 보안 · 부록", title: "도움말 · 사용 안내", ref: "매뉴얼 사용법" }
  ];

  let currentIdx = 0;
  let jumpHistory = [];
  let cleaningLang = "ko";
  let selectedMonth = new Date().getMonth() + 1;
  let selectedEmergency = "disturbance";
  let selectedSupplyCat = "전체";
  let selectedAssetCat = "전체";
  let assetSearchQuery = "";
  let assetPhoneOnly = false;
  let calendarTab = "calendar";
  let financeTab = "summary";
  let guidelineTab = "archive";
  let helpTab = "guide";
  function safeStorageGet(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  }

  function safeStorageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  let isSheetSynced = false;
  let lastSyncTime = "";
  let isFontLarge = safeStorageGet("kh_font_large") === "1";

  const els = {
    appShell: document.getElementById("appShell"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    tocList: document.getElementById("tocList"),
    viewport: document.getElementById("slideViewport"),
    crumb: document.getElementById("crumb"),
    counter: document.getElementById("slideCounter"),
    progress: document.getElementById("progressFill"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    mPrevBtn: document.getElementById("mPrevBtn"),
    mNextBtn: document.getElementById("mNextBtn"),
    mCounterBtn: document.getElementById("mCounterBtn"),
    mSlideCounter: document.getElementById("mSlideCounter"),
    backBtn: document.getElementById("backBtn"),
    sosBtn: document.getElementById("sosBtn"),
    fontBtn: document.getElementById("fontBtn"),
    helpBtn: document.getElementById("helpBtn"),
    menuToggle: document.getElementById("menuToggle"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    sidebarSearch: document.getElementById("sidebarSearch"),
    liveSearchResults: document.getElementById("liveSearchResults"),
    printBtn: document.getElementById("printBtn"),
    sheetsModal: document.getElementById("sheetsModal"),
    closeSheetsModal: document.getElementById("closeSheetsModal"),
    sheetUrlInput: document.getElementById("sheetUrlInput"),
    sheetSyncStatus: document.getElementById("sheetSyncStatus"),
    syncSheetBtn: document.getElementById("syncSheetBtn"),
    clearSheetBtn: document.getElementById("clearSheetBtn"),
    sheetManageBtn: document.getElementById("sheetManageBtn"),
    guidelineModal: document.getElementById("guidelineModal"),
    guidelineModalTitle: document.getElementById("guidelineModalTitle"),
    guidelineModalMeta: document.getElementById("guidelineModalMeta"),
    guidelineModalBody: document.getElementById("guidelineModalBody"),
    closeGuidelineModal: document.getElementById("closeGuidelineModal"),
    toast: document.getElementById("toast")
  };

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cell.trim());
          cell = "";
        } else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          row.push(cell.trim());
          if (row.some((c) => c !== "")) rows.push(row);
          row = [];
          cell = "";
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
    }
    return rows;
  }

  function extractSheetId(input) {
    const val = (input || "").trim();
    if (!val) return "";
    const m = val.match(/\/d\/([a-zA-Z0-9-_]+)/);
    return m ? m[1] : val;
  }

  async function fetchSheetTab(sheetId, tabName) {
    const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const csv = await res.text();
      if (csv.trim().startsWith("<!DOCTYPE") || csv.trim().startsWith("<html")) {
        throw new Error("시트가 공개(링크 뷰어) 상태가 아닙니다.");
      }
      return parseCSV(csv);
    } finally {
      clearTimeout(timer);
    }
  }

  async function syncFromGoogleSheets(rawInput, silent) {
    const sheetId = extractSheetId(rawInput);
    if (!sheetId) return false;
    const tabs = D.googleSheets?.tabs || {};
    if (els.sheetSyncStatus) els.sheetSyncStatus.textContent = "시트 데이터를 불러오는 중...";

    const tabDefs = [
      { key: "meetings", label: tabs.meetings || "집회시간_윤번" },
      { key: "rotation", label: tabs.rotation || "윤번설정" },
      { key: "assets", label: tabs.assets || "자산_AS" },
      { key: "supplies", label: tabs.supplies || "비품목록" },
      { key: "committee", label: tabs.committee || "운영위원회" },
      { key: "inspections", label: tabs.inspections || "점검이력" },
      { key: "rotationMonthly", label: tabs.rotationMonthly || "월별윤번" },
      { key: "financeRules", label: tabs.financeRules || "재정기준" }
    ];

    const results = await Promise.allSettled(tabDefs.map((t) => fetchSheetTab(sheetId, t.label)));

    const makeColHelper = (headerRow) => {
      const headers = (headerRow || []).map((h) => String(h || "").trim());
      return {
        col: (name, fallbackIdx = -1) => {
          const idx = headers.indexOf(name);
          return idx >= 0 ? idx : fallbackIdx;
        },
        get: (r, name, fallbackIdx, fallbackVal = "-") => {
          const idx = headers.indexOf(name);
          const useIdx = idx >= 0 ? idx : fallbackIdx;
          return useIdx >= 0 && r[useIdx] !== undefined && r[useIdx] !== "" ? r[useIdx] : fallbackVal;
        }
      };
    };

    let updatedCount = 0;
    const failedTabs = [];
    results.forEach((res, i) => {
      if (res.status !== "fulfilled") failedTabs.push(tabDefs[i].label);
    });

    if (results[0].status === "fulfilled" && results[0].value.length > 1) {
      const headers = results[0].value[0].map((h) => h.trim());
      const col = (name) => headers.indexOf(name);
      const hasYear = col("연도") >= 0;
      const rows = results[0].value.slice(1).map((r) => {
        if (hasYear) {
          return {
            year: (r[col("연도")] || "").trim(),
            cong: r[col("회중명")] || "",
            weekday: r[col("주중집회")] || "-",
            weekend: r[col("주말집회")] || "-",
            contribution: r[col("월헌금액")] || "-"
          };
        }
        return {
          year: "",
          cong: r[0] || "",
          weekday: r[1] || "-",
          weekend: r[2] || "-",
          contribution: r[3] || "-"
        };
      }).filter((item) => item.cong);

      let filteredRows = rows;
      if (hasYear) {
        const numericYears = rows
          .map((item) => parseInt(item.year, 10))
          .filter((n) => !Number.isNaN(n));
        if (numericYears.length) {
          const latestYear = String(Math.max(...numericYears));
          filteredRows = rows.filter((item) => item.year.startsWith(latestYear));
        }
      }
      if (filteredRows.length) {
        D.committee.agreementSummary = filteredRows;
      }
      updatedCount++;
    }

    if (results[1].status === "fulfilled" && results[1].value.length > 1) {
      const { get } = makeColHelper(results[1].value[0]);
      const r = results[1].value[1];
      D.committee.meetingRotation = {
        year: get(r, "기준연도", 0, D.committee.meetingRotation.year),
        rule: get(r, "윤번기준", 1, D.committee.meetingRotation.rule),
        nextDate: get(r, "차기윤번일", 2, D.committee.meetingRotation.nextDate),
        note: get(r, "비고", 3, "Google Sheets에서 실시간 동기화됨")
      };
      updatedCount++;
    }

    if (results[2].status === "fulfilled" && results[2].value.length > 1) {
      const headers = results[2].value[0].map((h) => h.trim());
      const col = (name) => headers.indexOf(name);
      const get = (r, name, fallback = "-") => {
        const idx = col(name);
        return idx >= 0 && r[idx] ? r[idx] : fallback;
      };

      D.assets = results[2].value.slice(1).map((r) => ({
        category: get(r, "구분", "기타"),
        name: get(r, "자산명", ""),
        qty: get(r, "수량", "-"),
        maker: get(r, "제조사", "-"),
        model: get(r, "모델규격", "-"),
        installedAt: get(r, "설치일자", "-"),
        cost: get(r, "구입금액", "-"),
        cycle: get(r, "점검교체주기", "-"),
        vendor: get(r, "업체담당자", "-"),
        phone: get(r, "연락처", "-"),
        note: get(r, "비고", "")
      }));
      updatedCount++;
    }

    if (results[3].status === "fulfilled" && results[3].value.length > 1) {
      const headers = (results[3].value[0] || []).map((h) => String(h || "").trim());
      const getCol = (r, names, fallbackIdx, fallbackVal = "") => {
        for (const n of names) {
          const idx = headers.indexOf(n);
          if (idx >= 0) return r[idx] !== undefined && r[idx] !== "" ? r[idx] : fallbackVal;
        }
        return r[fallbackIdx] !== undefined && r[fallbackIdx] !== "" ? r[fallbackIdx] : fallbackVal;
      };
      D.supplies = results[3].value.slice(1).map((r) => ({
        category: getCol(r, ["분류", "구분"], 0, "기타"),
        name: getCol(r, ["품목", "품목명"], 1, ""),
        product: getCol(r, ["제품명", "규격제품명"], 2, ""),
        vendor: getCol(r, ["구매처", "발주처"], 3, ""),
        url: getCol(r, ["구매링크"], 4, "")
      })).filter((s) => s.name || s.product);
      updatedCount++;
    }

    if (results[4].status === "fulfilled" && results[4].value.length > 1) {
      const headers = results[4].value[0].map((h) => h.trim());
      const col = (name, fallbackIdx) => {
        const idx = headers.indexOf(name);
        return idx >= 0 ? idx : fallbackIdx;
      };
      const idxRole = col("직책", 0);
      const idxCong = col("회중", 1);
      const idxName = col("성명", 2);
      const idxPhone = col("연락처", 3);
      const idxAppointed = headers.indexOf("임명일자");
      const idxStatus = headers.indexOf("상태");

      D.committee.members = results[4].value
        .slice(1)
        .filter((r) => {
          const role = (r[idxRole] || "").trim();
          const name = (r[idxName] || "").trim();
          if (!role && !name) return false;
          if (idxStatus >= 0) {
            const st = (r[idxStatus] || "").trim();
            if (st === "종료") return false;
          }
          return true;
        })
        .map((r) => ({
          role: r[idxRole] || "",
          cong: r[idxCong] || "",
          name: r[idxName] || "",
          phone: r[idxPhone] || "-",
          appointedAt: idxAppointed >= 0 ? (r[idxAppointed] || "").trim() : ""
        }));
      updatedCount++;
    }

    if (results[5].status === "fulfilled" && results[5].value.length > 1) {
      const { col, get } = makeColHelper(results[5].value[0]);
      const hasCongHeader = col("점검회중") >= 0;
      D.inspectionLogs = results[5].value.slice(1).map((r) => ({
        date: get(r, "점검일자", 0, "-"),
        cycle: get(r, "주기", 1, "-"),
        cong: hasCongHeader ? get(r, "점검회중", 2, "-") : "-",
        item: get(r, "점검항목", hasCongHeader ? 3 : 2, ""),
        inspector: get(r, "점검자", hasCongHeader ? 4 : 3, "-"),
        result: get(r, "결과", hasCongHeader ? 5 : 4, "-"),
        note: get(r, "조치내용·비고", hasCongHeader ? 6 : 5, "")
      })).filter((l) => l.item || l.date !== "-");
      updatedCount++;
    }

    if (results[6].status === "fulfilled" && results[6].value.length > 1) {
      const { get } = makeColHelper(results[6].value[0]);
      D.monthlySchedule = results[6].value.slice(1).map((r) => ({
        month: Number(String(get(r, "월", 0, "1")).replace(/[^0-9]/g, "")) || 1,
        cong: get(r, "담당회중", 1, "-"),
        tasks: String(get(r, "주요업무", 2, "")).split(/\s*\|\s*|\n/).map((t) => t.trim()).filter(Boolean)
      }));
      updatedCount++;
    }

    if (results[7].status === "fulfilled" && results[7].value.length > 1) {
      const { get } = makeColHelper(results[7].value[0]);
      const rows = results[7].value.slice(1).map((r) => ({
        type: get(r, "구분", 0, ""),
        item: get(r, "항목", 1, ""),
        amount: get(r, "기준_금액", 2, ""),
        note: get(r, "비고", 3, "")
      }));
      const targets = rows.filter((r) => r.type === "목표잔고");
      const limits = rows.filter((r) => r.type === "지출한도");
      const fixed = rows.filter((r) => r.type === "정기고정비");
      if (targets.length) {
        D.finance.targetBalance = {
          serviceYear: targets[0].item || D.finance.targetBalance.serviceYear,
          committee: targets[0].amount || D.finance.targetBalance.committee,
          totalMonthly: D.finance.targetBalance.totalMonthly,
          note: targets[0].note || D.finance.targetBalance.note
        };
      }
      if (limits.length) {
        D.finance.limits = limits.map((r) => ({
          level: r.item,
          amount: r.amount,
          note: r.note
        }));
      }
      if (fixed.length) {
        D.finance.fixedCosts = fixed.map((r) => ({
          item: r.item,
          cost: r.amount,
          cycle: r.note
        }));
      }
      updatedCount++;
    }

    if (updatedCount > 0) {
      isSheetSynced = true;
      lastSyncTime = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
      buildSlidesHTML();
      renderCalendar();
      renderFinance();
      renderCleaning();
      renderSupplies();
      renderAssets();
      renderEmergency();
      renderGuidelines();
      renderHelp();
      goTo(currentIdx, { replaceHistory: true });
      const warnPart = failedTabs.length ? ` · 일부 실패(${failedTabs.join(", ")})` : "";
      const msg = `Google Sheets 동기화 완료 (${updatedCount}/${tabDefs.length}개 탭 반영 · ${lastSyncTime}${warnPart})`;
      if (els.sheetSyncStatus) els.sheetSyncStatus.textContent = msg;
      if (!silent) showToast(failedTabs.length ? `일부 탭 실패 (${failedTabs.length}건)` : "시트 동기화 완료");
      return true;
    } else {
      const errMsg = "불러온 탭이 없습니다. 시트 공유 설정(링크 뷰어)과 탭 이름을 확인해 주세요.";
      if (els.sheetSyncStatus) els.sheetSyncStatus.textContent = errMsg;
      if (!silent) showToast("시트 동기화 실패");
      return false;
    }
  }

  let pdfRenderSeq = 0;

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (loadPdfJs._promise) return loadPdfJs._promise;
    loadPdfJs._promise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("pdfjsLib not available"));
        }
      };
      s.onerror = () => reject(new Error("Failed to load PDF.js"));
      document.head.appendChild(s);
    });
    return loadPdfJs._promise;
  }

  async function renderPdfMobile(pdfUrl, containerEl, docTitle) {
    const seq = ++pdfRenderSeq;
    try {
      const pdfjsLib = await loadPdfJs();
      if (seq !== pdfRenderSeq || !containerEl.isConnected) return;
      const loadingTask = pdfjsLib.getDocument({
        url: pdfUrl,
        cMapUrl: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/standard_fonts/",
        disableFontFace: true,
        useSystemFonts: false
      });
      const pdf = await loadingTask.promise;
      if (seq !== pdfRenderSeq || !containerEl.isConnected) return;

      containerEl.innerHTML = "";
      const statusEl = document.createElement("div");
      statusEl.className = "pdf-loading-msg";
      containerEl.appendChild(statusEl);

      const targetCssWidth = Math.max(260, (containerEl.clientWidth || 340) - 18);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        if (seq !== pdfRenderSeq || !containerEl.isConnected) return;
        statusEl.textContent = `📄 PDF 불러오는 중... (${pageNum} / ${pdf.numPages}쪽)`;
        const page = await pdf.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = (targetCssWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.className = "pdf-canvas-page";
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.setAttribute("aria-label", `${docTitle} ${pageNum}페이지`);
        containerEl.insertBefore(canvas, statusEl);

        const ctx = canvas.getContext("2d");
        await page.render({ canvasContext: ctx, viewport }).promise;
      }
      statusEl.remove();
    } catch (err) {
      if (seq !== pdfRenderSeq || !containerEl.isConnected) return;
      containerEl.innerHTML = `
        <div class="pdf-loading-msg">
          <p style="margin-bottom:10px;">모바일 뷰어에서 PDF를 바로 표시하지 못했습니다.</p>
          <a class="nav-pill btn-primary" href="${pdfUrl}" target="_blank" rel="noopener" style="text-decoration:none;">새 탭에서 PDF 열기 / 다운로드 ↗</a>
        </div>
      `;
    }
  }

  function openGuideline(code, mode = "summary") {
    const docs = window.GUIDELINE_DOCS || {};
    const key = docs[code] ? code : (Object.keys(docs).find((k) => code.includes(k)) || "운영위 업무");
    const doc = docs[key];
    if (!doc) return;
    els.guidelineModalTitle.textContent = doc.title;
    els.guidelineModalMeta.textContent = doc.meta;

    const pdfUrl = doc.pdf ? encodeURI(doc.pdf) : "";
    const isDrivePdf = pdfUrl.startsWith("https://drive.google.com/");
    const toolbar = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
        <div class="pill-group">
          ${pdfUrl && !isDrivePdf ? `<button type="button" class="pill-btn ${mode === "pdf" ? "active" : ""}" data-gmode="pdf" data-gcode="${key}">📄 PDF 원문 보기</button>` : ""}
          <button type="button" class="pill-btn ${mode === "summary" || !pdfUrl || isDrivePdf ? "active" : ""}" data-gmode="summary" data-gcode="${key}">📝 핵심 요약</button>
        </div>
        ${pdfUrl ? `<a class="nav-pill btn-primary" href="${pdfUrl}" target="_blank" rel="noopener" style="text-decoration:none;">📂 Google Drive에서 PDF 원문 열기 ↗</a>` : ""}
      </div>
      ${isDrivePdf ? `<p class="muted-xs" style="margin-bottom:8px;">※ 보안 정책상 PDF 원문은 Google Drive(접근 권한 보유자 전용)에서 열람할 수 있습니다.</p>` : ""}
    `;

    const useMobilePdfViewer = window.innerWidth <= 780 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (mode === "pdf" && pdfUrl && !isDrivePdf) {
      els.guidelineModalBody.style.flex = "1";
      if (useMobilePdfViewer) {
        els.guidelineModalBody.innerHTML = `
          ${toolbar}
          <div id="pdfCanvasWrap" class="pdf-canvas-wrap">
            <div class="pdf-loading-msg">📄 PDF 문서를 불러오는 중...</div>
          </div>
        `;
        els.guidelineModal.hidden = false;
        const wrap = document.getElementById("pdfCanvasWrap");
        if (wrap) renderPdfMobile(pdfUrl, wrap, doc.title);
        return;
      }
      els.guidelineModalBody.innerHTML = `
        ${toolbar}
        <iframe class="pdf-frame" src="${pdfUrl}#view=FitH" title="${doc.title}"></iframe>
      `;
    } else {
      pdfRenderSeq++;
      els.guidelineModalBody.style.flex = "1";
      els.guidelineModalBody.innerHTML = `
        ${toolbar}
        ${doc.sections
          .map(
            (sec) => `<div class="guideline-sec">
              <h4>${sec.heading}</h4>
              ${sec.body.map((p) => `<p>${p}</p>`).join("")}
            </div>`
          )
          .join("")}
      `;
    }
    els.guidelineModal.hidden = false;
  }

  function linkifyGuidelinesDOM(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const re = /(월간 유지보수 및 대청소|S-289|S-288|S-287|S-179|S-46|S-42b|S-42|DC-82|TO-5i|TO-5|S-5|운영위 업무|양돌)/g;
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      const parent = n.parentElement;
      if (!parent || ["BUTTON", "A", "SCRIPT", "STYLE"].includes(parent.tagName)) continue;
      if (re.test(n.nodeValue)) nodes.push(n);
      re.lastIndex = 0;
    }
    nodes.forEach((textNode) => {
      const frag = document.createDocumentFragment();
      const parts = textNode.nodeValue.split(re);
      parts.forEach((part) => {
        if (!part) return;
        if (part === "월간 유지보수 및 대청소") {
          const btnClean = document.createElement("button");
          btnClean.type = "button";
          btnClean.className = "g-link";
          btnClean.dataset.jump = "4";
          btnClean.title = "5번 집회 전·후 청소 지침으로 이동";
          btnClean.textContent = part;
          frag.appendChild(btnClean);

          frag.appendChild(document.createTextNode(" ("));
          const btnWax = document.createElement("button");
          btnWax.type = "button";
          btnWax.className = "g-link";
          btnWax.dataset.jump = "5";
          btnWax.title = "6번 바닥 왁스 가이드로 이동";
          btnWax.textContent = "바닥 왁스";
          frag.appendChild(btnWax);

          frag.appendChild(document.createTextNode(" · "));
          const btnDc = document.createElement("button");
          btnDc.type = "button";
          btnDc.className = "g-link";
          btnDc.dataset.guideline = "DC-82";
          btnDc.title = "DC-82 안전 표준 PDF 보기";
          btnDc.textContent = "DC-82";
          frag.appendChild(btnDc);
          frag.appendChild(document.createTextNode(")"));
        } else if (re.test(part)) {
          re.lastIndex = 0;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "g-link";
          btn.dataset.guideline = part === "양돌" ? "운영위 업무" : (part === "S-42b" ? "S-42" : part);
          btn.title = `${btn.dataset.guideline} 원문 보기`;
          btn.textContent = part;
          frag.appendChild(btn);
        } else {
          frag.appendChild(document.createTextNode(part));
        }
      });
      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  const SHEET_GIDS = {
    "운영위원회": "1215240724",
    "집회시간_윤번": "1138511819",
    "윤번설정": "438424489",
    "월별윤번": "191854417",
    "재정기준": "591642968",
    "점검이력": "1351786973",
    "자산_AS": "265389772",
    "비품목록": "89398998"
  };

  function syncNote(tabLabel) {
    const activeId = safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || "";
    const linkedTabs = tabLabel
      .split("·")
      .map((part) => {
        const name = part.trim();
        const gid = SHEET_GIDS[name];
        if (activeId && gid) {
          return `<a class="g-link" href="https://docs.google.com/spreadsheets/d/${activeId}/htmlview/sheet?headers=true&gid=${gid}" target="_blank" rel="noopener">${name} 시트 보기 ↗</a>`;
        }
        return name;
      })
      .join(" · ");
    const timePart = lastSyncTime ? ` · ${lastSyncTime}` : "";
    return isSheetSynced
      ? `<p class="muted-xs" style="margin-top:8px;">※ Google Sheets에서 실시간 동기화됨 (${linkedTabs}${timePart})</p>`
      : `<p class="muted-xs" style="margin-top:8px;">※ Google Sheets 동기화 대상 (${linkedTabs})</p>`;
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove("show"), 2000);
  }

  function copyText(text) {
    if (!text || text === "-") return;
    navigator.clipboard?.writeText(text).then(() => showToast(`복사됨: ${text}`));
  }

  function getSavedChecks() {
    try {
      return JSON.parse(safeStorageGet("kh_manual_checks", "{}") || "{}");
    } catch {
      return {};
    }
  }

  function toggleCheck(key, checked) {
    const state = getSavedChecks();
    if (checked) state[key] = true;
    else delete state[key];
    safeStorageSet("kh_manual_checks", JSON.stringify(state));
  }

  function updateChecklistBadges() {
    document.querySelectorAll("[data-checklist-group]").forEach((groupEl) => {
      const boxes = groupEl.querySelectorAll('input[type="checkbox"]');
      const checked = Array.from(boxes).filter((b) => b.checked).length;
      const badge = groupEl.querySelector(".check-badge");
      if (badge) badge.textContent = `${checked} / ${boxes.length} 완료`;
    });
  }

  function renderChecklist(items, prefix) {
    const saved = getSavedChecks();
    return `<div class="checklist">
      ${items
        .map((txt, i) => {
          const key = `${prefix}_${i}`;
          const isDone = !!saved[key];
          return `<label class="check-item ${isDone ? "done" : ""}">
            <input type="checkbox" data-check-key="${key}" ${isDone ? "checked" : ""} />
            <span>${txt}</span>
          </label>`;
        })
        .join("")}
    </div>`;
  }

  function cleanSupplyQuery(product) {
    return String(product || "")
      .split("/")[0]
      .replace(/[\[\]]/g, " ")
      .replace(/\+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getValidSupplyUrl(item) {
    const raw = String(item?.url || "").trim();
    return /^https?:\/\//i.test(raw) ? raw : "";
  }

  function getSupplySearchUrl(item, engine = "naver") {
    const valid = getValidSupplyUrl(item);
    if (engine === "direct" && valid) return valid;
    const q = cleanSupplyQuery(item.product || item.name);
    if (engine === "coupang") {
      return `https://www.coupang.com/np/search?q=${encodeURIComponent(q)}`;
    }
    return `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(q)}`;
  }

  function getMonthlyActionMessage(month) {
    if ([1, 4, 10].includes(month)) {
      return "<strong>월간 유지보수 및 대청소</strong>와 함께 <strong>정수기 점검 및 공조·에어컨 필터 상태 확인</strong>(정수기 담당 형제·당번 회중)을 진행해 주세요.";
    }
    if ([3, 6, 9, 12].includes(month)) {
      return "<strong>월간 유지보수 및 대청소</strong>와 함께 <strong>분기 운영위 회계 검사(S-42) 및 지출 결의서·영수증 철 확인</strong>(3개 회중 운영위원회)을 진행해 주세요.";
    }
    if (month === 5) {
      return "<strong>월간 유지보수 및 대청소</strong>와 함께 <strong>연간 안전 훈련(S-289) 실시 및 기록 보관</strong>(각 회중 장로의 회 조정자·운영위원)을 진행해 주세요.";
    }
    if (month === 7) {
      return "<strong>월간 유지보수 및 대청소</strong>와 함께 <strong>정수기·공조 필터 점검</strong> 및 <strong>연간 운영위 목표 잔고·월 헌금액 승인과 합의서(S-46) 갱신</strong>(3개 회중 장로의 회 전체)을 진행해 주세요.";
    }
    return "<strong>월간 유지보수 및 대청소</strong>를 진행해 주세요.";
  }

  function buildSlidesHTML() {
    const htmlParts = [];
    const thisMonth = new Date().getMonth() + 1;
    const monthInfo = D.monthlySchedule.find((m) => m.month === thisMonth) || D.monthlySchedule[0];

    // 0. Cover
    htmlParts.push(`
      <section class="slide-card" data-slide="cover">
        <div class="cover-hero">
          <div class="hero-kicker">KINGDOM HALL OPERATIONS MANUAL</div>
          <h1>${D.meta.title}</h1>
          <p>${D.meta.subtitle} · ${D.meta.updatedAt}</p>
          <div class="hero-tags">
            ${D.meta.sources.slice(0, 4).map((s) => `<span class="tag hero-tag">${s}</span>`).join("")}
            <button type="button" class="tag hero-tag-btn" data-jump="13">+ ${D.meta.sources.length - 4}종 전체 지침 보기 →</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="box box-primary">
            <h2 class="cover-subhead">📅 이번 달(${monthInfo.month}월) 해야 할 일</h2>
            <p style="font-size:15.5px;font-weight:800;color:var(--primary);margin:6px 0;">담당 회중: ${monthInfo.cong}</p>
            <p style="margin:0 0 8px;line-height:1.5;">${getMonthlyActionMessage(monthInfo.month)}</p>
            <div><button type="button" class="g-link" data-jump="2">3번 정기 점검 체크리스트 확인 · 기록 →</button></div>
            ${syncNote("월별윤번")}
          </div>
          <div class="box box-danger">
            <h2 class="cover-subhead">🚨 긴급 신고 및 비상 대응</h2>
            <p style="margin:6px 0 10px;"><strong>범죄·침입:</strong> 112 &nbsp;|&nbsp; <strong>화재·응급환자:</strong> 119</p>
            <button class="nav-pill sos-btn" data-jump="10" type="button">비상 대응 절차 바로 열기 →</button>
          </div>
        </div>

        <div class="quick-nav-grid">
          <button class="quick-btn" data-jump="1">
            <strong>1. 운영 위원회 & 연간 일정</strong>
            <span>위원 구성, 월별 윤번(서부/남부/중국어), 지출 결의 한도</span>
          </button>
          <button class="quick-btn" data-jump="4">
            <strong>2. 청소 지침 (한/중) & 유지보수</strong>
            <span>집회 전·후 체크리스트, 바닥 왁스, 분리배출, 비품·연락처</span>
          </button>
          <button class="quick-btn" data-jump="9">
            <strong>3. 안전 관리 & 비상 대응 (S-288)</strong>
            <span>열쇠 관리, 안내인 타임라인, 화재·응급·보안 상황 대처</span>
          </button>
          <button class="quick-btn" data-jump="12">
            <strong>4. 사이버 보안 지침 (S-287)</strong>
            <span>회중별 계정 분리, 패스프레이즈, 와이파이·장비 보안</span>
          </button>
        </div>
      </section>
    `);

    // 1. Committee
    const coreCommittee = D.committee.members.filter((m) => m.role.includes("운영 위원"));
    const appointedRoles = D.committee.members.filter((m) => !m.role.includes("운영 위원"));
    htmlParts.push(`
      <section class="slide-card" data-slide="committee">
        ${slideHeadById("committee")}
        <div class="box box-primary committee-slim">
          ${(coreCommittee.length ? coreCommittee : D.committee.members.slice(0, 3))
            .map((m) => {
              const shortRole = m.role.includes("조정자") ? "조정자" : "위원";
              return `<div class="committee-row">
                <div class="cr-left">
                  <span class="cr-cong">${m.cong}</span>
                  <strong class="cr-name">${m.name}</strong>
                  <span class="cr-role">${shortRole}</span>
                </div>
                <div class="cr-right">
                  ${
                    m.phone && m.phone !== "-"
                      ? `<a href="tel:${m.phone}">${m.phone}</a><button class="copy-btn" data-copy="${m.phone}">복사</button>`
                      : ""
                  }
                  ${
                    m.appointedAt && m.appointedAt !== "-"
                      ? `<span class="muted-xs">${m.appointedAt}</span>`
                      : ""
                  }
                </div>
              </div>`;
            })
            .join("")}
        </div>
        ${
          appointedRoles.length
            ? `<div class="box" style="overflow-x:auto;">
                <h3>지정 담당자 현황</h3>
                <table class="data-table">
                  <thead><tr><th>직책</th><th>회중</th><th>성명 / 연락처</th><th>임명일자</th></tr></thead>
                  <tbody>
                    ${appointedRoles
                      .map(
                        (m) => `<tr>
                          <td><strong>${m.role}</strong></td>
                          <td>${m.cong}</td>
                          <td>${m.name}${m.phone && m.phone !== "-" ? ` · <a href="tel:${m.phone}">${m.phone}</a><button class="copy-btn" data-copy="${m.phone}">복사</button>` : ""}</td>
                          <td>${m.appointedAt || "-"}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
                ${syncNote("운영위원회")}
              </div>`
            : ""
        }
        <details class="fold-box" ${window.innerWidth > 780 ? "open" : ""}>
          <summary>📋 핵심 직무 및 장로의 회 소관 범위 (S-46)</summary>
          <div class="grid-2">
            <div class="box">
              <h3>핵심 직무 및 책임</h3>
              <ul class="clean-list">
                ${D.committee.responsibilities.map((r) => `<li>${r}</li>`).join("")}
              </ul>
            </div>
            <div class="box box-warn">
              <h3>위원회 결정 범위 밖 (장로의 회 소관)</h3>
              <ul class="clean-list">
                ${D.committee.notCommitteeScope.map((r) => `<li>${r}</li>`).join("")}
              </ul>
              <p style="margin-top:12px;font-size:13px;">※ <strong>20항 지침:</strong> 공동 사용 회중 장로의 회는 아래 합의서(S-46) 항목을 기록·서명 보관하고 최신 결정에 맞게 갱신해야 합니다.</p>
            </div>
          </div>
        </details>
        <div class="box box-primary" style="overflow-x:auto;">
          <h3>${D.committee.meetingRotation.year} 회중별 집회 시간 및 윤번 일정</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">
            <strong>윤번 기준:</strong> ${D.committee.meetingRotation.rule} &nbsp;|&nbsp;
            <strong>차기 윤번 예정:</strong> <span style="color:var(--primary);font-weight:700;">${D.committee.meetingRotation.nextDate}</span>
          </p>
          <table class="data-table">
            <thead><tr><th>회중명</th><th>주중 집회</th><th>주말 집회</th></tr></thead>
            <tbody>
              ${D.committee.agreementSummary
                .map((a) => `<tr><td><strong>${a.cong}</strong></td><td>${a.weekday}</td><td>${a.weekend}</td></tr>`)
                .join("")}
            </tbody>
          </table>
          ${syncNote("집회시간_윤번 · 윤번설정")}
        </div>
      </section>
    `);

    // 2. Calendar
    htmlParts.push(`
      <section class="slide-card" data-slide="calendar">
        ${slideHeadById("calendar")}
        <div id="calendarContainer"></div>
      </section>
    `);

    // 3. Finance
    htmlParts.push(`
      <section class="slide-card" data-slide="finance">
        ${slideHeadById("finance")}
        <div id="financeContainer"></div>
      </section>
    `);

    // 4. Cleaning (KR/CN toggle)
    htmlParts.push(`
      <section class="slide-card" data-slide="cleaning">
        ${slideHeadById("cleaning")}
        <div id="cleaningContainer"></div>
      </section>
    `);

    // 5. Floor Waxing
    htmlParts.push(`
      <section class="slide-card" data-slide="waxing">
        ${slideHeadById("waxing")}
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${D.waxingSteps
            .map(
              (w) => `<div class="step-row">
                <div class="step-badge">${w.step}</div>
                <div>
                  <div style="font-size:12px;font-weight:700;color:var(--primary);">${w.phase}</div>
                  <div style="font-size:14px;color:var(--text-main);margin-top:2px;">${w.text}</div>
                </div>
              </div>`
            )
            .join("")}
        </div>
        <div class="box box-accent">
          <p><strong>사용 자재 안내:</strong> 중성세제(100:1)·바닥 왁스·대걸레·짤순이의 제품명 및 구매 링크는 <button type="button" class="g-link" data-jump="7">8번 비품 구매 목록</button>을 참조하세요.</p>
        </div>
      </section>
    `);

    // 6. Waste
    htmlParts.push(`
      <section class="slide-card" data-slide="waste">
        ${slideHeadById("waste")}
        <div class="grid-3">
          ${D.wasteRules
            .map(
              (w) => `<div class="box">
                <h3>${w.type}</h3>
                <ul class="clean-list">
                  <li><strong>수거일:</strong> ${w.days}</li>
                  <li><strong>배출시간:</strong> ${w.time}</li>
                  <li><strong>배출장소:</strong> ${w.place}</li>
                </ul>
              </div>`
            )
            .join("")}
        </div>
        <div class="box box-primary">
          <h3>핵심 배출 장소 안내</h3>
          <p>일반/재활용 쓰레기는 <strong>1층 테마프라자 큰길 입구 가로수 뒤</strong>에 배출합니다. 회관 내 쓰레기통이 채워지면 즉시 배출하고 새 쓰레기봉투(50L)로 교체해 주세요.</p>
        </div>
      </section>
    `);

    // 7. Supplies
    htmlParts.push(`
      <section class="slide-card" data-slide="supplies">
        ${slideHeadById("supplies")}
        <div id="suppliesContainer"></div>
      </section>
    `);

    // 8. Assets & A/S
    htmlParts.push(`
      <section class="slide-card" data-slide="assets">
        ${slideHeadById("assets")}
        <div id="assetsContainer"></div>
      </section>
    `);

    // 8. Safety General
    htmlParts.push(`
      <section class="slide-card" data-slide="safety-general">
        ${slideHeadById("safety-general")}
        <div class="box">
          <h3>출입구 개방 및 잠금 원칙 (S-288 1~2·4항)</h3>
          <ul class="clean-list">
            <li>회중 집회 시작 <strong>빠르면 30분 전</strong>부터 출입구 개방 — 문 여는 형제는 안내인 도착 전까지 수시 확인 (S-288 1항).</li>
            <li><strong>소규모 사용 시 잠금 유지:</strong> 야외 봉사 모임, 성서 연구, 장로 모임, 청소 시에는 문을 계속 잠가 둠 (S-288 2항).</li>
            <li>숭배를 위해 모인 사람들을 보호하는 일을 최우선으로 하며, 안전 사고 위험 행동을 선제적으로 파악 (S-288 4항).</li>
          </ul>
        </div>
      </section>
    `);

    // 10. Emergency Flows
    htmlParts.push(`
      <section class="slide-card" data-slide="emergency">
        ${slideHeadById("emergency")}
        <div id="emergencyContainer"></div>
      </section>
    `);

    // 11. Safety Review & S-5
    htmlParts.push(`
      <section class="slide-card" data-slide="safety-review">
        ${slideHeadById("safety-review")}
        <div class="grid-2">
          <div class="box">
            <h3>사고 보고 절차 (TO-5i / TO-5)</h3>
            <ul class="clean-list">
              <li><strong>제한적 보고 (TO-5i 1~2항):</strong> 중대 사고(사망·영구 장애), 진행 중인 심각한 안전 문제, 법적 조치 위협 시 즉시 JW Hub로 법률부 연락. (중대 사고·법적 위협 시 면담·TO-5 작성 금지)</li>
              <li><strong>일반 보고 (TO-5i 3~6항):</strong> 사고 발생 72시간 내 JW Hub로 TO-5 제출, 의료비·재정 지원 문의는 24시간 내 지부 위험 관리 데스크에 알림.</li>
              <li><strong>사후 검토 & 보존 (S-288 20항 · TO-5i 20항):</strong> 사고 시 관련 안내인과 사후 검토 및 인근 회중·순회 감독자 공유. TO-5 제출본은 미보관, 보충 서류 원본만 3년간 보관.</li>
            </ul>
          </div>
          <div class="box box-primary">
            <h3>왕국회관 정보 양식 (S-5-KO 3/19)</h3>
            <ul class="clean-list">
              <li><strong>용도:</strong> 회관 주소(도로명·GPS 위도/경도), 전화번호, 집회 시간 변경(jw.org 접속 불가 시), 회관 이전·임대·신규 회중 구성 제안을 지부 봉사부에 보고할 때 사용.</li>
              <li><strong>주의사항:</strong> 필수 항목(회중 번호, 유효 일자, 회중명) 빠짐없이 기재, 다중 홀 건물인 경우 사용 홀 번호(예: 2층 201호)를 비고란에 명시.</li>
            </ul>
          </div>
        </div>
      </section>
    `);

    // 12. Cybersecurity (Combined 1 slide)
    htmlParts.push(`
      <section class="slide-card" data-slide="cybersecurity">
        ${slideHeadById("cybersecurity")}
        <div class="grid-2">
          <div class="box" data-checklist-group>
            <h3>계정·패스워드 보안 <span class="check-badge">0 / 0</span></h3>
            ${renderChecklist(D.cybersecurity.accounts, "cyber_acc")}
          </div>
          <div class="box" data-checklist-group>
            <h3>장비·SW·인터넷 보안 <span class="check-badge">0 / 0</span></h3>
            ${renderChecklist(D.cybersecurity.hardwareNetwork, "cyber_net")}
          </div>
        </div>
        <div class="box box-warn" style="margin-top:14px;">
          <p><strong>인터넷 사용 원칙 (S-287 8·14~15항):</strong> 좋은 신분의 전도인만 접속 허용, 회중·신권 활동 목적으로만 사용, 부적절한 사이트 접속 시 자격 박탈. 화상 회의(Zoom 등)는 <strong>S-179 11-12항</strong>을 따르며, 이메일 첨부파일·링크 클릭 전 발신자 반드시 확인.</p>
          <div style="margin-top:10px;"><button type="button" class="nav-pill" data-reset-checks>🔄 이 브라우저의 체크리스트 초기화</button></div>
        </div>
      </section>
    `);

    // 13. Guidelines (Tab-based)
    htmlParts.push(`
      <section class="slide-card" data-slide="guidelines">
        ${slideHeadById("guidelines")}
        <div id="guidelinesContainer"></div>
      </section>
    `);

    // 15. Help / Usage Guide
    htmlParts.push(`
      <section class="slide-card" data-slide="help">
        ${slideHeadById("help")}
        <div id="helpContainer"></div>
      </section>
    `);

    els.viewport.innerHTML = htmlParts.join("");
    linkifyGuidelinesDOM(els.viewport);
    updateChecklistBadges();
  }

  function slideHeadById(id) {
    const s = SLIDES.find((item) => item.id === id) || { group: "", title: "", ref: "" };
    return `<div class="slide-head">
      <div>
        <div class="slide-kicker">${s.group}</div>
        <h2 class="slide-title">${s.title}</h2>
      </div>
      <span class="slide-ref">${s.ref}</span>
    </div>`;
  }

  function renderFinance() {
    const container = document.getElementById("financeContainer");
    if (!container) return;
    container.innerHTML = `
      <div class="pill-group" style="margin-bottom:14px;">
        <button class="pill-btn ${financeTab === "summary" ? "active" : ""}" data-fin-tab="summary">💳 지출 한도 · 월 부담금</button>
        <button class="pill-btn ${financeTab === "rules" ? "active" : ""}" data-fin-tab="rules">📒 S-42b 규정 · 정기 고정비</button>
      </div>
      ${
        financeTab === "summary"
          ? `
        <div class="box box-primary" style="margin-bottom:10px;">
          <h3>승인된 목표 잔고 (${D.finance.targetBalance.serviceYear})</h3>
          <p><strong>운영위 목표 잔고:</strong> ${D.finance.targetBalance.committee} &nbsp;|&nbsp; <strong>월 운영위 부담금 합계:</strong> ${D.finance.targetBalance.totalMonthly} <span class="muted-xs">(${D.finance.targetBalance.note})</span></p>
        </div>
        <div class="box finance-slim">
          ${D.finance.limits
            .map(
              (l, idx) => `<div class="finance-row">
                <div class="fr-head">
                  <strong class="fr-amount ${idx === 2 ? "warn" : ""}">${l.amount}</strong>
                  <span class="fr-level">${l.level}</span>
                </div>
                <p class="fr-note">${l.note}</p>
              </div>`
            )
            .join("")}
        </div>
        <div class="box box-accent" style="overflow-x:auto;">
          <h3>회중별 월 운영위 부담금 (S-46 합의서 기준)</h3>
          <table class="data-table">
            <thead><tr><th>회중명</th><th>월 헌금액 (운영위 부담금)</th></tr></thead>
            <tbody>
              ${D.committee.agreementSummary
                .map((a) => `<tr><td><strong>${a.cong}</strong></td><td>${a.contribution}</td></tr>`)
                .join("")}
              <tr style="background:var(--bg-card);font-weight:700;">
                <td>합계</td>
                <td>${D.finance.targetBalance.totalMonthly}</td>
              </tr>
            </tbody>
          </table>
          ${syncNote("재정기준 · 집회시간_윤번")}
        </div>`
          : `
        <div class="box" style="margin-bottom:14px;">
          <h3>정기 고정비 및 주요 점검 비용</h3>
          <table class="data-table">
            <thead><tr><th>항목</th><th>주기 / 납부일</th><th>금액 / 비고</th></tr></thead>
            <tbody>
              ${D.finance.fixedCosts
                .map((f) => `<tr><td><strong>${f.item}</strong></td><td>${f.cycle}</td><td>${f.cost}</td></tr>`)
                .join("")}
            </tbody>
          </table>
          ${syncNote("재정기준")}
        </div>
        <div class="box">
          <h3>주 계좌 및 회계 관리 핵심 규정 (S-42b)</h3>
          <ul class="clean-list">
            <li><strong>담당 및 감독:</strong> 연락 담당 회중의 회계의 종이 회계 업무를 돌보며, 연락 담당 회중의 서기가 감독합니다 (S-42b 1항).</li>
            <li><strong>지불 권한 분리:</strong> 장로의 회들 전체가 2~5명의 지불 승인자를 선정하며, 회계의 종에게는 지불 권한을 주지 않습니다 (S-42b 4항).</li>
            <li><strong>장부 및 보고:</strong> 「회계 용지」(S-26)와 「월 회계 보고」(S-44)를 사용하며, 서기는 월 내역서 확인·약식 서명 후 회계의 종에게 전달합니다 (S-42b 5~6항).</li>
          </ul>
        </div>`
      }
    `;
    container.querySelectorAll("[data-fin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        financeTab = btn.dataset.finTab;
        renderFinance();
      });
    });
    linkifyGuidelinesDOM(container);
  }

  function renderGuidelines() {
    const container = document.getElementById("guidelinesContainer");
    if (!container) return;
    container.innerHTML = `
      <div class="pill-group" style="margin-bottom:14px;">
        <button class="pill-btn ${guidelineTab === "archive" ? "active" : ""}" data-g-tab="archive">🗂️ 보관 서류 목록 (${D.guidelines.archiveDocs.length})</button>
        <button class="pill-btn ${guidelineTab === "docs" ? "active" : ""}" data-g-tab="docs">📚 근거 지침 (${D.guidelines.included.length}종)</button>
      </div>
      ${
        guidelineTab === "archive"
          ? `
        <div class="box box-accent" style="overflow-x:auto;">
          <h3>🗂️ 회중 · 운영위 필수 보관 서류 목록 (${D.guidelines.archiveDocs.length}종)</h3>
          <table class="data-table">
            <thead><tr><th>보관 서류 / 기록</th><th>보관 주체 · 위치</th><th>근거</th></tr></thead>
            <tbody>
              ${D.guidelines.archiveDocs
                .map((a) => `<tr><td><strong>${a.doc}</strong></td><td>${a.holder}</td><td>${a.ref}</td></tr>`)
                .join("")}
            </tbody>
          </table>
          <p class="muted-xs" style="margin-top:8px;">※ 각 서류의 상세 점검 주기는 <button type="button" class="g-link" data-jump="2">3번 정기 점검 체크리스트</button>를 참조하세요.</p>
        </div>`
          : `
        <div class="box box-accent" style="overflow-x:auto;">
          <h3>✅ 현재 매뉴얼에 포함된 지침·양식 (${D.guidelines.included.length}종) — 클릭하여 열람</h3>
          <table class="data-table">
            <thead><tr><th>문서명</th><th>개정 / 기준</th><th>포함된 주요 내용</th></tr></thead>
            <tbody>
              ${D.guidelines.included
                .map(
                  (g) => `<tr>
                    <td style="white-space:nowrap;"><button type="button" class="g-link" data-guideline="${g.key || g.code}"><strong>${g.code}</strong> 📄</button></td>
                    <td style="white-space:nowrap;">${g.ver}</td>
                    <td>${g.desc}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      }
      <div class="box" style="margin-top:14px;">
        <div class="flex-between">
          <div>
            <strong>⚙️ 관리자 · 데이터 원본 설정</strong>
            <div class="muted-xs">현재 기본 Google 시트가 자동 연동 중입니다. 다른 시트로 교체 테스트할 때만 사용하세요.</div>
          </div>
          <button type="button" class="nav-pill" data-open-sheets>다른 구글 시트 연결</button>
        </div>
      </div>
    `;
    container.querySelectorAll("[data-g-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        guidelineTab = btn.dataset.gTab;
        renderGuidelines();
      });
    });
    linkifyGuidelinesDOM(container);
  }

  function renderCalendar() {
    const container = document.getElementById("calendarContainer");
    if (!container) return;
    const currentData = D.monthlySchedule.find((m) => m.month === selectedMonth);
    container.innerHTML = `
      <div class="pill-group" style="margin-bottom:14px;">
        <button class="pill-btn ${calendarTab === "calendar" ? "active" : ""}" data-cal-tab="calendar">📅 월별 운영 캘린더</button>
        <button class="pill-btn ${calendarTab === "audit" ? "active" : ""}" data-cal-tab="audit">✅ 정기 점검 & 결과 이력</button>
      </div>
      ${
        calendarTab === "calendar"
          ? `
        <div class="month-grid">
          ${D.monthlySchedule
            .map((m) => {
              const isSel = m.month === selectedMonth;
              const hasAudit = [3, 6, 9, 12].includes(m.month);
              const hasWater = [1, 4, 7, 10].includes(m.month);
              const hasSpecial = m.month === 5 || m.month === 7;
              return `<button class="month-cell ${isSel ? "active" : ""}" data-month="${m.month}">
                <div class="m-head">
                  <span class="m-num">${m.month}월</span>
                  <span class="m-cong">${m.cong}</span>
                </div>
                ${
                  hasWater || hasAudit || hasSpecial
                    ? `<div class="m-tags">
                        ${hasWater ? `<span class="tag tag-accent">정수기</span>` : ""}
                        ${hasAudit ? `<span class="tag tag-warn">회계검사</span>` : ""}
                        ${hasSpecial ? `<span class="tag tag-violet">${m.month === 5 ? "안전교육" : "예산승인"}</span>` : ""}
                      </div>`
                    : ""
                }
              </button>`;
            })
            .join("")}
        </div>
        <div class="box box-primary" style="margin-top:16px;">
          <h3>${currentData.month}월 담당 회중: ${currentData.cong}</h3>
          <ul class="clean-list">
            ${currentData.tasks.map((t) => `<li>${t}</li>`).join("")}
          </ul>
          ${syncNote("월별윤번")}
        </div>`
          : `
        <div class="box" data-checklist-group>
          <div class="flex-between" style="margin-bottom:8px;">
            <h3 style="margin-bottom:0;">정기 점검 통합 체크리스트 (분기 · 반기 · 연간 · 수시)</h3>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="check-badge">0 / 0</span>
              <button type="button" class="copy-btn" data-reset-checks>체크 초기화</button>
            </div>
          </div>
          ${renderChecklist(D.periodicChecklist, "periodic_audit")}
        </div>
        <div class="box box-accent" style="margin-top:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <h3 style="margin-bottom:0;">📋 최근 점검 실행 및 결과 이력</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <a class="nav-pill" href="https://docs.google.com/spreadsheets/d/${safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || ""}/htmlview/sheet?headers=true&gid=1351786973" target="_blank" rel="noopener">📋 시트 보기 ↗</a>
              <a class="nav-pill" href="https://docs.google.com/spreadsheets/d/${safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || ""}/edit?gid=1351786973#gid=1351786973" target="_blank" rel="noopener">✏️ 시트에 기록 ↗</a>
            </div>
          </div>
          <div class="audit-table-wrap" style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>점검일자</th>
                  <th>주기</th>
                  <th>점검회중</th>
                  <th>점검 항목</th>
                  <th>점검자</th>
                  <th>결과</th>
                  <th>조치내용 · 비고</th>
                </tr>
              </thead>
              <tbody>
                ${(D.inspectionLogs || [])
                  .map(
                    (log) => `<tr>
                      <td style="white-space:nowrap;">${log.date}</td>
                      <td><span class="tag">${log.cycle}</span></td>
                      <td style="white-space:nowrap;">${log.cong || "-"}</td>
                      <td><strong>${log.item}</strong></td>
                      <td style="white-space:nowrap;">${log.inspector}</td>
                      <td><span class="tag ${log.result === "양호" ? "tag-accent" : "tag-warn"}">${log.result}</span></td>
                      <td>${log.note || ""}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          <div class="audit-cards">
            ${(D.inspectionLogs || [])
              .map(
                (log) => `<div class="audit-card">
                  <div class="audit-card-head">
                    <div><strong style="font-size:12.5px;">${log.date}</strong> <span class="tag">${log.cycle}</span></div>
                    <span class="tag ${log.result === "양호" ? "tag-accent" : "tag-warn"}">${log.result}</span>
                  </div>
                  <div class="audit-card-title">${log.item}</div>
                  <div class="audit-card-meta">
                    <div><strong>점검자:</strong> ${log.inspector} (${log.cong || "-"})</div>
                    ${log.note ? `<div><strong>비고:</strong> ${log.note}</div>` : ""}
                  </div>
                </div>`
              )
              .join("")}
          </div>
          ${syncNote("점검이력")}
        </div>`
      }
    `;
    updateChecklistBadges();
    container.querySelectorAll("[data-cal-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        calendarTab = btn.dataset.calTab;
        renderCalendar();
      });
    });
    container.querySelectorAll("[data-month]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedMonth = Number(btn.dataset.month);
        renderCalendar();
      });
    });
    linkifyGuidelinesDOM(container);
  }

  function renderCleaning() {
    const container = document.getElementById("cleaningContainer");
    if (!container) return;
    const c = D.cleaning[cleaningLang];
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div class="pill-group">
          <button class="pill-btn ${cleaningLang === "ko" ? "active" : ""}" data-lang="ko">한국어 지침</button>
          <button class="pill-btn ${cleaningLang === "cn" ? "active" : ""}" data-lang="cn">中文指南 (중국어)</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:12px;color:var(--text-muted);">체크 상태는 브라우저에 자동 저장됩니다</span>
          <button type="button" class="copy-btn" data-reset-checks>체크 초기화</button>
        </div>
      </div>
      <div class="grid-2" style="margin-bottom:14px;">
        <div class="box box-primary">
          <h3>${cleaningLang === "ko" ? "청소 시간" : "清扫时间"}</h3>
          <ul class="clean-list">${c.timing.map((t) => `<li>${t}</li>`).join("")}</ul>
        </div>
        <div class="box" data-checklist-group>
          <h3>${cleaningLang === "ko" ? "집회 전 확인" : "聚会前"} <span class="check-badge">0 / 0</span></h3>
          ${renderChecklist(c.before, `clean_before_${cleaningLang}`)}
        </div>
      </div>
      <div class="grid-2">
        <div class="box" data-checklist-group>
          <h3>${cleaningLang === "ko" ? "집회 후 청소" : "聚会后"} <span class="check-badge">0 / 0</span></h3>
          ${renderChecklist(c.after, `clean_after_${cleaningLang}`)}
        </div>
        <div class="box box-accent" data-checklist-group>
          <h3>${cleaningLang === "ko" ? "기타 및 월간 대청소" : "其他与每月大扫除"} <span class="check-badge">0 / 0</span></h3>
          ${renderChecklist(c.monthly, `clean_monthly_${cleaningLang}`)}
          <p class="muted-xs" style="margin-top:8px;">※ 2개 이상 회중 합동 작업 시 운영 위원 중 1명을 안전 조정자로 지정하고 DC-82 안전 지침을 따릅니다 (양돌 17항).</p>
        </div>
      </div>
    `;
    container.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cleaningLang = btn.dataset.lang;
        renderCleaning();
      });
    });
    updateChecklistBadges();
    linkifyGuidelinesDOM(container);
  }

  function renderSupplies() {
    const container = document.getElementById("suppliesContainer");
    if (!container) return;
    const cats = ["전체", ...new Set(D.supplies.map((s) => s.category))];
    const filtered = selectedSupplyCat === "전체" ? D.supplies : D.supplies.filter((s) => s.category === selectedSupplyCat);

    container.innerHTML = `
      <div class="pill-group" style="margin-bottom:12px;">
        ${cats
          .map(
            (cat) => `<button class="pill-btn ${cat === selectedSupplyCat ? "active" : ""}" data-cat="${cat}">${cat}</button>`
          )
          .join("")}
      </div>
      <div class="box" style="overflow-x:auto;">
        <h3>청소·설비 비품 구매 목록</h3>
        <table class="data-table">
          <thead><tr><th>품목</th><th>제품명 / 구매 링크</th></tr></thead>
          <tbody>
            ${filtered
              .map((s) => {
                const validUrl = getValidSupplyUrl(s);
                const isOfflineOnly = !validUrl && String(s.vendor || "").includes("편의점");
                const linksHtml = isOfflineOnly
                  ? `<span class="muted-xs">오프라인 구매 (${s.vendor})</span>`
                  : [
                      validUrl ? `<a class="g-link" href="${validUrl}" target="_blank" rel="noopener noreferrer">구매 링크 열기 ↗</a>` : "",
                      `<a class="g-link" href="${getSupplySearchUrl(s, "naver")}" target="_blank" rel="noopener noreferrer">네이버 쇼핑 검색 ↗</a>`,
                      `<a class="g-link" href="${getSupplySearchUrl(s, "coupang")}" target="_blank" rel="noopener noreferrer">쿠팡 검색 ↗</a>`
                    ].filter(Boolean).join(" · ");
                return `<tr>
                  <td><strong>${s.name}</strong><div class="muted-xs">${s.category}</div></td>
                  <td>
                    ${s.product} (${s.vendor})
                    <div style="margin-top:4px;">${linksHtml}</div>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
        ${syncNote("비품목록")}
      </div>
    `;
    container.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSupplyCat = btn.dataset.cat;
        renderSupplies();
      });
    });
  }

  function linkifyPhones(text) {
    if (!text) return "";
    return text.replace(/(0\d{1,2}-\d{3,4}-\d{4})/g, '<a href="tel:$1">$1</a>');
  }

  function renderHelp() {
    const container = document.getElementById("helpContainer");
    if (!container) return;
    container.innerHTML = `
      <div class="box box-primary" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <strong>왕국회관 운영 매뉴얼 사용 안내</strong>
          <div class="muted-sm">PC · 태블릿 · 스마트폰에서 매뉴얼과 Google Sheets를 활용하는 핵심 방법입니다.</div>
        </div>
        <a class="nav-pill btn-primary" href="usage-guide.html" target="_blank" rel="noopener" style="text-decoration:none;white-space:nowrap;">📄 A4 세로형 인쇄용 보기 ↗</a>
      </div>

      <div class="pill-group" style="margin-bottom:12px;">
        <button class="pill-btn ${helpTab === "guide" ? "active" : ""}" data-help-tab="guide">📱 기본 사용법 · 현장 팁</button>
        <button class="pill-btn ${helpTab === "sheets" ? "active" : ""}" data-help-tab="sheets">📊 운영위원 시트 관리</button>
      </div>

      ${
        helpTab === "guide"
          ? `<div class="grid-2">
              <div class="box">
                <h3>1. 화면 이동 및 기본 버튼</h3>
                <ul class="clean-list">
                  <li><span class="tag">☰</span> <strong>목차 열기/닫기:</strong> 전체 15개 목차와 키워드 검색창을 열고 닫습니다.</li>
                  <li><span class="tag">↩ 돌아가기</span> 링크·목차·비상 대응으로 이동한 뒤 원래 보던 페이지로 복귀합니다.</li>
                  <li><span class="tag">📊 시트 관리</span> <strong>운영위원 전용</strong> Google Sheets 편집 화면으로 이동합니다.</li>
                  <li><span class="tag">🚨 비상 대응</span> 방해·비상 상황 시 11번 페이지로 즉시 이동합니다.</li>
                  <li><span class="tag">가+</span> / <span class="tag">🖨️ 인쇄</span> 글자 크기 전환 / 전체 매뉴얼 인쇄·PDF 저장.</li>
                  <li><span class="tag">← 이전</span> / <span class="tag">다음 →</span> 모바일은 하단 고정 바, PC는 상단 바에서 이동 (스와이프 지원).</li>
                </ul>
              </div>
              <div class="box">
                <h3>2. 현장 활용 편리 기능</h3>
                <ul class="clean-list">
                  <li><strong>지침 PDF 바로 열기:</strong> 본문의 파란색 지침 코드(<code>S-288</code> 등)를 누르면 원문 PDF 팝업이 열립니다.</li>
                  <li><strong>9번 주요 자산 · 모바일 카드형:</strong> 스마트폰에서는 카드로 자동 전환되며, <code>📞 전화 걸기</code> 터치 시 바로 통화 연결됩니다.</li>
                  <li><strong>체크리스트 임시 저장:</strong> 3번(정기 점검)·5번(청소 한/중) 체크 상태는 브라우저에 자동 저장됩니다.</li>
                  <li><strong>점검 이력 영구 기록:</strong> 3번 <code>점검 이력</code> 탭의 <code>시트에 점검 결과 기록 ↗</code> 또는 상단 <code>📊 시트 관리</code>에서 기록합니다.</li>
                </ul>
              </div>
            </div>`
          : `<div class="box" style="overflow-x:auto;">
              <h3>3. 운영위원용 Google Sheets 관리 및 이력 기준</h3>
              <div class="grid-2" style="margin-bottom:10px;">
                <div class="box box-soft">
                  <strong>권한 정책 (보안)</strong>
                  <ul class="clean-list" style="margin-top:6px;">
                    <li>일반 열람자(링크 보유자)는 <strong>보기 전용(뷰어)</strong>으로 제한됩니다.</li>
                    <li>공유 설정에 <strong>편집자로 등록된 운영위원 구글 계정</strong>으로 로그인된 경우에만 수정 가능합니다.</li>
                    <li>시트 수정·저장 후 매뉴얼을 <strong>새로고침(F5)</strong>하면 즉시 반영됩니다.</li>
                  </ul>
                </div>
                <div class="box box-warn">
                  <strong>시트 입력 시 주의사항</strong>
                  <ul class="clean-list" style="margin-top:6px;">
                    <li><strong>1행(제목 행) 수정 금지:</strong> 열 이름을 바꾸면 실시간 연동이 깨질 수 있습니다.</li>
                    <li><strong>달력·드롭다운 활용:</strong> 날짜 셀(<code>임명일자</code>, <code>점검일자</code>)은 더블클릭해 달력에서 선택하고, 구분·회중·상태는 드롭다운을 사용하세요.</li>
                  </ul>
                </div>
              </div>
              <table class="data-table">
                <thead>
                  <tr><th>시트 탭</th><th>열 구성 및 이력 관리 방법</th><th>매뉴얼 반영</th></tr>
                </thead>
                <tbody>
                  <tr><td><strong>운영위원회</strong></td><td><code>직책 | 회중 | 성명 | 연락처 | 임명일자(달력) | 상태(현임/종료)</code> — 교체 시 기존 행을 <strong>종료</strong>로 바꾸고 새 행 추가</td><td><code>현임</code>만 2번에 표시</td></tr>
                  <tr><td><strong>집회시간_윤번</strong></td><td><code>연도 | 회중명 | 주중집회 | 주말집회 | 월헌금액</code> — 윤번 변경 시 새 연도 행 추가</td><td>최신 연도만 2·4번에 표시</td></tr>
                  <tr><td><strong>월별윤번 · 윤번설정</strong></td><td>1~12월 당번 회중(드롭다운) 및 차기 윤번 예정일(달력) 관리</td><td>1·2·3번 반영</td></tr>
                  <tr><td><strong>재정기준 · 점검이력</strong></td><td>지출한도·정기고정비 / 점검일자(달력)·주기·점검회중·결과(드롭다운)</td><td>3·4번 반영</td></tr>
                  <tr><td><strong>자산_AS · 비품목록</strong></td><td>설비·A/S 연락처(<code>gid=265389772</code> 바로 열기 지원) 및 비품 구매 링크</td><td>8·9번 반영</td></tr>
                </tbody>
              </table>
            </div>`
      }
    `;
    container.querySelectorAll("[data-help-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        helpTab = btn.dataset.helpTab;
        renderHelp();
      });
    });
  }

  function renderAssets() {
    const container = document.getElementById("assetsContainer");
    if (!container) return;
    const cats = ["전체", ...new Set(D.assets.map((a) => a.category))];
    const q = assetSearchQuery.trim().toLowerCase();
    const filtered = D.assets.filter((a) => {
      if (selectedAssetCat !== "전체" && a.category !== selectedAssetCat) return false;
      if (assetPhoneOnly && (!a.phone || a.phone === "-")) return false;
      if (q) {
        const hay = `${a.category} ${a.name} ${a.vendor} ${a.cycle} ${a.note || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const activeSheetId = safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || "";
    const assetSheetUrl = activeSheetId
      ? `https://docs.google.com/spreadsheets/d/${activeSheetId}/htmlview/sheet?headers=true&gid=265389772`
      : "#";

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <div class="pill-group">
          ${cats
            .map(
              (cat) => `<button class="pill-btn ${cat === selectedAssetCat ? "active" : ""}" data-asset-cat="${cat}">${cat}</button>`
            )
            .join("")}
        </div>
        ${
          activeSheetId
            ? `<a class="nav-pill" href="${assetSheetUrl}" target="_blank" rel="noopener" style="text-decoration:none;white-space:nowrap;">📊 자산_AS 시트 보기 ↗</a>`
            : ""
        }
      </div>
      <div class="asset-tools">
        <input type="search" id="assetSearchInput" class="asset-search-input" placeholder="자산명·업체·점검주기 검색 (예: 정수기, 복사기, 010)" value="${assetSearchQuery.replace(/"/g, "&quot;")}" />
        <button type="button" id="assetPhoneOnlyBtn" class="pill-btn ${assetPhoneOnly ? "active" : ""}">📞 연락처 있는 자산만</button>
      </div>
      <div class="sheet-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>#</th>
              <th>구분</th>
              <th>자산명</th>
              <th>수량</th>
              <th>제조사</th>
              <th>모델규격</th>
              <th>설치일자</th>
              <th>구입금액</th>
              <th>점검·교체 주기</th>
              <th>업체담당자</th>
              <th>연락처</th>
              <th>비고</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (a, i) => `<tr>
                  <td class="sheet-row-num">${i + 1}</td>
                  <td style="white-space:nowrap;"><span class="tag">${a.category}</span></td>
                  <td style="white-space:nowrap;"><strong>${a.name}</strong></td>
                  <td style="text-align:center;">${a.qty || "-"}</td>
                  <td>${a.maker || "-"}</td>
                  <td>${a.model || "-"}</td>
                  <td style="white-space:nowrap;">${a.installedAt || "-"}</td>
                  <td style="white-space:nowrap;">${a.cost || "-"}</td>
                  <td>${a.cycle}</td>
                  <td style="white-space:nowrap;">${a.vendor}</td>
                  <td style="white-space:nowrap;">
                    ${
                      a.phone !== "-"
                        ? `<a href="tel:${a.phone}">${a.phone}</a><button class="copy-btn" data-copy="${a.phone}">복사</button>`
                        : "-"
                    }
                  </td>
                  <td>${linkifyPhones(a.note || "")}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="asset-cards">
        ${filtered
          .map((a, i) => {
            const details = [
              a.vendor && a.vendor !== "-" ? `업체·담당자: ${a.vendor}` : "",
              a.qty && a.qty !== "-" ? `수량: ${a.qty}` : "",
              a.maker && a.maker !== "-" ? `제조사: ${a.maker}` : "",
              a.model && a.model !== "-" ? `규격: ${a.model}` : "",
              a.installedAt && a.installedAt !== "-" ? `설치: ${a.installedAt}` : "",
              a.cost && a.cost !== "-" ? `금액: ${a.cost}` : "",
              a.note ? `비고: ${linkifyPhones(a.note)}` : ""
            ].filter(Boolean);
            return `<div class="asset-card">
              <div class="asset-card-head">
                <span class="tag">${a.category}</span>
                <span class="muted-xs">#${i + 1}</span>
              </div>
              <div class="asset-card-title">${a.name}</div>
              <div class="asset-card-rows">
                <div class="asset-card-row"><strong>점검·교체:</strong> ${a.cycle || "-"}</div>
              </div>
              ${
                a.phone && a.phone !== "-"
                  ? `<div class="asset-card-actions">
                      <a class="asset-call-btn" href="tel:${a.phone.replace(/[^0-9+]/g, "")}">📞 ${a.phone} 전화 걸기</a>
                      <button class="copy-btn" data-copy="${a.phone}">복사</button>
                    </div>`
                  : ""
              }
              ${
                details.length
                  ? `<details class="asset-more">
                      <summary>세부 정보 보기</summary>
                      <div class="asset-card-rows">${details.map((d) => `<div class="asset-card-row">${d}</div>`).join("")}</div>
                    </details>`
                  : ""
              }
            </div>`;
          })
          .join("")}
      </div>
      ${syncNote("자산_AS")}
    `;
    container.querySelectorAll("[data-asset-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedAssetCat = btn.dataset.assetCat;
        renderAssets();
      });
    });
    const searchInput = document.getElementById("assetSearchInput");
    searchInput?.addEventListener("input", (e) => {
      assetSearchQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderAssets();
      const nextInput = document.getElementById("assetSearchInput");
      if (nextInput) {
        nextInput.focus();
        if (typeof pos === "number") nextInput.setSelectionRange(pos, pos);
      }
    });
    document.getElementById("assetPhoneOnlyBtn")?.addEventListener("click", () => {
      assetPhoneOnly = !assetPhoneOnly;
      renderAssets();
    });
  }

  function renderEmergency() {
    const container = document.getElementById("emergencyContainer");
    if (!container) return;
    const keys = Object.keys(D.emergencyFlows);
    const active = D.emergencyFlows[selectedEmergency];

    container.innerHTML = `
      <div class="pill-group" style="margin-bottom:14px;">
        ${keys
          .map(
            (k) => `<button class="pill-btn ${k === selectedEmergency ? "active" : ""}" data-em="${k}">${D.emergencyFlows[k].title}</button>`
          )
          .join("")}
      </div>
      <div class="box box-${active.level}">
        <h3>${active.title} 대응 절차</h3>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
          ${active.steps
            .map(
              (st, idx) => `<div class="step-row">
                <div class="step-badge">${idx + 1}</div>
                <div style="font-size:14px;color:var(--text-main);">${st}</div>
              </div>`
            )
            .join("")}
        </div>
      </div>
    `;
    container.querySelectorAll("[data-em]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedEmergency = btn.dataset.em;
        renderEmergency();
      });
    });
    linkifyGuidelinesDOM(container);
  }

  function renderTOC() {
    let lastGroup = "";
    els.tocList.innerHTML = SLIDES.map((s, idx) => {
      let groupHTML = "";
      if (s.group !== lastGroup) {
        lastGroup = s.group;
        groupHTML = `<div class="toc-group-label">${s.group}</div>`;
      }
      return `${groupHTML}<button class="toc-item ${idx === currentIdx ? "active" : ""}" data-idx="${idx}" ${idx === currentIdx ? 'aria-current="page"' : ""}>
        <span class="toc-num">${String(idx + 1).padStart(2, "0")}</span>
        <span class="toc-icon" aria-hidden="true">${s.icon || "📄"}</span>
        <span>${s.title}</span>
      </button>`;
    }).join("");

    els.tocList.querySelectorAll(".toc-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        goTo(Number(btn.dataset.idx), { fromJump: true });
        els.sidebar.classList.remove("open");
      });
    });
  }

  function updateBackBtn() {
    if (!els.backBtn) return;
    if (!jumpHistory.length) {
      els.backBtn.hidden = true;
      return;
    }
    const targetIdx = jumpHistory[jumpHistory.length - 1];
    const targetMeta = SLIDES[targetIdx];
    const label = targetMeta ? `${targetIdx + 1}번 '${targetMeta.title}' 페이지로 돌아가기` : "원래 페이지로 돌아가기";
    els.backBtn.hidden = false;
    els.backBtn.title = label;
    els.backBtn.setAttribute("aria-label", label);
  }

  function goTo(idx, options = {}) {
    if (idx < 0 || idx >= SLIDES.length) return;
    const { pushHistory = true, fromJump = false, replaceHistory = false } = options;
    const prevIdx = currentIdx;
    if (fromJump && idx !== prevIdx && jumpHistory[jumpHistory.length - 1] !== prevIdx) {
      jumpHistory.push(prevIdx);
    }
    currentIdx = idx;
    const cards = els.viewport.querySelectorAll(".slide-card");
    cards.forEach((c, i) => c.classList.toggle("active", i === currentIdx));

    const meta = SLIDES[currentIdx];
    els.crumb.innerHTML = `${meta.group} &rsaquo; <strong>${meta.title}</strong>`;
    els.counter.textContent = `${currentIdx + 1} / ${SLIDES.length}`;
    els.progress.style.width = `${((currentIdx + 1) / SLIDES.length) * 100}%`;
    els.prevBtn.disabled = currentIdx === 0;
    els.nextBtn.disabled = currentIdx === SLIDES.length - 1;
    if (els.mSlideCounter) els.mSlideCounter.textContent = `${currentIdx + 1} / ${SLIDES.length}`;
    if (els.mPrevBtn) els.mPrevBtn.disabled = currentIdx === 0;
    if (els.mNextBtn) els.mNextBtn.disabled = currentIdx === SLIDES.length - 1;

    els.tocList.querySelectorAll(".toc-item").forEach((btn) => {
      const isActive = Number(btn.dataset.idx) === currentIdx;
      btn.classList.toggle("active", isActive);
      if (isActive) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    els.viewport.scrollTop = 0;
    const nextUrl = currentIdx === 0 ? location.pathname : `#${meta.id}`;
    if (replaceHistory) {
      history.replaceState({ idx: currentIdx }, "", nextUrl);
    } else if (pushHistory && currentIdx !== prevIdx) {
      history.pushState({ idx: currentIdx }, "", nextUrl);
    }
    updateBackBtn();
  }

  function runLiveSearch(query) {
    const q = query.trim().toLowerCase();
    const box = els.liveSearchResults;
    if (!q) {
      box.classList.remove("open");
      box.innerHTML = "";
      return;
    }
    const cards = els.viewport.querySelectorAll(".slide-card");
    const hits = [];
    cards.forEach((card, idx) => {
      const text = card.innerText.replace(/\s+/g, " ");
      const pos = text.toLowerCase().indexOf(q);
      if (pos !== -1) {
        const start = Math.max(0, pos - 20);
        const snippet = text.slice(start, pos + 55);
        hits.push({ idx, title: SLIDES[idx].title, snippet });
      }
    });
    box.classList.add("open");
    if (!hits.length) {
      box.innerHTML = `<div style="padding:8px 10px;font-size:12px;color:#94a3b8;">검색 결과 없음</div>`;
      return;
    }
    box.innerHTML = hits
      .map(
        (h) => `<button class="live-hit" type="button" data-jump="${h.idx}">
          <strong>${h.idx + 1}. ${h.title}</strong>
          <span>...${h.snippet}...</span>
        </button>`
      )
      .join("");
  }

  function applyFontMode() {
    document.body.classList.toggle("font-large", isFontLarge);
    els.fontBtn.textContent = isFontLarge ? "가-" : "가+";
  }

  function togglePresentMode() {
    const active = els.appShell.classList.toggle("present-mode");
    if (els.presentBtn) {
      els.presentBtn.textContent = active ? "목차 보기" : "발표 모드";
    }
    if (active && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!active && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function updateMenuToggleLabel() {
    if (!els.menuToggle) return;
    const isMobile = window.innerWidth <= 960;
    const isOpen = isMobile
      ? els.sidebar?.classList.contains("open")
      : !els.appShell?.classList.contains("sidebar-collapsed");
    els.menuToggle.textContent = "☰";
    els.menuToggle.setAttribute("aria-expanded", String(!!isOpen));
  }

  function toggleSidebarMenu() {
    if (window.innerWidth <= 960) {
      els.sidebar.classList.toggle("open");
    } else {
      els.appShell.classList.toggle("sidebar-collapsed");
    }
    updateMenuToggleLabel();
  }

  function closeSidebarMenu() {
    if (window.innerWidth <= 960) {
      els.sidebar.classList.remove("open");
    } else {
      els.appShell.classList.add("sidebar-collapsed");
    }
    updateMenuToggleLabel();
  }

  function bindGlobalEvents() {
    els.prevBtn?.addEventListener("click", () => goTo(currentIdx - 1));
    els.nextBtn?.addEventListener("click", () => goTo(currentIdx + 1));
    els.mPrevBtn?.addEventListener("click", () => goTo(currentIdx - 1));
    els.mNextBtn?.addEventListener("click", () => goTo(currentIdx + 1));
    els.mCounterBtn?.addEventListener("click", () => els.sidebar?.classList.add("open"));
    els.backBtn?.addEventListener("click", () => {
      if (!jumpHistory.length) return;
      const targetIdx = jumpHistory.pop();
      goTo(targetIdx, { pushHistory: true });
    });
    els.sosBtn?.addEventListener("click", () => {
      goTo(10, { fromJump: true }); // emergency slide
      els.sidebar?.classList.remove("open");
    });
    els.helpBtn?.addEventListener("click", () => {
      goTo(SLIDES.length - 1, { fromJump: true }); // help slide
      els.sidebar?.classList.remove("open");
    });
    window.addEventListener("popstate", (e) => {
      const stateIdx = typeof e.state?.idx === "number" ? e.state.idx : -1;
      const hashId = location.hash.replace("#", "");
      const hashIdx = SLIDES.findIndex((s) => s.id === hashId);
      const targetIdx = stateIdx >= 0 ? stateIdx : (hashIdx >= 0 ? hashIdx : 0);
      goTo(targetIdx, { replaceHistory: true });
    });
    els.fontBtn?.addEventListener("click", () => {
      isFontLarge = !isFontLarge;
      safeStorageSet("kh_font_large", isFontLarge ? "1" : "0");
      applyFontMode();
    });
    els.menuToggle?.addEventListener("click", toggleSidebarMenu);
    els.sidebarCloseBtn?.addEventListener("click", closeSidebarMenu);
    els.sidebarBackdrop?.addEventListener("click", closeSidebarMenu);
    window.addEventListener("resize", updateMenuToggleLabel);
    updateMenuToggleLabel();
    els.printBtn?.addEventListener("click", () => window.print());

    els.closeSheetsModal?.addEventListener("click", () => {
      els.sheetsModal.hidden = true;
    });

    els.sheetsModal.addEventListener("click", (e) => {
      if (e.target === els.sheetsModal) els.sheetsModal.hidden = true;
    });

    els.closeGuidelineModal.addEventListener("click", () => {
      els.guidelineModal.hidden = true;
    });

    els.guidelineModal.addEventListener("click", (e) => {
      if (e.target === els.guidelineModal) els.guidelineModal.hidden = true;
    });

    els.syncSheetBtn.addEventListener("click", async () => {
      const id = extractSheetId(els.sheetUrlInput.value);
      if (!id) {
        els.sheetSyncStatus.textContent = "Google Sheets URL 또는 ID를 입력해 주세요.";
        return;
      }
      safeStorageSet("kh_sheet_id", id);
      const ok = await syncFromGoogleSheets(id, false);
      if (ok) {
        updateSheetManageLink();
        els.sheetsModal.hidden = true;
      }
    });

    els.clearSheetBtn.addEventListener("click", () => {
      safeStorageRemove("kh_sheet_id");
      els.sheetUrlInput.value = "";
      updateSheetManageLink();
      els.sheetSyncStatus.textContent = "연동을 해제했습니다. 새로고침 시 기본 데이터로 돌아갑니다.";
      showToast("시트 연동 해제됨");
    });

    els.sidebarSearch?.addEventListener("input", (e) => runLiveSearch(e.target.value));

    document.addEventListener("click", (e) => {
      const resetBtn = e.target.closest("[data-reset-checks]");
      if (resetBtn) {
        safeStorageRemove("kh_manual_checks");
        buildSlidesHTML();
        renderCalendar();
        renderFinance();
        renderCleaning();
        renderSupplies();
        renderAssets();
        renderEmergency();
        renderGuidelines();
        renderHelp();
        goTo(currentIdx, { replaceHistory: true });
        showToast("체크리스트를 초기화했습니다.");
      }

      const openSheetsBtn = e.target.closest("[data-open-sheets]");
      if (openSheetsBtn) {
        const savedId = safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || "";
        els.sheetUrlInput.value = savedId;
        els.sheetSyncStatus.textContent = savedId ? `현재 연결된 시트 ID: ${savedId}` : "연결된 시트가 없습니다. (기본 내장 데이터 사용 중)";
        els.sheetsModal.hidden = false;
      }

      const jumpBtn = e.target.closest("[data-jump]");
      if (jumpBtn) {
        goTo(Number(jumpBtn.dataset.jump), { fromJump: true });
        els.sidebar.classList.remove("open");
        els.liveSearchResults.classList.remove("open");
      }

      const copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) copyText(copyBtn.dataset.copy);

      const gBtn = e.target.closest("[data-guideline]");
      if (gBtn) openGuideline(gBtn.dataset.guideline, "summary");

      const gModeBtn = e.target.closest("[data-gmode]");
      if (gModeBtn) openGuideline(gModeBtn.dataset.gcode, gModeBtn.dataset.gmode);
    });

    document.addEventListener("change", (e) => {
      if (e.target && e.target.matches("[data-check-key]")) {
        const key = e.target.dataset.checkKey;
        toggleCheck(key, e.target.checked);
        e.target.closest(".check-item")?.classList.toggle("done", e.target.checked);
        updateChecklistBadges();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goTo(currentIdx + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(currentIdx - 1);
      } else if (e.key === "Escape") {
        if (!els.guidelineModal.hidden) {
          els.guidelineModal.hidden = true;
        } else if (!els.sheetsModal.hidden) {
          els.sheetsModal.hidden = true;
        } else if (els.sidebar.classList.contains("open")) {
          els.sidebar.classList.remove("open");
        } else if (els.appShell.classList.contains("present-mode")) {
          togglePresentMode();
        }
      }
    });
  }

  function updateSheetManageLink() {
    if (!els.sheetManageBtn) return;
    const activeId = safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId || "";
    if (activeId) {
      els.sheetManageBtn.href = `https://docs.google.com/spreadsheets/d/${activeId}/edit`;
      els.sheetManageBtn.hidden = false;
    } else {
      els.sheetManageBtn.hidden = true;
    }
  }

  function init() {
    updateSheetManageLink();
    applyFontMode();
    renderTOC();
    buildSlidesHTML();
    renderCalendar();
    renderFinance();
    renderCleaning();
    renderSupplies();
    renderAssets();
    renderEmergency();
    renderGuidelines();
    renderHelp();
    bindGlobalEvents();

    const hashId = location.hash.replace("#", "");
    const hashIdx = SLIDES.findIndex((s) => s.id === hashId);
    goTo(hashIdx >= 0 ? hashIdx : 0, { replaceHistory: true });

    const activeSheetId = safeStorageGet("kh_sheet_id") || D.googleSheets?.spreadsheetId;
    if (activeSheetId) {
      syncFromGoogleSheets(activeSheetId, true);
    }
  }

  init();
})();
