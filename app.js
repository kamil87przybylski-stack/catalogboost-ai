(() => {
  const RECIPIENT = "kamil87przybylski@gmail.com";

  const PACKAGES = {
    probka: {
      name: "Próbka Testowa",
      sku: 10,
      price: 0,
      eta: "do 24 h",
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
    if (!cleaned) return { ok: false, value: "" };
    const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const parsed = new URL(withScheme);
      if (!parsed.hostname.includes(".")) return { ok: false, value: cleaned };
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
  const tabs = document.querySelectorAll(".sheet-tab");
  const panels = document.querySelectorAll(".sheet-panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-sheet");
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      panels.forEach((p) => p.classList.toggle("is-active", p.id === `sheet-${target}`));
    });
  });

  // Cross-highlight between PDF lines and table rows
  const pdfLines = document.querySelectorAll(".pdf-line[data-ref]");
  const demoRows = document.querySelectorAll(".demo-row[data-ref]");

  function highlightRef(ref) {
    pdfLines.forEach((el) => el.classList.toggle("is-active", el.dataset.ref === ref));
    demoRows.forEach((el) => el.classList.toggle("is-active", el.dataset.ref === ref));
  }

  [...pdfLines, ...demoRows].forEach((el) => {
    el.addEventListener("mouseenter", () => highlightRef(el.dataset.ref));
    el.addEventListener("click", () => highlightRef(el.dataset.ref));
  });

  // Lightbox
  const lightbox = document.getElementById("lightboxModal");
  const openLightboxBtn = document.getElementById("openLightboxBtn");
  const closeLightboxBtn = document.getElementById("closeLightboxBtn");

  function setLightbox(open) {
    if (!lightbox) return;
    lightbox.classList.toggle("is-open", open);
    if (!open && openLightboxBtn) openLightboxBtn.focus();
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
    }
    const formSection = document.getElementById("zamowienie");
    if (formSection) formSection.scrollIntoView({ behavior: "smooth" });
  }

  document.querySelectorAll(".choose-pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => transferToForm(btn.dataset.pkg));
  });

  if (applyCalcBtn) {
    applyCalcBtn.addEventListener("click", () => transferToForm(calcPkg ? calcPkg.value : "standard"));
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
    const pdfLink = document.getElementById("pdfLink").value.trim() || "(dołączę plik PDF w e-mailu)";
    const replyEmail = document.getElementById("replyEmail").value.trim();

    const subject = `Próbka 10 SKU CatalogBoost AI — ${company || storeUrl || "nowe zgłoszenie"}`;
    const body = [
      "Zgłoszenie po bezpłatną próbkę 10 SKU (PDF/Foto-to-Catalog — Zero Halucynacji)",
      "",
      `Firma / sklep: ${company}`,
      `Adres WWW: ${storeUrl}`,
      `Platforma: ${platform}`,
      `Wybrany pakiet / wariant: ${pkg}`,
      `E-mail zwrotny (zgoda art. 398 PKE zaznaczona): ${replyEmail}`,
      `Karta PDF / zakres 10 SKU: ${pdfLink}`,
    ].join("\n");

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
      setStatus(`Otwarto szkic e-maila do ${RECIPIENT}. Jeśli program pocztowy się nie uruchomił, kliknij „Kopiuj treść zgłoszenia”.`);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (sampleForm && !sampleForm.reportValidity()) return;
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
        setStatus(`Skopiuj ręcznie i wyślij na ${RECIPIENT}: ${subject}`);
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
