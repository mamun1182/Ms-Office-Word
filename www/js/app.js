(function () {
  const editor = document.getElementById("editorPage");
  const docTitle = document.getElementById("docTitle");
  const wordCountLabel = document.getElementById("wordCountLabel");
  const saveStatusLabel = document.getElementById("saveStatusLabel");
  const modalOverlay = document.getElementById("modalOverlay");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");

  const STORAGE_KEY = "bwo_saved_docs_v1";
  let currentDocId = localStorage.getItem("bwo_active_id") || null;

  // ১. রিবন ট্যাব পরিবর্তন
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  // ২. টেক্সট ফরম্যাটিং কমান্ড (B, I, U, Align, List ইত্যাদি)
  function execCmd(cmd, val = null) {
    editor.focus();
    document.execCommand(cmd, false, val);
    updateFormatStates();
    updateStats();
  }

  document.querySelectorAll(".fmt-btn").forEach((btn) => {
    btn.addEventListener("click", () => execCmd(btn.dataset.cmd));
  });

  document.getElementById("undoBtn").onclick = () => execCmd("undo");
  document.getElementById("redoBtn").onclick = () => execCmd("redo");

  document.getElementById("fontFamilySelect").onchange = (e) => execCmd("fontName", e.target.value);
  document.getElementById("fontSizeSelect").onchange = (e) => execCmd("fontSize", e.target.value);
  document.getElementById("headingSelect").onchange = (e) => execCmd("formatBlock", e.target.value);
  document.getElementById("foreColorInput").oninput = (e) => execCmd("foreColor", e.target.value);
  document.getElementById("hiliteColorInput").oninput = (e) => execCmd("hiliteColor", e.target.value);

  function updateFormatStates() {
    document.querySelectorAll(".fmt-btn").forEach((btn) => {
      try {
        btn.classList.toggle("active-fmt", document.queryCommandState(btn.dataset.cmd));
      } catch (_) {}
    });
  }
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === editor) updateFormatStates();
  });

  // ৩. পেজ লেআউট (A4, Legal, Stamp মার্জিন, লাইন স্পেস, জুম)
  const paperSizeSelect = document.getElementById("paperSizeSelect");
  const marginSelect = document.getElementById("marginSelect");
  const lineHeightSelect = document.getElementById("lineHeightSelect");
  const zoomSelect = document.getElementById("zoomSelect");

  function applyPageClasses() {
    editor.className = `paper size-${paperSizeSelect.value} margin-${marginSelect.value}`;
    editor.style.lineHeight = lineHeightSelect.value;
    const z = Number(zoomSelect.value);
    editor.style.transform = z === 1 ? "none" : `scale(${z})`;
  }
  [paperSizeSelect, marginSelect, lineHeightSelect, zoomSelect].forEach((el) => {
    el.onchange = applyPageClasses;
  });

  // মোবাইল স্ক্রিনে শুরুতে পেজ সুন্দরভাবে ফিট করার জন্য জুম সেট
  if (window.innerWidth < 600) {
    zoomSelect.value = "0.65";
    applyPageClasses();
  }

  // ৪. শব্দ ও অক্ষর গণনা
  function updateStats() {
    const txt = (editor.innerText || "").trim();
    const words = txt ? txt.split(/\s+/).length : 0;
    wordCountLabel.textContent = `শব্দ: ${words} | অক্ষর: ${txt.length}`;
  }
  editor.addEventListener("input", () => {
    saveStatusLabel.textContent = "অসংরক্ষিত পরিবর্তন...";
    updateStats();
  });

  // ৫. ইনসার্ট টুলস (টেবিল, ছবি, দাগ, পেজ ব্রেক, তারিখ, স্বাক্ষর)
  function openModal(title, htmlOrNode) {
    modalTitle.textContent = title;
    modalBody.innerHTML = "";
    if (typeof htmlOrNode === "string") modalBody.innerHTML = htmlOrNode;
    else modalBody.appendChild(htmlOrNode);
    modalOverlay.classList.remove("hidden");
  }
  document.getElementById("closeModalBtn").onclick = () => modalOverlay.classList.add("hidden");

  document.getElementById("insertTableBtn").onclick = () => {
    openModal(
      "টেবিল যোগ করুন",
      `<label>সারি (Rows): <input type="number" id="tblRows" value="3" min="1" max="20" class="tool-select"/></label>
       <label>কলাম (Columns): <input type="number" id="tblCols" value="3" min="1" max="10" class="tool-select"/></label>
       <button id="confirmTblBtn" class="q-btn save-btn" style="padding:10px;">টেবিল বসান</button>`
    );
    document.getElementById("confirmTblBtn").onclick = () => {
      const r = Math.min(20, Math.max(1, Number(document.getElementById("tblRows").value) || 3));
      const c = Math.min(10, Math.max(1, Number(document.getElementById("tblCols").value) || 3));
      let html = "<table><tbody>";
      for (let i = 0; i < r; i++) {
        html += "<tr>" + "<td>লিখুন</td>".repeat(c) + "</tr>";
      }
      html += "</tbody></table><p><br></p>";
      modalOverlay.classList.add("hidden");
      execCmd("insertHTML", html);
    };
  };

  document.getElementById("insertImgInput").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 550;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        execCmd("insertHTML", `<p><img src="${pngUrl}" alt="image" /></p>`);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  document.getElementById("insertHrBtn").onclick = () => execCmd("insertHTML", "<hr/><p><br></p>");
  document.getElementById("insertPageBreakBtn").onclick = () =>
    execCmd("insertHTML", '<hr class="page-break"/><p><br></p>');
  document.getElementById("insertDateBtn").onclick = () => {
    const d = new Date().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
    execCmd("insertText", d);
  };
  document.getElementById("insertSignBtn").onclick = () =>
    execCmd(
      "insertHTML",
      `<p><br></p><p style="text-align:right;">______________________<br/>স্বাক্ষর ও তারিখ</p>`
    );

  // ৬. অ্যাপের ভেতরে সেভ ও ফাইল ম্যানেজার
  function getDocs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveCurrentDoc(silent = false) {
    const docs = getDocs();
    const title = docTitle.value.trim() || "নামহীন ডকুমেন্ট";
    if (!currentDocId) currentDocId = "doc_" + Date.now();

    const payload = {
      id: currentDocId,
      title,
      html: editor.innerHTML,
      paper: paperSizeSelect.value,
      margin: marginSelect.value,
      lineHeight: lineHeightSelect.value,
      updatedAt: new Date().toLocaleString("bn-BD")
    };

    const idx = docs.findIndex((d) => d.id === currentDocId);
    if (idx >= 0) docs[idx] = payload;
    else docs.unshift(payload);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    localStorage.setItem("bwo_active_id", currentDocId);
    saveStatusLabel.textContent = silent ? "অটো-সেভ হয়েছে" : "অ্যাপে সেভ হয়েছে ✅";
  }

  document.getElementById("saveLocalBtn").onclick = () => saveCurrentDoc(false);
  setInterval(() => saveCurrentDoc(true), 10000);

  document.getElementById("newDocBtn").onclick = () => {
    currentDocId = "doc_" + Date.now();
    docTitle.value = "নতুন ডকুমেন্ট";
    editor.innerHTML = "<p><br></p>";
    updateStats();
    saveStatusLabel.textContent = "নতুন ফাইল";
  };

  document.getElementById("myDocsBtn").onclick = () => {
    const docs = getDocs();
    if (!docs.length) {
      openModal("সেভ করা ফাইল", "<p>এখনো কোনো ফাইল সেভ করা হয়নি।</p>");
      return;
    }
    const wrap = document.createElement("div");
    docs.forEach((d) => {
      const row = document.createElement("div");
      row.className = "doc-row";
      row.innerHTML = `<div><b>${d.title}</b><small>${d.updatedAt}</small></div>
        <div class="doc-actions">
          <button class="btn-sm btn-open">খুলুন</button>
          <button class="btn-sm btn-del">মুছুন</button>
        </div>`;
      row.querySelector(".btn-open").onclick = () => {
        currentDocId = d.id;
        docTitle.value = d.title;
        editor.innerHTML = d.html;
        paperSizeSelect.value = d.paper || "a4";
        marginSelect.value = d.margin || "normal";
        lineHeightSelect.value = d.lineHeight || "1.7";
        applyPageClasses();
        updateStats();
        modalOverlay.classList.add("hidden");
      };
      row.querySelector(".btn-del").onclick = () => {
        const filtered = getDocs().filter((x) => x.id !== d.id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        row.remove();
      };
      wrap.appendChild(row);
    });
    openModal("সেভ করা ডকুমেন্টসমূহ", wrap);
  };

  // ৭. রেডিমেড বাংলা আইনি ও অফিসিয়াল টেমপ্লেট
  const TEMPLATES = [
    {
      name: "হলফনামা (Affidavit) — স্ট্যাম্প মার্জিনসহ",
      title: "হলফনামা",
      paper: "legal",
      margin: "stamp",
      html: `<h2 style="text-align:center;">হলফনামা (AFFIDAVIT)</h2>
        <p style="text-align:center;">মোকাম: বিজ্ঞ নোটারি পাবলিক / প্রথম শ্রেণির ম্যাজিস্ট্রেটের কার্যালয়, [জেলা]</p>
        <p>আমি [নাম], পিতা: [পিতার নাম], মাতা: [মাতার নাম], জাতীয় পরিচয়পত্র নং: [নম্বর], সাং: [পূর্ণ ঠিকানা]—এই মর্মে সজ্ঞানে ও সুস্থ মস্তিষ্কে প্রতিজ্ঞাপূর্বক ঘোষণা করিতেছি যে:</p>
        <p>১। আমি জন্মসূত্রে বাংলাদেশের একজন স্থায়ী নাগরিক।</p>
        <p>২। [আপনার মূল বক্তব্য এখানে লিখুন]।</p>
        <p>উপরোক্ত সকল বক্তব্য আমার জ্ঞান ও বিশ্বাস মতে সম্পূর্ণ সত্য।</p>
        <p style="text-align:right;"><br/>__________________<br/>হলফকারীর স্বাক্ষর</p>`
    },
    {
      name: "লিগ্যাল নোটিশ (আইনি নোটিশ)",
      title: "লিগ্যাল নোটিশ",
      paper: "legal",
      margin: "normal",
      html: `<h3 style="text-align:center;">আইনজীবীর লিগ্যাল নোটিশ</h3>
        <p>তারিখ: [তারিখ]</p>
        <p>প্রতি,<br/>[প্রাপকের নাম], পিতা: [নাম], ঠিকানা: [ঠিকানা]।</p>
        <p><b>বিষয়: [নোটিশের বিষয়] সংক্রান্ত লিগ্যাল নোটিশ।</b></p>
        <p>জনাব,<br/>আমার মক্কেল [মক্কেলের নাম]-এর নির্দেশ ও ক্ষমতাপ্রাপ্ত হইয়া আপনাকে জানানো যাইতেছে যে, [ঘটনার বিবরণ লিখুন]।</p>
        <p>অতএব, অত্র নোটিশ প্রাপ্তির [১৫/৩০] দিনের মধ্যে বিষয়টি নিষ্পত্তি করিতে অনুরোধ করা হইল; অন্যথায় আইনানুগ ব্যবস্থা গ্রহণ করা হইবে।</p>
        <p style="text-align:right;"><br/>__________________<br/>অ্যাডভোকেট [নাম]</p>`
    },
    {
      name: "অফিসিয়াল আবেদনপত্র / দরখাস্ত",
      title: "আবেদনপত্র",
      paper: "a4",
      margin: "normal",
      html: `<p>তারিখ: [তারিখ]</p>
        <p>বরাবর,<br/>[পদবি ও অফিসের নাম]<br/>[ঠিকানা]।</p>
        <p><b>বিষয়: [আবেদনের বিষয়] প্রসঙ্গে।</b></p>
        <p>জনাব,<br/>বিনীত নিবেদন এই যে, আমি [আপনার নাম ও পরিচয়]। [আবেদনের কারণ বিস্তারিত লিখুন]।</p>
        <p>অতএব, মহোদয়ের নিকট আকুল আবেদন, বিষয়টি সদয় বিবেচনা করিয়া প্রয়োজনীয় ব্যবস্থা গ্রহণে মর্জি হয়।</p>
        <p><br/>বিনীত নিবেদক,<br/>[আপনার নাম ও স্বাক্ষর]</p>`
    }
  ];

  document.getElementById("templatesBtn").onclick = () => {
    const wrap = document.createElement("div");
    TEMPLATES.forEach((tpl) => {
      const row = document.createElement("div");
      row.className = "doc-row";
      row.innerHTML = `<div><b>${tpl.name}</b></div><button class="btn-sm btn-open">ব্যবহার করুন</button>`;
      row.querySelector("button").onclick = () => {
        currentDocId = "doc_" + Date.now();
        docTitle.value = tpl.title;
        editor.innerHTML = tpl.html;
        paperSizeSelect.value = tpl.paper;
        marginSelect.value = tpl.margin;
        applyPageClasses();
        updateStats();
        modalOverlay.classList.add("hidden");
      };
      wrap.appendChild(row);
    });
    openModal("রেডিমেড টেমপ্লেট", wrap);
  };

  // ৮. পুরোনো .docx ফাইল খোলা (Mammoth.js)
  document.getElementById("openDocxInput").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      saveStatusLabel.textContent = "DOCX লোড হচ্ছে...";
      const buf = await file.arrayBuffer();
      const result = await window.mammoth.convertToHtml({ arrayBuffer: buf });
      currentDocId = "doc_" + Date.now();
      docTitle.value = file.name.replace(/\.docx$/i, "");
      editor.innerHTML = result.value || "<p><br></p>";
      updateStats();
      saveStatusLabel.textContent = "DOCX খোলা হয়েছে ✅";
    } catch (err) {
      alert("DOCX ফাইল খোলা যায়নি: " + err.message);
    }
    e.target.value = "";
  };

  // ৯. ফোনে ফাইল সেভ ও শেয়ার হেল্পার (Capacitor + Web Fallback)
  async function saveAndShareFile(fileName, base64Data, mimeType) {
    if (window.CapBridge && window.CapBridge.Filesystem) {
      const { Filesystem, Directory, Share } = window.CapBridge;
      let written;
      try {
        written = await Filesystem.writeFile({
          path: "BanglaWordOffice/" + fileName,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true
        });
      } catch (_) {
        written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache
        });
      }
      saveStatusLabel.textContent = `সেভ হয়েছে: Documents/BanglaWordOffice/${fileName}`;
      try {
        await Share.share({
          title: fileName,
          text: "বাংলা ওয়ার্ড অফিস ডকুমেন্ট",
          url: written.uri,
          dialogTitle: "ফাইল সেভ বা শেয়ার করুন"
        });
      } catch (_) {}
      return;
    }
    // ব্রাউজার ফলব্যাক
    const link = document.createElement("a");
    link.href = `data:${mimeType};base64,${base64Data}`;
    link.download = fileName;
    link.click();
    saveStatusLabel.textContent = "ডাউনলোড হয়েছে ✅";
  }

  // ১০. আসল MS Word (.docx) তৈরি (docx v9)
  function mapAlign(val, AlignmentType) {
    if (val === "center") return AlignmentType.CENTER;
    if (val === "right") return AlignmentType.RIGHT;
    if (val === "justify") return AlignmentType.JUSTIFIED;
    return AlignmentType.LEFT;
  }

  function dataUrlToUint8(dataUrl) {
    const bin = atob(dataUrl.split(",")[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function extractRuns(node, style, ctx) {
    const { TextRun, ImageRun } = ctx;
    let runs = [];
    if (node.nodeType === 3) {
      if (node.nodeValue) {
        runs.push(
          new TextRun({
            text: node.nodeValue,
            bold: style.bold,
            italics: style.italics,
            underline: style.underline ? {} : undefined,
            strike: style.strike,
            color: style.color,
            size: style.size || 24
          })
        );
      }
      return runs;
    }
    if (node.nodeType !== 1) return runs;
    const tag = node.tagName;
    if (tag === "BR") {
      runs.push(new TextRun({ break: 1 }));
      return runs;
    }
    if (tag === "IMG" && node.src && node.src.startsWith("data:image")) {
      const imgType = /data:image\/jpe?g/i.test(node.src) ? "jpg" : "png";
      runs.push(
        new ImageRun({
          type: imgType,
          data: dataUrlToUint8(node.src),
          transformation: {
            width: Math.min(480, node.naturalWidth || 300),
            height: Math.min(400, node.naturalHeight || 200)
          },
          altText: { title: "Image", description: "Inserted image", name: "img" }
        })
      );
      return runs;
    }
    const next = { ...style };
    if (tag === "B" || tag === "STRONG") next.bold = true;
    if (tag === "I" || tag === "EM") next.italics = true;
    if (tag === "U") next.underline = true;
    if (tag === "S" || tag === "STRIKE") next.strike = true;
    if (node.style && node.style.fontWeight === "bold") next.bold = true;
    if (node.style && node.style.color && node.style.color.startsWith("#")) {
      next.color = node.style.color.replace("#", "");
    }
    node.childNodes.forEach((ch) => {
      runs = runs.concat(extractRuns(ch, next, ctx));
    });
    return runs;
  }

  document.getElementById("exportDocxBtn").onclick = async () => {
    try {
      saveStatusLabel.textContent = "DOCX তৈরি হচ্ছে...";
      const ctx = window.docx;
      const { Document, Packer, Paragraph, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, PageBreak, BorderStyle } = ctx;
      const children = [];

      editor.childNodes.forEach((node) => {
        if (node.nodeType === 3 && node.nodeValue.trim()) {
          children.push(new Paragraph({ children: extractRuns(node, {}, ctx) }));
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName;

        if (tag === "HR") {
          children.push(
            new Paragraph({
              children: node.classList.contains("page-break") ? [new PageBreak()] : []
            })
          );
        } else if (tag === "TABLE") {
          const border = { style: BorderStyle.SINGLE, size: 4, color: "333333" };
          const borders = { top: border, bottom: border, left: border, right: border };
          const rows = Array.from(node.querySelectorAll("tr")).map((tr) => {
            const cells = Array.from(tr.children);
            const cellW = Math.floor(9000 / Math.max(1, cells.length));
            return new TableRow({
              children: cells.map(
                (td) =>
                  new TableCell({
                    width: { size: cellW, type: WidthType.DXA },
                    borders,
                    children: [new Paragraph({ children: extractRuns(td, {}, ctx) })]
                  })
              )
            });
          });
          if (rows.length) children.push(new Table({ width: { size: 9000, type: WidthType.DXA }, rows }));
        } else if (tag === "UL" || tag === "OL") {
          Array.from(node.querySelectorAll("li")).forEach((li, i) => {
            const prefix = tag === "OL" ? `${i + 1}. ` : "• ";
            const runs = [new ctx.TextRun({ text: prefix, size: 24 }), ...extractRuns(li, {}, ctx)];
            children.push(new Paragraph({ children: runs, indent: { left: 480 } }));
          });
        } else {
          const headingMap = { H1: HeadingLevel.HEADING_1, H2: HeadingLevel.HEADING_2, H3: HeadingLevel.HEADING_3 };
          const baseSize = tag === "H1" ? 36 : tag === "H2" ? 30 : tag === "H3" ? 26 : 24;
          const isBold = tag.startsWith("H");
          const align = mapAlign(node.style && node.style.textAlign, AlignmentType);
          children.push(
            new Paragraph({
              heading: headingMap[tag],
              alignment: align,
              spacing: { after: 120 },
              children: extractRuns(node, { bold: isBold, size: baseSize }, ctx)
            })
          );
        }
      });

      const sizes = {
        a4: { width: 11906, height: 16838 },
        legal: { width: 12240, height: 20160 },
        letter: { width: 12240, height: 15840 }
      };
      const margins = {
        normal: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        narrow: { top: 720, right: 720, bottom: 720, left: 720 },
        stamp: { top: 5040, right: 1440, bottom: 1440, left: 1440 }
      };

      const doc = new Document({
        sections: [{
          properties: {
            page: {
              size: sizes[paperSizeSelect.value] || sizes.a4,
              margin: margins[marginSelect.value] || margins.normal
            }
          },
          children: children.length ? children : [new Paragraph("")]
        }]
      });

      const blob = await Packer.toBlob(doc);
      const base64 = await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onloadend = () => resolve(fr.result.split(",")[1]);
        fr.readAsDataURL(blob);
      });

      const safeName = (docTitle.value.trim() || "document").replace(/[\\/:*?"<>|]/g, "_");
      await saveAndShareFile(`${safeName}.docx`, base64, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    } catch (err) {
      alert("DOCX তৈরি করতে সমস্যা হয়েছে: " + err.message);
      saveStatusLabel.textContent = "ব্যর্থ হয়েছে";
    }
  };

  // ১১. বাংলা যুক্তাক্ষর অটুট রেখে আসল PDF তৈরি (html2canvas + jsPDF)
  document.getElementById("exportPdfBtn").onclick = async () => {
    const prevTransform = editor.style.transform;
    const prevBorder = editor.style.borderTop;
    try {
      saveStatusLabel.textContent = "PDF তৈরি হচ্ছে (অপেক্ষা করুন)...";
      editor.style.transform = "none";
      if (marginSelect.value === "stamp") editor.style.borderTop = "none";

      const canvas = await window.html2canvas(editor, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff"
      });

      const format = paperSizeSelect.value;
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW;
      const imgH = (canvas.height * imgW) / canvas.width;
      const imgData = canvas.toDataURL("image/jpeg", 0.95);

      let heightLeft = imgH;
      let pos = 0;
      pdf.addImage(imgData, "JPEG", 0, pos, imgW, imgH);
      heightLeft -= pageH;

      while (heightLeft > 2) {
        pos -= pageH;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, pos, imgW, imgH);
        heightLeft -= pageH;
      }

      const base64 = pdf.output("datauristring").split(",")[1];
      const safeName = (docTitle.value.trim() || "document").replace(/[\\/:*?"<>|]/g, "_");
      await saveAndShareFile(`${safeName}.pdf`, base64, "application/pdf");
    } catch (err) {
      alert("PDF তৈরি করতে সমস্যা হয়েছে: " + err.message);
      saveStatusLabel.textContent = "ব্যর্থ হয়েছে";
    } finally {
      editor.style.transform = prevTransform;
      editor.style.borderTop = prevBorder;
    }
  };

  updateStats();
})();
