(function () {
  "use strict";

  const PAGE_STYLE_ID = "pageOrientationStyle";
  const TOOLS_STYLE_ID = "sheetToolsStyle";
  const PORTRAIT_1X1_WRAPPER_ID = "portrait1x1Wrapper";

  let currentOrientation = "landscape";
  let userAdjustedMargin = false;
  let isDynamicRenderPage = false;

  // Stores parsed source structure per static/template .sheet
  const sheetModels = new Map();
  let flowCounter = 0;

  function injectStyles() {
    if (!document.getElementById(TOOLS_STYLE_ID)) {
      const style = document.createElement("style");
      style.id = TOOLS_STYLE_ID;
      style.textContent = `
        .toolbar select#sheetOrientation,
        .toolbar select#imgFormat {
          background: #334155;
          color: #f8fafc;
          border: 1px solid #475569;
          border-radius: 5px;
          padding: 5px 8px;
          font-size: 12.5px;
          cursor: pointer;
        }

        .img-export-group {
          display: inline-flex;
          align-items: stretch;
          border-radius: 6px;
          overflow: hidden;
        }

        .img-export-group button {
          border-radius: 0 !important;
          border-right: 1px solid #334155 !important;
        }

        .toolbar select#imgFormat {
          border-radius: 0;
          border: none;
          background: #334155;
          padding: 5px 6px;
          font-weight: 600;
        }

        .half, .quarter {
          min-width: 0;
          min-height: 0;
          overflow: hidden;
        }

        .q, .opts, .sub-opts, .sub-grid {
          overflow-wrap: break-word;
        }

        .opts .opt, .opts > span, .sub-opts > span, .sub-grid > span {
          min-width: 0;
          overflow-wrap: break-word;
        }

        .opts.flow-single-col {
          grid-template-columns: 1fr !important;
          gap: 1.5px 0 !important;
        }

        .opts.flow-two-col {
          grid-template-columns: 1fr 1fr !important;
          justify-content: stretch !important;
        }

        .opts.flow-two-col .opt {
          white-space: normal !important;
        }

        .opts.flow-four-col {
          grid-template-columns: repeat(4, minmax(0, auto)) !important;
          justify-content: space-between !important;
          gap: 1px 8px !important;
        }

        .opts.flow-four-col .opt {
          white-space: nowrap;
        }

        .flow-source-hidden {
          display: none !important;
        }

        .flow-cont-bar {
          display: flex;
          justify-content: space-between;
          font-weight: bold;
          border-bottom: 1px solid #000;
          padding-bottom: 2px;
          margin-bottom: 5px;
          font-size: 0.94em;
        }

        .flow-generated-sheet pre.code,
        body.view-portrait-1x1 pre.code,
        body.view-portrait pre.code {
          max-width: 100%;
          white-space: pre-wrap;
          word-break: break-word;
        }

        .flow-generated-sheet table.dry-run {
          table-layout: fixed;
          word-break: break-word;
        }

        /* Portrait 1x2 in single A4 sheet */
        body.view-portrait .sheet {
          width: 210mm;
          height: 297mm;
          grid-template-columns: 1fr;
          grid-template-rows: 1fr 1fr;
          column-gap: 0;
          row-gap: var(--portrait-gap, 9mm);
          padding: var(--portrait-pad, 7mm);
        }

        body.view-portrait .sheet > .half {
          min-height: 0;
          overflow: hidden;
        }

        body.view-portrait .sheet.show-divider::after {
          top: 50%;
          bottom: auto;
          left: 6mm;
          right: 6mm;
          width: auto;
          height: 0;
          border-left: none;
          border-top: 1px dashed #9ca3af;
        }

        body.view-portrait .sheet.sheet-4up {
          grid-template-columns: 1fr 1fr;
          grid-template-rows: 1fr 1fr;
          column-gap: 7mm;
          row-gap: 7mm;
        }

        body.view-portrait .sheet.sheet-4up.show-divider::after {
          top: 6mm;
          bottom: 6mm;
          left: 50%;
          right: auto;
          width: 0;
          height: auto;
          border-top: none;
          border-left: 1px dashed #9ca3af;
        }

        body.view-portrait .sheet.sheet-4up.show-divider::before {
          left: 6mm;
          right: 6mm;
          top: 50%;
          border-top: 1px dashed #9ca3af;
        }

        body.view-portrait .answer-key-sheet {
          width: 210mm;
        }

        body.view-portrait .answer-key-grid {
          grid-template-columns: repeat(4, 1fr);
        }

        /* Portrait 1x1: dynamic MCQ pages render directly into 210mm x 297mm half cells */
        body.view-portrait-1x1.dynamic-flow #sheetWrapper {
          position: fixed !important;
          left: -99999px !important;
          top: 0 !important;
          visibility: hidden !important;
          pointer-events: none !important;
          z-index: -1 !important;
        }

        body.view-portrait-1x1.dynamic-flow #sheetWrapper .sheet {
          width: 210mm !important;
          height: 594mm !important;
          grid-template-columns: 1fr !important;
          grid-template-rows: 297mm 297mm !important;
          column-gap: 0 !important;
          row-gap: 0 !important;
          padding: 0 !important;
        }

        body.view-portrait-1x1.dynamic-flow #sheetWrapper .sheet > .half {
          width: 210mm !important;
          height: 297mm !important;
          padding: var(--portrait-1x1-pad, 11mm) !important;
          min-height: 0 !important;
          overflow: hidden !important;
        }

        /* Portrait 1x1 visible sheets */
        body.view-portrait-1x1 .sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) {
          position: fixed !important;
          left: -99999px !important;
          top: 0 !important;
          visibility: hidden !important;
          pointer-events: none !important;
          z-index: -1 !important;
        }

        #${PORTRAIT_1X1_WRAPPER_ID} {
          display: none;
        }

        body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          padding: 20px;
        }

        body.view-portrait-1x1 .sheet.portrait-1x1-sheet {
          width: 210mm;
          height: 297mm;
          grid-template-columns: 1fr;
          grid-template-rows: 1fr;
          column-gap: 0;
          row-gap: 0;
          padding: var(--portrait-1x1-pad, 11mm);
          font-size: var(--font-size, 9pt);
          line-height: var(--line-height, 1.32);
        }

        body.view-portrait-1x1 .sheet.portrait-1x1-sheet::after,
        body.view-portrait-1x1 .sheet.portrait-1x1-sheet::before {
          display: none !important;
          content: none !important;
        }

        body.view-portrait-1x1 .sheet.portrait-1x1-sheet > .half,
        body.view-portrait-1x1 .sheet.portrait-1x1-sheet > .quarter {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          overflow: hidden;
        }

        body.view-portrait-1x1 .sheet.portrait-1x1-sheet .ak-box {
          margin-top: auto;
        }

        body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} .answer-key-sheet {
          width: 210mm;
          display: block;
          padding: var(--portrait-1x1-pad, 11mm);
        }

        body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} .answer-key-grid {
          grid-template-columns: repeat(4, 1fr);
        }

        body.exporting-image .sheet,
        body.exporting-image .answer-key-sheet {
          box-shadow: none !important;
        }

        body.exporting-image [contenteditable="true"] {
          outline: none !important;
          background: transparent !important;
        }

        @media print {
          .flow-source-hidden {
            display: none !important;
          }
          body.view-portrait .sheet {
            width: 210mm !important;
            height: 297mm !important;
          }
          body.view-portrait .answer-key-sheet.visible {
            width: 210mm !important;
          }
          body.view-portrait-1x1 .sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) {
            display: none !important;
          }
          body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} {
            padding: 0 !important;
            gap: 0 !important;
          }
          body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} .sheet.portrait-1x1-sheet {
            box-shadow: none !important;
            width: 210mm !important;
            height: 297mm !important;
            page-break-after: always;
            break-after: page;
          }
          body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} .sheet.portrait-1x1-sheet:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          body.view-portrait-1x1 #${PORTRAIT_1X1_WRAPPER_ID} .answer-key-sheet.visible {
            box-shadow: none !important;
            width: 210mm !important;
            page-break-before: always;
            break-before: page;
          }
        }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById(PAGE_STYLE_ID)) {
      const pageStyle = document.createElement("style");
      pageStyle.id = PAGE_STYLE_ID;
      pageStyle.textContent = "@page { size: A4 landscape; margin: 0; }";
      document.head.appendChild(pageStyle);
    }
  }

  function updatePageOrientationCSS(mode) {
    const isAnyPortrait = mode === "portrait" || mode === "portrait-1x1";
    const pageStyle = document.getElementById(PAGE_STYLE_ID);
    if (pageStyle) {
      pageStyle.textContent = isAnyPortrait
        ? "@page { size: A4 portrait; margin: 0; }"
        : "@page { size: A4 landscape; margin: 0; }";
    }
    const printBtn = document.querySelector('.toolbar button[onclick*="window.print"]');
    if (printBtn) {
      if (mode === "portrait") {
        printBtn.textContent = "Print / Save PDF (A4 Portrait 1×2)";
      } else if (mode === "portrait-1x1") {
        printBtn.textContent = "Print / Save PDF (A4 Portrait 1×1)";
      } else {
        printBtn.textContent = "Print / Save PDF (A4 Landscape)";
      }
    }
  }

  function syncPortraitVars() {
    const marginInput = document.getElementById("pageMargin");
    const root = document.documentElement;
    if (marginInput) {
      const m = parseFloat(marginInput.value) || 8;
      root.style.setProperty("--portrait-pad", (userAdjustedMargin ? m : Math.min(m, 8)) + "mm");
      root.style.setProperty("--portrait-gap", (userAdjustedMargin ? Math.max(6, m) : 9) + "mm");
      root.style.setProperty("--portrait-1x1-pad", (userAdjustedMargin ? m : Math.max(m, 10)) + "mm");
    }
  }

  function adaptOptionsLayout(container, allowFourCol) {
    container.querySelectorAll(".opts").forEach((optsEl) => {
      optsEl.classList.remove("flow-four-col", "flow-two-col", "flow-single-col");
      if (optsEl.classList.contains("single-col")) return;

      if (allowFourCol && !optsEl.classList.contains("two-col")) {
        optsEl.classList.add("flow-four-col");
        if (optsEl.scrollWidth <= optsEl.clientWidth + 1) {
          return;
        }
        optsEl.classList.remove("flow-four-col");
      }

      if (optsEl.scrollWidth > optsEl.clientWidth + 1) {
        if (optsEl.classList.contains("four-col")) {
          optsEl.classList.add("flow-two-col");
        }
        if (optsEl.scrollWidth > optsEl.clientWidth + 1) {
          optsEl.classList.remove("flow-two-col");
          optsEl.classList.add("flow-single-col");
        }
      }
    });
  }

  function normalizeInlineOptionOverflow() {
    const scope =
      currentOrientation === "portrait-1x1"
        ? document.getElementById(PORTRAIT_1X1_WRAPPER_ID)
        : document;
    if (!scope) return;
    const allowFourCol = currentOrientation === "portrait" || currentOrientation === "portrait-1x1";
    scope.querySelectorAll(".sheet:not(.hidden):not(.flow-source-hidden):not(.sheet-4up)").forEach((sh) => {
      adaptOptionsLayout(sh, allowFourCol);
    });
  }

  function clearFlowSheets() {
    document.querySelectorAll(".flow-generated-sheet").forEach((el) => el.remove());
    document.querySelectorAll(".flow-source-hidden").forEach((el) => {
      el.classList.remove("flow-source-hidden");
    });
  }

  function unwrapContainerChildren(el) {
    const out = [];
    Array.from(el.children).forEach((child) => {
      if (child.id === "col1" || child.id === "col2") {
        Array.from(child.children).forEach((gc) => out.push(gc));
      } else {
        out.push(child);
      }
    });
    return out;
  }

  function isHeaderElement(el) {
    return (
      el.classList.contains("exam-title") ||
      el.classList.contains("meta-row") ||
      el.classList.contains("attempt-note") ||
      el.classList.contains("student-row")
    );
  }

  function isContinuationHeader(el) {
    if (!el.classList.contains("sub-note")) return false;
    return /continued/i.test(el.textContent);
  }

  function isStickySectionHeader(el, nextEl) {
    if (el.classList.contains("group-title") || el.classList.contains("group-sub") || el.classList.contains("sec-label")) {
      return true;
    }
    if (el.classList.contains("sec-head") && nextEl) {
      return (
        nextEl.classList.contains("q") ||
        nextEl.classList.contains("sub-grid") ||
        nextEl.classList.contains("opts")
      );
    }
    return false;
  }

  function extractSheetModel(sheet) {
    if (!sheet.dataset.flowId) {
      sheet.dataset.flowId = "flow-sheet-" + ++flowCounter;
    }

    const is4Up = sheet.classList.contains("sheet-4up");
    const cells = Array.from(sheet.querySelectorAll(is4Up ? ".quarter" : ".half"));
    if (!cells.length) return null;

    // Detect 2-up duplicate (identical left & right halves, or 4-up identical quarters)
    const texts = cells.map((c) => c.textContent.replace(/\s+/g, " ").trim());
    const isDuplicate = cells.length >= 2 && texts.every((t) => t === texts[0]);

    const activeCells = isDuplicate ? [cells[0]] : cells;
    const headers = [];
    const items = [];
    let titleText = "";

    activeCells.forEach((cell, cellIdx) => {
      const children = unwrapContainerChildren(cell);
      children.forEach((child) => {
        if (child.classList.contains("exam-title") && !titleText) {
          titleText = child.textContent.trim();
        }
        if (cellIdx === 0 && isHeaderElement(child)) {
          headers.push(child);
        } else if (cellIdx === 0 && child.classList.contains("sub-note") && !isContinuationHeader(child)) {
          headers.push(child);
        } else if (cellIdx > 0 && (isHeaderElement(child) || isContinuationHeader(child))) {
          // Skip duplicated continuation header from original right half
        } else {
          items.push(child);
        }
      });
    });

    return {
      flowId: sheet.dataset.flowId,
      is4Up,
      isDuplicate,
      headers,
      items,
      titleText: titleText || document.title || "Question Paper",
    };
  }

  function buildUnits(items) {
    const units = [];
    let i = 0;
    while (i < items.length) {
      const group = [];
      while (i < items.length && isStickySectionHeader(items[i], items[i + 1])) {
        group.push(items[i]);
        i++;
      }
      if (i < items.length) {
        group.push(items[i]);
        i++;
      }
      if (group.length) {
        units.push(group);
      }
    }
    return units;
  }

  function syncCloneToSource(cloneNode, sourceNode) {
    cloneNode.addEventListener("input", () => {
      sourceNode.innerHTML = cloneNode.innerHTML;
    });
  }

  function cloneBlockForFlow(srcNode, isEditable) {
    const clone = srcNode.cloneNode(true);
    if (clone.id === "akBox") {
      clone.removeAttribute("id");
    }
    clone.querySelectorAll("[id]").forEach((el) => {
      if (el.id === "akBox" || el.id === "col1" || el.id === "col2") {
        el.removeAttribute("id");
      }
    });
    if (isEditable) {
      syncCloneToSource(clone, srcNode);
    }
    return clone;
  }

  function sheetHasOverflow(sheet) {
    const cells = Array.from(sheet.querySelectorAll(".half, .quarter"));
    if (!cells.length) return false;
    return cells.some((c) => c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2);
  }

  function fitSingleOversizedUnit(cell, minPt) {
    const cs = getComputedStyle(cell);
    const basePx = parseFloat(cs.fontSize) || 12;
    let currentPt = basePx * 0.75;
    let currentLH = parseFloat(cs.lineHeight) / basePx;
    if (!Number.isFinite(currentLH) || currentLH < 1.05 || currentLH > 2.4) {
      currentLH = 1.25;
    }

    for (let step = 0; step < 30; step++) {
      if (cell.scrollHeight <= cell.clientHeight + 1 && cell.scrollWidth <= cell.clientWidth + 1) {
        break;
      }
      currentPt = Math.max(minPt, +(currentPt - 0.25).toFixed(2));
      currentLH = Math.max(1.08, +(currentLH - 0.02).toFixed(3));
      cell.style.fontSize = currentPt + "pt";
      cell.style.lineHeight = String(currentLH);
      if (currentPt <= minPt) break;
    }
  }

  function createFlowSheet(flowId, showDivider, is1x1) {
    const sh = document.createElement("div");
    sh.className = "sheet flow-generated-sheet" + (showDivider && !is1x1 ? " show-divider" : "");
    if (is1x1) {
      sh.classList.add("portrait-1x1-sheet");
    }
    sh.dataset.flowFor = flowId;
    return sh;
  }

  function createFlowCell(isEditable) {
    const cell = document.createElement("div");
    cell.className = "half";
    if (isEditable) {
      cell.contentEditable = "true";
    }
    return cell;
  }

  function reflowStaticSheets() {
    clearFlowSheets();
    if (isDynamicRenderPage) return;

    const showDividerEl = document.getElementById("toggleDivider");
    const showDivider = showDividerEl ? showDividerEl.checked : true;
    const is1x1 = currentOrientation === "portrait-1x1";
    const allowFourCol = currentOrientation === "portrait" || is1x1;

    const sourceSheets = Array.from(
      document.querySelectorAll(`.sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) .sheet:not(.flow-generated-sheet)`)
    );

    sourceSheets.forEach((srcSheet) => {
      if (srcSheet.classList.contains("hidden")) return;

      // Refresh model (in case layoutMode or toggleAnswers changed source DOM)
      const model = extractSheetModel(srcSheet);
      if (!model) return;
      sheetModels.set(model.flowId, model);

      const hasTwoUpClass = srcSheet.classList.contains("two-up");
      const anyEditable = Array.from(srcSheet.querySelectorAll(".half, .quarter")).some((c) => c.isContentEditable);

      // In Landscape 2x1 or Portrait 1x2, check if original sheet fits cleanly without overflow
      if (!is1x1) {
        adaptOptionsLayout(srcSheet, allowFourCol);
        if (!sheetHasOverflow(srcSheet)) {
          return;
        }
      }

      // Need flexible flow! Hide source sheet and insert generated flowed sheets right after it.
      const units = buildUnits(model.items);
      const generatedSheets = [];
      let currentSheet = null;
      let currentCell = null;
      let cellIndex = 0;
      let placedUnitsInCell = 0;

      const startNewCell = () => {
        if (is1x1 || cellIndex % 2 === 0) {
          currentSheet = createFlowSheet(model.flowId, showDivider, is1x1);
          if (hasTwoUpClass && !is1x1) {
            // Do not lock 7.3pt !important when flowing due to overflow
          }
          srcSheet.parentNode.insertBefore(currentSheet, srcSheet.nextSibling);
          // Keep sheets in order after srcSheet
          if (generatedSheets.length > 0) {
            const last = generatedSheets[generatedSheets.length - 1];
            last.parentNode.insertBefore(currentSheet, last.nextSibling);
          }
          generatedSheets.push(currentSheet);
        }
        currentCell = createFlowCell(anyEditable);
        currentSheet.appendChild(currentCell);
        placedUnitsInCell = 0;

        if (cellIndex === 0) {
          model.headers.forEach((h) => currentCell.appendChild(cloneBlockForFlow(h, anyEditable)));
        } else {
          const cont = document.createElement("div");
          cont.className = "flow-cont-bar";
          cont.innerHTML = `<span>${model.titleText} (Continued)</span><span></span>`;
          currentCell.appendChild(cont);
        }
        cellIndex++;
      };

      srcSheet.classList.add("flow-source-hidden");
      startNewCell();

      units.forEach((unit) => {
        const clonedUnit = unit.map((n) => cloneBlockForFlow(n, anyEditable));
        clonedUnit.forEach((n) => currentCell.appendChild(n));
        adaptOptionsLayout(currentCell, allowFourCol);

        const overflows = currentCell.scrollHeight > currentCell.clientHeight + 1;
        if (overflows && placedUnitsInCell > 0) {
          clonedUnit.forEach((n) => currentCell.removeChild(n));
          startNewCell();
          const reCloned = unit.map((n) => cloneBlockForFlow(n, anyEditable));
          reCloned.forEach((n) => currentCell.appendChild(n));
          adaptOptionsLayout(currentCell, allowFourCol);
        }

        if (currentCell.scrollHeight > currentCell.clientHeight + 1 || currentCell.scrollWidth > currentCell.clientWidth + 1) {
          fitSingleOversizedUnit(currentCell, 6);
        }
        placedUnitsInCell++;
      });

      // If this was a 2-up duplicate paper (like Class 8 Third Term Set A/B) and the single copy fit into 1 half
      // in non-1x1 mode, duplicate it into the second half of the same sheet!
      if (model.isDuplicate && !is1x1 && cellIndex === 1 && currentSheet) {
        const secondHalf = currentCell.cloneNode(true);
        currentSheet.appendChild(secondHalf);
      }
    });
  }

  function removePortrait1x1Wrapper() {
    const existing = document.getElementById(PORTRAIT_1X1_WRAPPER_ID);
    if (existing) existing.remove();
  }

  function isRoughWorkCell(cell) {
    const note = cell.querySelector(".sub-note");
    if (!note) return false;
    return note.textContent.includes("Rough Work") && cell.querySelectorAll(".q").length === 0;
  }

  function buildPortrait1x1ForDynamicAndGenerated() {
    removePortrait1x1Wrapper();
    if (currentOrientation !== "portrait-1x1") return;

    syncPortraitVars();

    const wrapper = document.createElement("div");
    wrapper.className = "sheet-wrapper";
    wrapper.id = PORTRAIT_1X1_WRAPPER_ID;

    if (isDynamicRenderPage) {
      const sourceSheets = Array.from(
        document.querySelectorAll(`.sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) .sheet:not(.hidden)`)
      );
      sourceSheets.forEach((srcSheet) => {
        Array.from(srcSheet.querySelectorAll(".half")).forEach((srcCell) => {
          if (isRoughWorkCell(srcCell)) return;
          const singleSheet = document.createElement("div");
          singleSheet.className = "sheet portrait-1x1-sheet";

          const cloneCell = srcCell.cloneNode(true);
          cloneCell.classList.remove("portrait-compact");
          if (srcCell.isContentEditable) {
            cloneCell.contentEditable = "true";
          }
          cloneCell.addEventListener("input", () => {
            srcCell.innerHTML = cloneCell.innerHTML;
          });
          singleSheet.appendChild(cloneCell);
          wrapper.appendChild(singleSheet);
        });
      });
    } else {
      // Static/template pages already generated .flow-generated-sheet with .portrait-1x1-sheet
      const flowedSheets = Array.from(document.querySelectorAll(".flow-generated-sheet.portrait-1x1-sheet"));
      flowedSheets.forEach((sh) => wrapper.appendChild(sh));
    }

    const visibleAk = document.querySelector(
      `.sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) .answer-key-sheet.visible`
    );
    if (visibleAk) {
      const akClone = visibleAk.cloneNode(true);
      akClone.removeAttribute("id");
      akClone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      wrapper.appendChild(akClone);
    }

    const firstWrapper = document.querySelector(".sheet-wrapper");
    if (firstWrapper && firstWrapper.parentNode) {
      firstWrapper.parentNode.insertBefore(wrapper, firstWrapper);
    } else {
      document.body.appendChild(wrapper);
    }

    normalizeInlineOptionOverflow();
  }

  function refreshActiveLayout() {
    syncPortraitVars();

    if (isDynamicRenderPage) {
      removePortrait1x1Wrapper();
      if (currentOrientation === "portrait-1x1") {
        buildPortrait1x1ForDynamicAndGenerated();
      } else {
        normalizeInlineOptionOverflow();
      }
      return;
    }

    removePortrait1x1Wrapper();
    reflowStaticSheets();
    if (currentOrientation === "portrait-1x1") {
      buildPortrait1x1ForDynamicAndGenerated();
    } else {
      normalizeInlineOptionOverflow();
    }
  }

  function applyOrientation(mode) {
    currentOrientation = mode === "portrait" || mode === "portrait-1x1" ? mode : "landscape";
    document.body.classList.toggle("view-portrait", currentOrientation === "portrait");
    document.body.classList.toggle("view-portrait-1x1", currentOrientation === "portrait-1x1");
    document.body.classList.toggle("dynamic-flow", isDynamicRenderPage);
    updatePageOrientationCSS(currentOrientation);
    syncPortraitVars();

    if (typeof window.render === "function") {
      window.render();
    } else if (typeof window.renderLayout === "function") {
      window.renderLayout();
    }

    requestAnimationFrame(() => refreshActiveLayout());
  }

  function loadHtml2Canvas() {
    if (typeof window.html2canvas === "function") {
      return Promise.resolve(window.html2canvas);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-h2c-loader="1"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(window.html2canvas));
        existing.addEventListener("error", () => reject(new Error("Failed to load html2canvas.")));
        return;
      }
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      s.dataset.h2cLoader = "1";
      s.onload = () => {
        if (typeof window.html2canvas === "function") resolve(window.html2canvas);
        else reject(new Error("html2canvas unavailable."));
      };
      s.onerror = () => reject(new Error("Could not load html2canvas library."));
      document.head.appendChild(s);
    });
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Failed to encode image."))),
        mime,
        quality
      );
    });
  }

  async function exportToImage() {
    const btn = document.getElementById("exportImgBtn");
    const formatSel = document.getElementById("imgFormat");
    const fmt = formatSel ? formatSel.value : "png";
    const ext = fmt === "jpeg" ? "jpg" : "png";
    const mime = fmt === "jpeg" ? "image/jpeg" : "image/png";

    let targets;
    if (currentOrientation === "portrait-1x1") {
      const pWrapper = document.getElementById(PORTRAIT_1X1_WRAPPER_ID);
      targets = pWrapper
        ? Array.from(pWrapper.querySelectorAll(".sheet.portrait-1x1-sheet, .answer-key-sheet.visible"))
        : [];
    } else {
      targets = Array.from(
        document.querySelectorAll(
          `.sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) .sheet:not(.hidden):not(.flow-source-hidden), .sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID}) .answer-key-sheet.visible`
        )
      );
    }

    if (!targets.length) {
      alert("No visible sheet found to export.");
      return;
    }

    const origText = btn ? btn.textContent : "Export Image";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Exporting...";
    }

    try {
      const h2c = await loadHtml2Canvas();
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
      document.body.classList.add("exporting-image");
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const baseName = (document.title || "question-paper")
        .replace(/[^a-z0-9\-_ &]/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      const orientTag =
        currentOrientation === "portrait"
          ? " (Portrait 1x2)"
          : currentOrientation === "portrait-1x1"
            ? " (Portrait 1x1)"
            : "";

      for (let i = 0; i < targets.length; i++) {
        const el = targets[i];
        const rect = el.getBoundingClientRect();
        const canvas = await h2c(el, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: false,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          scrollX: -window.scrollX,
          scrollY: -window.scrollY,
        });

        const blob = await canvasToBlob(canvas, mime, 0.95);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const suffix = targets.length > 1 ? ` - Page ${i + 1}` : "";
        a.href = url;
        a.download = `${baseName}${orientTag}${suffix}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        if (i < targets.length - 1) {
          await new Promise((r) => setTimeout(r, 180));
        }
      }
    } catch (err) {
      alert("Image export failed: " + (err && err.message ? err.message : err));
    } finally {
      document.body.classList.remove("exporting-image");
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  }

  function wrapDynamicRender() {
    if (typeof window.render === "function" && !document.getElementById("col1")) {
      isDynamicRenderPage = true;
      document.body.classList.add("dynamic-flow");
      const origRender = window.render;
      window.render = function () {
        origRender.apply(this, arguments);
        if (currentOrientation === "portrait-1x1") {
          requestAnimationFrame(() => buildPortrait1x1ForDynamicAndGenerated());
        } else {
          requestAnimationFrame(() => normalizeInlineOptionOverflow());
        }
      };
    }
  }

  function wrapExportToWord() {
    if (typeof window.exportToWord !== "function") return;
    const origExport = window.exportToWord;
    window.exportToWord = function () {
      // Temporarily mark .flow-source-hidden as .hidden so original exportToWord skips them
      const srcHidden = Array.from(document.querySelectorAll(".flow-source-hidden"));
      srcHidden.forEach((el) => el.classList.add("hidden"));
      const p11Wrapper = document.getElementById(PORTRAIT_1X1_WRAPPER_ID);
      const otherWrappers = Array.from(document.querySelectorAll(`.sheet-wrapper:not(#${PORTRAIT_1X1_WRAPPER_ID})`));
      if (currentOrientation === "portrait-1x1" && p11Wrapper) {
        otherWrappers.forEach((w) => w.classList.add("hidden"));
      }
      try {
        return origExport.apply(this, arguments);
      } finally {
        srcHidden.forEach((el) => el.classList.remove("hidden"));
        otherWrappers.forEach((w) => w.classList.remove("hidden"));
      }
    };
  }

  function setupToolbar() {
    const toolbar = document.querySelector(".toolbar");
    if (!toolbar) return;

    // Expand Font & Spacing sliders so users can test/use any text size
    const fontSizeEl = document.getElementById("fontSize");
    if (fontSizeEl) {
      const origVal = fontSizeEl.getAttribute("value") || fontSizeEl.value;
      fontSizeEl.min = "7";
      fontSizeEl.max = "18";
      fontSizeEl.step = "0.05";
      fontSizeEl.value = origVal;
    }
    const lineHeightEl = document.getElementById("lineHeight");
    if (lineHeightEl) {
      lineHeightEl.min = "1.05";
      lineHeightEl.max = "2.0";
    }

    const spacer = toolbar.querySelector(".spacer");
    if (!document.getElementById("sheetOrientation")) {
      const orientLabel = document.createElement("label");
      orientLabel.innerHTML = `
        Sheet:
        <select id="sheetOrientation" title="Switch sheet orientation">
          <option value="landscape" selected>Landscape (2&times;1)</option>
          <option value="portrait">Portrait (1&times;2)</option>
          <option value="portrait-1x1">Portrait (1&times;1)</option>
        </select>
      `;
      if (spacer) toolbar.insertBefore(orientLabel, spacer);
      else toolbar.appendChild(orientLabel);

      document.getElementById("sheetOrientation").addEventListener("change", (e) => {
        applyOrientation(e.target.value);
      });
    }

    if (!document.getElementById("exportImgBtn")) {
      const group = document.createElement("span");
      group.className = "img-export-group";
      group.innerHTML = `
        <button type="button" class="secondary" id="exportImgBtn">Export Image</button>
        <select id="imgFormat" title="Image format" aria-label="Image format">
          <option value="png" selected>.png</option>
          <option value="jpeg">.jpg</option>
        </select>
      `;

      const wordBtn = document.getElementById("exportWordBtn");
      const printBtn = toolbar.querySelector('button[onclick*="window.print"]');
      if (wordBtn && wordBtn.nextSibling) {
        toolbar.insertBefore(group, wordBtn.nextSibling);
      } else if (printBtn) {
        toolbar.insertBefore(group, printBtn);
      } else {
        toolbar.appendChild(group);
      }

      document.getElementById("exportImgBtn").addEventListener("click", exportToImage);
    }

    const scheduleReflow = () => {
      requestAnimationFrame(() => refreshActiveLayout());
    };

    if (fontSizeEl) fontSizeEl.addEventListener("input", scheduleReflow);
    if (lineHeightEl) lineHeightEl.addEventListener("input", scheduleReflow);

    const pageMarginEl = document.getElementById("pageMargin");
    if (pageMarginEl) {
      pageMarginEl.addEventListener("input", () => {
        userAdjustedMargin = true;
        scheduleReflow();
      });
    }

    ["layoutMode", "setSelect", "toggleAnswers"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", scheduleReflow);
    });

    ["shuffleQBtn", "shuffleOBtn", "shuffleBothBtn", "resetBtn", "editBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", scheduleReflow);
    });

    const toggleDivider = document.getElementById("toggleDivider");
    if (toggleDivider) {
      toggleDivider.addEventListener("change", () => {
        document.querySelectorAll(".sheet").forEach((s) => {
          s.classList.toggle("show-divider", toggleDivider.checked);
        });
      });
    }
  }

  function init() {
    injectStyles();
    wrapDynamicRender();
    wrapExportToWord();
    setupToolbar();
    if (!isDynamicRenderPage) {
      requestAnimationFrame(() => refreshActiveLayout());
    }
  }

  window.exportToImage = exportToImage;
  window.setSheetOrientation = applyOrientation;
  window.refreshSheetFlow = refreshActiveLayout;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
