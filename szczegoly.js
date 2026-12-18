(() => {
  const RECIPIENT = "kamil87przybylski@gmail.com";

  const PACKAGES = {
    probka: {
      name: "Próbka Testowa",
      sku: 10,
      price: 0,
      eta: "cel do 24 h roboczych od potwierdzenia materiałów i zakresu",
      label: "Próbka Testowa (10 SKU — 0 zł)",
    },
    pilotaz: {
      name: "Pilotaż",
      sku: 150,
      price: 490,
      eta: "48 h",
      label: "Pilotaż (150 SKU — 490 zł netto)",
    },
    standard: {
      name: "Standard",
      sku: 1000,
      price: 1590,
      eta: "3–5 dni",
      label: "Standard (1 000 SKU — 1 590 zł netto)",
    },
    rozszerzony: {
      name: "Rozszerzony",
      sku: 2500,
      price: 2990,
      eta: "5–7 dni",
      label: "Rozszerzony (2 500 SKU — 2 990 zł netto)",
    },
  };

  function formatPln(amount) {
    const fixed =
      amount % 1 === 0 ? String(Math.round(amount)) : amount.toFixed(2).replace(".", ",");
    const [intPart, decPart] = fixed.split(",");
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    return decPart ? `${grouped},${decPart}` : grouped;
  }

  function normalizeStoreUrl(raw) {
    const cleaned = raw.trim();
    if (!cleaned) return { ok: true, value: "" };
    if (/\s|\\/.test(cleaned) || (/^[a-z][a-z0-9+.-]*:\/\//i.test(cleaned) && !/^https?:\/\//i.test(cleaned))) return { ok: false, value: cleaned };
    const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const parsed = new URL(withScheme);
      if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(parsed.hostname)) return { ok: false, value: cleaned };
      return { ok: true, value: parsed.href };
    } catch {
      return { ok: false, value: cleaned };
    }
  }

  // Mobile menu
  const topNav = document.getElementById("topNav");
  const navToggle = document.getElementById("navToggle");
  if (topNav && navToggle) {
    navToggle.addEventListener("click", () => {
      const open = topNav.classList.toggle("is-menu-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll("#navMenu a").forEach((link) => {
      link.addEventListener("click", () => {
        topNav.classList.remove("is-menu-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // XLSX Sheet tabs
  const tabs = [...document.querySelectorAll(".sheet-tab")];
  const panels = document.querySelectorAll(".sheet-panel");

  function switchSheet(target) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.getAttribute("data-sheet") === target)));
    panels.forEach((p) => p.classList.toggle("is-active", p.id === `sheet-${target}`));
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => switchSheet(tab.getAttribute("data-sheet")));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const nextIdx = e.key === "ArrowRight" ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
      const nextTab = tabs[nextIdx];
      switchSheet(nextTab.getAttribute("data-sheet"));
      nextTab.focus();
    });
  });

  // Cross-highlight between PDF lines and table rows + Lightweight Extraction Animation
  const pdfLines = document.querySelectorAll(".pdf-line[data-ref]");
  const demoRows = document.querySelectorAll(".demo-row[data-ref]");
  const playDemoBtn = document.getElementById("playDemoBtn");
  const demoStage = document.getElementById("demoStage");
  const demoProgressBar = document.getElementById("demoProgressBar");
  const pdfContent = document.getElementById("pdfContent");
  const scanBeam = document.getElementById("scanBeam");

  const DEMO_STEPS = [
    { ref: "power", stage: "Etap 1/4: Odczyt tabeli PDF → Moc: 1 W (str. 8)" },
    { ref: "color", stage: "Etap 1/4: Odczyt tabeli PDF → Barwa: Red (str. 8)" },
    { ref: "wavelength", stage: "Etap 2/4: Normalizacja jednostek → 610-630 nm" },
    { ref: "luminous", stage: "Etap 2/4: Normalizacja jednostek → 55 lm" },
    { ref: "current", stage: "Etap 2/4: Normalizacja jednostek → 350 mA" },
    { ref: "voltage", stage: "Etap 3/4: Zapis dowodu źródłowego → 2.0-3.0 V (str. 8)" },
    { ref: "series", stage: "Etap 3/4: Zapis serii → HELIXEON Series - Color Series" },
    { ref: "gpsr", stage: "Etap 4/4: Kontrola GPSR → brak w źródle → flaga BRAK DANYCH" },
  ];

  let demoTimer = null;
  let demoIndex = 0;
  let demoPlaying = false;

  function highlightRef(ref, scanned = false, ensureVisible = false) {
    if (ensureVisible && ref !== "gpsr") {
      const brakiPanel = document.getElementById("sheet-braki");
      if (brakiPanel && brakiPanel.classList.contains("is-active")) {
        switchSheet("dowody");
      }
    }
    pdfLines.forEach((el) => el.classList.toggle("is-active", el.dataset.ref === ref));
    demoRows.forEach((el) => {
      const match = el.dataset.ref === ref;
      el.classList.toggle("is-active", match);
      el.classList.toggle("is-scanned", scanned && match);
    });
  }

  function moveScanBeam(ref) {
    if (!scanBeam || !pdfContent) return;
    const line = document.querySelector(`.pdf-line[data-ref="${ref}"]`);
    if (!line) return;
    const offset = line.getBoundingClientRect().top - pdfContent.getBoundingClientRect().top;
    scanBeam.classList.add("is-running");
    scanBeam.style.transform = `translateY(${Math.max(0, offset)}px)`;
  }

  function stopDemoAnimation(statusText) {
    if (demoTimer) {
      clearTimeout(demoTimer);
      demoTimer = null;
    }
    demoPlaying = false;
    if (playDemoBtn) playDemoBtn.textContent = "▶ Odtwórz animację ekstrakcji (10 s)";
    if (scanBeam) scanBeam.classList.remove("is-running");
    demoRows.forEach((el) => el.classList.remove("is-scanned"));
    if (statusText && demoStage) demoStage.textContent = statusText;
  }

  function runNextDemoStep() {
    if (!demoPlaying) return;
    if (demoIndex < DEMO_STEPS.length) {
      const step = DEMO_STEPS[demoIndex];
      if (demoIndex === 0) switchSheet("dowody");
      highlightRef(step.ref, true);
      moveScanBeam(step.ref);
      if (demoStage) demoStage.textContent = step.stage;
      if (demoProgressBar) demoProgressBar.style.width = `${((demoIndex + 1) / DEMO_STEPS.length) * 100}%`;
      demoIndex += 1;
      demoTimer = setTimeout(runNextDemoStep, 1100);
      return;
    }

    switchSheet("braki");
    highlightRef("gpsr", true);
    if (demoStage) {
      demoStage.textContent = "Zakończono: 7/7 parametrów potwierdzonych w PDF, 1 pole oznaczone BRAK DANYCH (0 zgadywania).";
    }
    demoTimer = setTimeout(() => {
      switchSheet("dowody");
      stopDemoAnimation("Zakończono: 7/7 parametrów potwierdzonych w PDF, 1 pole oznaczone BRAK DANYCH (0 zgadywania).");
    }, 1500);
  }

  if (playDemoBtn) {
    playDemoBtn.addEventListener("click", () => {
      if (demoPlaying) {
        stopDemoAnimation("Animacja zatrzymana — możesz klikać wiersze ręcznie lub wznowić odtwarzanie.");
        return;
      }
      demoPlaying = true;
      demoIndex = 0;
      playDemoBtn.textContent = "⏸ Zatrzymaj animację";
      if (demoProgressBar) demoProgressBar.style.width = "0%";
      runNextDemoStep();
    });
  }

  pdfLines.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (!demoPlaying) highlightRef(el.dataset.ref);
    });
    el.addEventListener("click", () => {
      if (demoPlaying) stopDemoAnimation();
      highlightRef(el.dataset.ref, false, true);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (demoPlaying) stopDemoAnimation();
        highlightRef(el.dataset.ref, false, true);
      }
    });
  });

  demoRows.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (!demoPlaying) highlightRef(el.dataset.ref);
    });
    el.addEventListener("click", () => {
      if (demoPlaying) stopDemoAnimation();
      highlightRef(el.dataset.ref);
    });
  });

  // Lightbox
  const lightbox = document.getElementById("lightboxModal");
  const openLightboxBtn = document.getElementById("openLightboxBtn");
  const closeLightboxBtn = document.getElementById("closeLightboxBtn");

  function setLightbox(open) {
    if (!lightbox) return;
    lightbox.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (open && closeLightboxBtn) {
      closeLightboxBtn.focus();
    } else if (!open && openLightboxBtn) {
      openLightboxBtn.focus();
    }
  }

  if (openLightboxBtn) openLightboxBtn.addEventListener("click", () => setLightbox(true));
  if (closeLightboxBtn) closeLightboxBtn.addEventListener("click", () => setLightbox(false));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) setLightbox(false);
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && lightbox.classList.contains("is-open")) {
      setLightbox(false);
    }
  });

  // Interactive pricing calculator
  const calcPkg = document.getElementById("calcPkg");
  const calcGpsr = document.getElementById("calcGpsr");
  const calcLoc = document.getElementById("calcLoc");
  const calcLangWrap = document.getElementById("calcLangWrap");
  const calcLangs = document.getElementById("calcLangs");
  const calcTotal = document.getElementById("calcTotal");
  const calcPerSku = document.getElementById("calcPerSku");
  const calcEta = document.getElementById("calcEta");
  const calcBreakdown = document.getElementById("calcBreakdown");
  const applyCalcBtn = document.getElementById("applyCalcBtn");
  const selectedPackageInput = document.getElementById("selectedPackage");
  let selectedOrder = { key: "probka", text: PACKAGES.probka.label };

  function getCalculatorState() {
    const key = calcPkg ? calcPkg.value : "standard";
    const pkg = PACKAGES[key] || PACKAGES.standard;
    const withGpsr = Boolean(calcGpsr && calcGpsr.checked);
    const withLoc = Boolean(calcLoc && calcLoc.checked);
    const langs = withLoc && calcLangs ? Number(calcLangs.value) : 0;

    const gpsrCost = withGpsr && pkg.price > 0 ? 290 : 0;
    const locCost = withLoc && pkg.price > 0 ? Number((pkg.sku * 0.6 * langs).toFixed(2)) : 0;
    const total = Number((pkg.price + gpsrCost + locCost).toFixed(2));
    const perSku = pkg.sku > 0 ? total / pkg.sku : 0;

    return { key, pkg, withGpsr, withLoc, langs, gpsrCost, locCost, total, perSku };
  }

  function renderCalculator() {
    const s = getCalculatorState();
    if (calcLangWrap) calcLangWrap.hidden = !s.withLoc;
    if (!calcTotal) return;

    calcTotal.textContent = s.total === 0 ? "0 zł" : `${formatPln(s.total)} zł netto`;
    if (calcPerSku) {
      calcPerSku.textContent =
        s.total === 0 ? "Koszt: 0 zł / SKU" : `Stawka: ~${formatPln(s.perSku)} zł / SKU`;
    }
    if (calcEta) calcEta.textContent = `Realizacja: ${s.pkg.eta}`;

    const parts = [`Pakiet ${s.pkg.name} (${formatPln(s.pkg.sku)} SKU): ${formatPln(s.pkg.price)} zł`];
    if (s.withGpsr) {
      parts.push(
        s.pkg.price === 0
          ? "Mapowanie GPSR: w pakiecie płatnym +290 zł"
          : `Mapowanie GPSR: +${formatPln(s.gpsrCost)} zł`
      );
    }
    if (s.withLoc) {
      parts.push(
        s.pkg.price === 0
          ? `Lokalizacja WWW (${s.langs} jęz.): w pakiecie płatnym +0,60 zł/SKU/jęz.`
          : `Lokalizacja WWW (${s.langs} jęz.): +${formatPln(s.locCost)} zł`
      );
    }
    if (calcBreakdown) calcBreakdown.textContent = parts.join(" • ") + ".";
  }

  [calcPkg, calcGpsr, calcLoc, calcLangs].forEach((el) => {
    if (el) el.addEventListener("change", renderCalculator);
  });
  renderCalculator();

  function transferToForm(pkgKey) {
    if (calcPkg && PACKAGES[pkgKey]) {
      calcPkg.value = pkgKey;
      renderCalculator();
    }
    const s = getCalculatorState();
    const extras = [];
    if (s.withGpsr) extras.push("+ GPSR");
    if (s.withLoc) extras.push(`+ lokalizacja WWW (${s.langs} jęz.)`);
    const summary =
      s.total === 0
        ? extras.length
          ? `${s.pkg.label} [zainteresowanie: ${extras.join(", ")}]`
          : s.pkg.label
        : `${s.pkg.name} (${formatPln(s.pkg.sku)} SKU)${extras.length ? " " + extras.join(" ") : ""} — ok. ${formatPln(s.total)} zł netto`;

    if (selectedPackageInput) {
      selectedPackageInput.value = summary;
      selectedOrder = { key: s.key, text: summary };
    }
    const formSection = document.getElementById("zamowienie");
    if (formSection) formSection.scrollIntoView({ behavior: "smooth" });
  }

  function resetFreeSample() {
    if (calcGpsr) calcGpsr.checked = false;
    if (calcLoc) calcLoc.checked = false;
    if (calcLangs) calcLangs.value = calcLangs.defaultValue || "1";
    transferToForm("probka");
  }

  document.querySelectorAll("[data-free-sample]").forEach((link) => {
    link.addEventListener("click", () => resetFreeSample());
  });
  document.querySelectorAll(".choose-pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.pkg === "probka") resetFreeSample();
      else transferToForm(btn.dataset.pkg);
    });
  });

  if (applyCalcBtn) {
    applyCalcBtn.addEventListener("click", () => transferToForm(calcPkg ? calcPkg.value : "standard"));
  }

  // ROI Calculator
  const roiSku = document.getElementById("roiSku");
  const roiSkuVal = document.getElementById("roiSkuVal");
  const roiMinPerSku = document.getElementById("roiMinPerSku");
  const roiRate = document.getElementById("roiRate");
  const roiRateVal = document.getElementById("roiRateVal");
  const roiManualHours = document.getElementById("roiManualHours");
  const roiManualCost = document.getElementById("roiManualCost");
  const roiServiceCost = document.getElementById("roiServiceCost");
  const roiSavings = document.getElementById("roiSavings");
  const applyRoiBtn = document.getElementById("applyRoiBtn");

  let recommendedRoiPkgKey = "standard";

  function pickRecommendedPkgKey(skuCount) {
    if (skuCount <= 150) return "pilotaz";
    if (skuCount <= 1000) return "standard";
    return "rozszerzony";
  }

  function renderRoi() {
    if (!roiSku || !roiMinPerSku || !roiRate) return;
    const skuCount = Number(roiSku.value);
    const minPerSku = Number(roiMinPerSku.value);
    const hourlyRate = Number(roiRate.value);

    recommendedRoiPkgKey = pickRecommendedPkgKey(skuCount);
    const pkg = PACKAGES[recommendedRoiPkgKey];

    const hours = (skuCount * minPerSku) / 60;
    const workDays = hours / 8;
    const manualCost = Math.round(hours * hourlyRate);
    const savings = manualCost - pkg.price;

    if (roiSkuVal) roiSkuVal.textContent = `${formatPln(skuCount)} SKU`;
    if (roiRateVal) roiRateVal.textContent = `${formatPln(hourlyRate)} zł/h`;
    if (roiManualHours) {
      roiManualHours.textContent = `${formatPln(Math.round(hours * 10) / 10)} godz. (~${formatPln(Math.round(workDays * 10) / 10)} dnia rob.)`;
    }
    if (roiManualCost) roiManualCost.textContent = `${formatPln(manualCost)} zł`;
    if (roiServiceCost) roiServiceCost.textContent = `${formatPln(pkg.price)} zł netto — pakiet ${pkg.name}`;
    if (roiSavings) {
      roiSavings.textContent =
        savings >= 0
          ? `${formatPln(savings)} zł netto`
          : `${formatPln(savings)} zł netto (tańsza praca ręczna)`;
    }
  }

  [roiSku, roiMinPerSku, roiRate].forEach((el) => {
    if (el) {
      el.addEventListener("input", renderRoi);
      el.addEventListener("change", renderRoi);
    }
  });
  renderRoi();

  if (applyRoiBtn) {
    applyRoiBtn.addEventListener("click", () => transferToForm(recommendedRoiPkgKey));
  }

  // Order form
  const sampleForm = document.getElementById("sampleForm");
  const copyBtn = document.getElementById("copyBtn");
  const formStatus = document.getElementById("formStatus");

  function setStatus(message, isError = false) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.classList.toggle("is-error", isError);
  }

  function buildOrderPayload() {
    const company = document.getElementById("company").value.trim();
    const urlCheck = normalizeStoreUrl(document.getElementById("storeUrl").value);
    const storeUrl = urlCheck.value;
    const platform = document.getElementById("platform").value;
    const pkg = document.getElementById("selectedPackage").value.trim();
    const pdfLink = document.getElementById("pdfLink").value.trim() || "(do ustalenia w odpowiedzi)";
    const replyEmail = document.getElementById("replyEmail").value.trim();

    const choice = pkg === selectedOrder.text ? selectedOrder.key : null;
    const label = choice === "probka" ? "Bezpłatna próbka 10 SKU"
      : choice ? `Płatny pakiet: ${PACKAGES[choice].name}` : "Zapytanie o zakres lub wycenę";
    const subject = `CatalogBoost AI: ${label} — ${company || storeUrl || "nowe zgłoszenie"}`;
    const body = [
      `Zgłoszenie: ${label}`,
      "",
      `Firma / sklep: ${company}`,
      storeUrl ? `Adres WWW: ${storeUrl}` : null,
      platform ? `Platforma: ${platform}` : null,
      `Wybrany pakiet / wariant: ${pkg}`,
      `E-mail zwrotny (zgoda art. 398 PKE zaznaczona): ${replyEmail}`,
      `Dokumentacja lub zakres: ${pdfLink}`,
    ].filter(line => line !== null).join("\n");

    return { subject, body, urlValid: urlCheck.ok };
  }

  if (sampleForm) {
    sampleForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!document.getElementById("pkeConsent").checked) {
        setStatus("Zaznacz wymaganą zgodę (art. 398 PKE) przed przygotowaniem wiadomości.", true);
        return;
      }
      const { subject, body, urlValid } = buildOrderPayload();
      if (!urlValid) {
        setStatus("Podaj poprawny adres sklepu (np. twojsklep.pl).", true);
        document.getElementById("storeUrl").focus();
        return;
      }
      const mailto = `mailto:${RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
      setStatus(`Próba otwarcia szkicu e-maila do ${RECIPIENT}. Jeśli program pocztowy się nie uruchomił, kliknij „Kopiuj treść zgłoszenia”.`);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (sampleForm && !sampleForm.reportValidity()) return;
      const pkeConsent = document.getElementById("pkeConsent");
      if (pkeConsent && !pkeConsent.checked) {
        setStatus("Zaznacz wymaganą zgodę (art. 398 PKE) przed skopiowaniem zgłoszenia.", true);
        pkeConsent.focus();
        return;
      }
      const { subject, body, urlValid } = buildOrderPayload();
      if (!urlValid) {
        setStatus("Podaj poprawny adres sklepu (np. twojsklep.pl).", true);
        document.getElementById("storeUrl").focus();
        return;
      }
      const text = `Odbiorca: ${RECIPIENT}\nTemat: ${subject}\n\n${body}`;
      try {
        await navigator.clipboard.writeText(text);
        setStatus(`Skopiowano gotowe zgłoszenie do schowka. Wyślij je na ${RECIPIENT}.`);
      } catch {
        setStatus(`Skopiuj ręcznie tekst z pola poniżej i wyślij na ${RECIPIENT}.`);
        const fallback = document.getElementById("copyFallback");
        if (fallback) { fallback.hidden = false; fallback.value = text; fallback.focus(); fallback.select(); }
      }
    });
  }

  // FAQ accordion
  document.querySelectorAll(".faq-item").forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const plus = item.querySelector(".faq-plus");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      item.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
      if (plus) plus.textContent = willOpen ? "−" : "+";
    });
  });
})();
