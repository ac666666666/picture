document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const btnCutout = document.getElementById("btn-cutout");
  const btnAnime = document.getElementById("btn-anime");
  const btnWatermark = document.getElementById("btn-watermark");
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const previewContainer = document.getElementById("preview-container");
  const previewImg = document.getElementById("preview-img");
  const btnProcess = document.getElementById("btn-process");
  const btnDownload = document.getElementById("btn-download");
  const btnReset = document.getElementById("btn-reset");
  const loadingOverlay = document.getElementById("loading-overlay");
  const errorMsg = document.getElementById("error-msg");
  const formatSelect = document.getElementById("format-select");
  const downloadFormat = document.getElementById("download-format");

  // Theme & Language Elements
  const btnTheme = document.getElementById("btn-theme");
  const btnLang = document.getElementById("btn-lang");
  const i18nElements = document.querySelectorAll("[data-i18n]");

  // State
  let currentMode = "cutout"; // 'cutout' | 'watermark'
  let currentFile = null;
  let resultBase64 = null;
  const API_BASE = "http://129.204.12.129:3000/api";

  // Translations
  const translations = {
    en: {
      title: "Image Tool",
      mode_cutout: "Smart Cutout",
      mode_anime: "Anime Style",
      mode_watermark: "Remove Watermark",
      upload_text: "Paste (Ctrl+V), Drag & Drop,<br />or Click to Upload",
      processing: "Processing...",
      btn_process: "Start Processing",
      btn_download: "Download Result",
      btn_reset: "Reset",
      format_label: "Format:",
      shortcut_hint: "Tip: Press Shift+E to toggle this popup",
    },
    zh: {
      title: "图片工具",
      mode_cutout: "智能抠图",
      mode_anime: "动漫化",
      mode_watermark: "去水印",
      upload_text: "粘贴 (Ctrl+V), 拖拽上传,<br />或点击上传",
      processing: "处理中...",
      btn_process: "开始处理",
      btn_download: "下载结果",
      btn_reset: "重置",
      format_label: "格式:",
      shortcut_hint: "提示: 按 Shift+E 切换此弹窗",
    },
  };

  // --- Theme & Language Logic ---
  let currentLang = localStorage.getItem("lang") || "en";
  let currentTheme = localStorage.getItem("theme") || "light";

  initTheme();
  initLanguage();

  if (btnTheme) btnTheme.addEventListener("click", toggleTheme);
  if (btnLang) btnLang.addEventListener("click", toggleLanguage);

  function toggleTheme() {
    currentTheme = currentTheme === "light" ? "dark" : "light";
    localStorage.setItem("theme", currentTheme);
    applyTheme();
  }

  function initTheme() {
    applyTheme();
  }

  function applyTheme() {
    if (currentTheme === "dark") {
      document.body.classList.add("dark-mode");
      if (btnTheme) btnTheme.textContent = "☀️";
    } else {
      document.body.classList.remove("dark-mode");
      if (btnTheme) btnTheme.textContent = "🌓";
    }
  }

  function toggleLanguage() {
    currentLang = currentLang === "en" ? "zh" : "en";
    localStorage.setItem("lang", currentLang);
    applyLanguage();
  }

  function initLanguage() {
    applyLanguage();
  }

  function applyLanguage() {
    i18nElements.forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (translations[currentLang][key]) {
        if (key === "upload_text") {
          el.innerHTML = translations[currentLang][key];
        } else {
          el.textContent = translations[currentLang][key];
        }
      }
    });
  }

  // --- Mode Switching ---
  btnCutout.addEventListener("click", () => setMode("cutout"));
  btnAnime.addEventListener("click", () => setMode("anime"));
  btnWatermark.addEventListener("click", () => setMode("watermark"));

  function setMode(mode) {
    currentMode = mode;
    btnCutout.classList.toggle("active", mode === "cutout");
    btnAnime.classList.toggle("active", mode === "anime");
    btnWatermark.classList.toggle("active", mode === "watermark");
    resetUI();
  }

  // --- File Handling ---
  dropZone.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  });

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  document.addEventListener("paste", (e) => {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (const item of items) {
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        handleFile(file);
        break;
      }
    }
  });

  function handleFile(file) {
    if (!file.type.startsWith("image/")) {
      showError("Please upload an image file.");
      return;
    }
    currentFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      showPreviewState();
    };
    reader.readAsDataURL(file);
  }

  // --- Processing ---
  btnProcess.addEventListener("click", async () => {
    if (!currentFile) return;

    setLoading(true);
    hideError();

    let endpoint;
    if (currentMode === "cutout") {
      endpoint = "/remove-bg";
    } else if (currentMode === "anime") {
      endpoint = "/anime";
    } else {
      endpoint = "/remove-watermark";
    }

    const formData = new FormData();
    formData.append("image", currentFile);

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Processing failed");
      }

      resultBase64 = data.image;
      previewImg.src = resultBase64;
      showDownloadState();
    } catch (error) {
      console.error(error);
      showError(error.message || "Failed to connect to server. Is it running?");
    } finally {
      setLoading(false);
    }
  });

  // --- Download ---
  btnDownload.addEventListener("click", () => {
    if (!resultBase64) return;

    const format = downloadFormat.value; // png, jpeg, webp
    const link = document.createElement("a");
    link.download = `processed_image.${format}`;

    // If the result is already in the requested format (base64 mime), just download
    // But usually we need to convert if user selected a different format than returned
    // Simple approach: Use canvas to convert

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const mimeType = `image/${format}`;
      const dataUrl = canvas.toDataURL(mimeType);

      link.href = dataUrl;
      link.click();
    };
    img.src = resultBase64;
  });

  btnReset.addEventListener("click", resetUI);

  // --- UI Helpers ---
  function resetUI() {
    currentFile = null;
    resultBase64 = null;
    fileInput.value = "";
    dropZone.classList.remove("hidden");
    previewContainer.classList.add("hidden");
    hideError();
  }

  function showPreviewState() {
    dropZone.classList.add("hidden");
    previewContainer.classList.remove("hidden");
    btnProcess.classList.remove("hidden");
    btnDownload.classList.add("hidden");
    formatSelect.classList.add("hidden");
  }

  function showDownloadState() {
    btnProcess.classList.add("hidden");
    btnDownload.classList.remove("hidden");
    formatSelect.classList.remove("hidden");
  }

  function setLoading(isLoading) {
    if (isLoading) {
      loadingOverlay.classList.remove("hidden");
    } else {
      loadingOverlay.classList.add("hidden");
    }
  }

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
  }

  function hideError() {
    errorMsg.classList.add("hidden");
  }
});
