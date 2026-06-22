// ============================================================
// DATAK · Levantamiento — lógica de la aplicación
// ============================================================

const STORAGE_KEY = "datak_clientes_v1";
const DRIVE_TOKEN_KEY = "datak_drive_token";
const DRIVE_FILEID_KEY = "datak_drive_fileid";

// ---------- Estado en memoria ----------
let clientes = [];           // lista de fichas guardadas
let currentClientId = null;  // id de la ficha actualmente abierta en el formulario
let segValues = {};          // valores de los controles Sí/No
let chipState = {};          // valores de chip-groups

// ============================================================
// Utilidades generales
// ============================================================
function uid() {
  return "c_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function showToast(msg, ms = 2200) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

function money(n) {
  n = Number(n) || 0;
  return "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function val(id) {
  const el = document.getElementById(id);
  if (!el) return "";
  return el.value != null ? el.value.trim() : "";
}

function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v != null ? v : "";
}

function loadClientes() {
  try {
    clientes = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (e) {
    clientes = [];
  }
}

function persistClientes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clientes));
}

// ============================================================
// Navegación entre vistas (Formulario / Clientes / Ajustes)
// ============================================================
function switchView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + name).classList.add("active");
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  document.getElementById("formActionBar").style.display = (name === "form") ? "flex" : "none";
  if (name === "list") renderClientList();
  if (name === "settings") renderSettings();
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("btnNewFromHeader").addEventListener("click", () => {
  resetForm();
  switchView("form");
  showToast("Nuevo levantamiento listo");
});

// ============================================================
// Controles Sí/No (segmented)
// ============================================================
document.querySelectorAll(".seg").forEach(seg => {
  const group = seg.dataset.group;
  segValues[group] = "";
  seg.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      const already = btn.classList.contains("on");
      seg.querySelectorAll("button").forEach(b => b.classList.remove("on"));
      if (!already) {
        btn.classList.add("on");
        segValues[group] = btn.dataset.val;
      } else {
        segValues[group] = "";
      }
      onSegChange(group, segValues[group]);
    });
  });
});

function setSeg(group, value) {
  const seg = document.querySelector(`.seg[data-group="${group}"]`);
  if (!seg) return;
  segValues[group] = value || "";
  seg.querySelectorAll("button").forEach(b => {
    b.classList.toggle("on", b.dataset.val === value);
  });
  onSegChange(group, value, true);
}

function onSegChange(group, value, silent) {
  // Habilita/deshabilita campos de monto según Sí/No, y recalcula totales
  const map = { agua_adeudo: "agua_monto", luz_adeudo: "luz_monto", predial_adeudo: "predial_monto" };
  if (map[group]) {
    const moneyInput = document.getElementById(map[group]);
    if (value === "Sí") {
      moneyInput.disabled = false;
    } else {
      moneyInput.disabled = true;
      moneyInput.value = "";
    }
    recalcAdeudos();
  }
}

// ============================================================
// Chip groups (single / multi select tipo checkbox-pill)
// ============================================================
document.querySelectorAll(".chip-group").forEach(group => {
  group.addEventListener("click", (e) => {
    // dejamos que el navegador maneje el check nativo; solo refrescamos visual
  });
});

function getChipGroupValue(groupSelector, mode) {
  const group = document.querySelector(groupSelector);
  if (!group) return mode === "multi" ? [] : "";
  const inputs = group.querySelectorAll("input");
  if (mode === "multi") {
    return Array.from(inputs).filter(i => i.checked).map(i => i.value);
  } else {
    const checked = Array.from(inputs).find(i => i.checked);
    return checked ? checked.value : "";
  }
}

function setChipGroupValue(groupSelector, mode, value) {
  const group = document.querySelector(groupSelector);
  if (!group) return;
  const inputs = group.querySelectorAll("input");
  if (mode === "multi") {
    const arr = Array.isArray(value) ? value : [];
    inputs.forEach(i => { i.checked = arr.includes(i.value); });
  } else {
    inputs.forEach(i => { i.checked = (i.value === value); });
  }
}

// ============================================================
// Autocompletado de Colonia / Ciudad
// ============================================================
function setupAutocomplete(inputId, listId, options, onPick) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);

  function render(query) {
    const q = query.trim().toLowerCase();
    list.innerHTML = "";
    if (!q) { list.classList.remove("show"); return; }
    const matches = options.filter(o => o.label.toLowerCase().includes(q)).slice(0, 8);
    if (matches.length === 0) {
      const div = document.createElement("div");
      div.className = "ac-empty";
      div.textContent = `Sin coincidencias. Se guardará "${query.trim()}" como nueva.`;
      list.appendChild(div);
      list.classList.add("show");
      return;
    }
    matches.forEach(m => {
      const div = document.createElement("div");
      div.textContent = m.ciudad ? `${m.label} — ${m.ciudad}` : m.label;
      div.addEventListener("mousedown", (e) => {
        e.preventDefault();
        input.value = m.label;
        list.classList.remove("show");
        if (onPick) onPick(m);
      });
      list.appendChild(div);
    });
    list.classList.add("show");
  }

  input.addEventListener("input", () => render(input.value));
  input.addEventListener("focus", () => { if (input.value) render(input.value); });
  input.addEventListener("blur", () => {
    setTimeout(() => list.classList.remove("show"), 150);
  });
}

function initAutocompletes() {
  const coloniaIndex = buildColoniaIndex();
  setupAutocomplete("colonia", "ac-colonia", coloniaIndex, (m) => {
    if (m.ciudad && !val("ciudad")) setVal("ciudad", m.ciudad);
  });
  const ciudadIndex = CIUDADES_BASE.map(c => ({ label: c, ciudad: "" }));
  setupAutocomplete("ciudad", "ac-ciudad", ciudadIndex, null);
}

// ============================================================
// Autocálculo de adeudos (Sección 4 → Sección 6)
// ============================================================
function recalcAdeudos() {
  const agua = segValues["agua_adeudo"] === "Sí" ? (Number(val("agua_monto")) || 0) : 0;
  const luz = segValues["luz_adeudo"] === "Sí" ? (Number(val("luz_monto")) || 0) : 0;
  const predial = segValues["predial_adeudo"] === "Sí" ? (Number(val("predial_monto")) || 0) : 0;
  const total = agua + luz + predial;
  document.getElementById("total_adeudos_display").textContent = money(total);
  setVal("adeudos_estimados", total > 0 ? total.toFixed(2) : "");
}

["agua_monto", "luz_monto", "predial_monto"].forEach(id => {
  document.getElementById(id).addEventListener("input", recalcAdeudos);
});

// ============================================================
// Recolectar / Rellenar datos del formulario
// ============================================================
const FIELD_IDS = [
  "nombre_completo", "estado_civil", "telefono",
  "colonia", "calle_numero", "ciudad", "tipo_propiedad_otro",
  "mts_terreno", "mts_construccion", "pisos", "cuartos", "banos",
  "otro_propiedad",
  "observaciones_estado",
  "anio_adquisicion", "saldo_aproximado", "tiempo_sin_pagar",
  "agua_monto", "luz_monto", "predial_monto",
  "nss", "infonavit_password",
  "motivo_venta_otro",
  "rehabilitacion_estimada", "adeudos_estimados", "reembolso_estimado",
];

function collectFormData() {
  const data = {};
  FIELD_IDS.forEach(id => { data[id] = val(id); });

  data.habita = segValues["habita"] || "";
  data.vitropiso = segValues["vitropiso"] || "";
  data.escrituras = segValues["escrituras"] || "";
  data.agua_adeudo = segValues["agua_adeudo"] || "";
  data.luz_adeudo = segValues["luz_adeudo"] || "";
  data.predial_adeudo = segValues["predial_adeudo"] || "";
  data.infonavit_acceso = segValues["infonavit_acceso"] || "";

  data.tipo_propiedad = getChipGroupValue('[data-group="tipo_propiedad"]', "single");
  data.caracteristicas = getChipGroupValue('[data-group="caracteristicas"]', "multi");
  data.estado_vivienda = getChipGroupValue('[data-group="estado_vivienda"]', "single");
  data.motivo_venta = getChipGroupValue('[data-group="motivo_venta"]', "single");

  data.total_adeudos = (
    (data.agua_adeudo === "Sí" ? Number(data.agua_monto) || 0 : 0) +
    (data.luz_adeudo === "Sí" ? Number(data.luz_monto) || 0 : 0) +
    (data.predial_adeudo === "Sí" ? Number(data.predial_monto) || 0 : 0)
  );

  return data;
}

function fillFormFromData(data) {
  FIELD_IDS.forEach(id => setVal(id, data[id] || ""));
  setSeg("habita", data.habita || "");
  setSeg("vitropiso", data.vitropiso || "");
  setSeg("escrituras", data.escrituras || "");
  setSeg("agua_adeudo", data.agua_adeudo || "");
  setSeg("luz_adeudo", data.luz_adeudo || "");
  setSeg("predial_adeudo", data.predial_adeudo || "");
  setSeg("infonavit_acceso", data.infonavit_acceso || "");

  setChipGroupValue('[data-group="tipo_propiedad"]', "single", data.tipo_propiedad || "");
  setChipGroupValue('[data-group="caracteristicas"]', "multi", data.caracteristicas || []);
  setChipGroupValue('[data-group="estado_vivienda"]', "single", data.estado_vivienda || "");
  setChipGroupValue('[data-group="motivo_venta"]', "single", data.motivo_venta || "");

  recalcAdeudos();
}

function resetForm() {
  currentClientId = null;
  document.getElementById("leadForm").reset();
  Object.keys(segValues).forEach(g => setSeg(g, ""));
  document.querySelectorAll('.chip-group input').forEach(i => i.checked = false);
  FIELD_IDS.forEach(id => setVal(id, ""));
  document.getElementById("agua_monto").disabled = true;
  document.getElementById("luz_monto").disabled = true;
  document.getElementById("predial_monto").disabled = true;
  recalcAdeudos();
}

// ============================================================
// Guardar ficha (local) + intentar respaldo en Drive
// ============================================================
function saveCurrentClient() {
  const nombre = val("nombre_completo");
  if (!nombre) {
    showToast("Falta el nombre del propietario");
    document.getElementById("nombre_completo").focus();
    return null;
  }
  const colonia = val("colonia");
  if (colonia) addColoniaExtra(colonia, val("ciudad"));

  const data = collectFormData();
  const now = new Date().toISOString();

  let record;
  if (currentClientId) {
    record = clientes.find(c => c.id === currentClientId);
    if (record) {
      record.data = data;
      record.updatedAt = now;
      record.synced = false;
    }
  }
  if (!record) {
    record = { id: uid(), createdAt: now, updatedAt: now, synced: false, data };
    clientes.push(record);
    currentClientId = record.id;
  }
  persistClientes();
  showToast("Ficha guardada en el teléfono");

  // Respaldo automático a Drive si ya está conectado
  if (getDriveToken()) {
    syncDatabaseToDrive().catch(() => {
      showToast("No se pudo sincronizar con Drive (revisa tu conexión)");
    });
  }
  return record;
}

document.getElementById("btnSaveDraft").addEventListener("click", saveCurrentClient);

document.getElementById("btnClearForm").addEventListener("click", () => {
  if (confirm("¿Limpiar el formulario actual? Si no lo has guardado, se perderá.")) {
    resetForm();
  }
});

// ============================================================
// LISTA DE CLIENTES
// ============================================================
function renderClientList(filter = "") {
  const container = document.getElementById("clientList");
  document.getElementById("listCount").textContent =
    `${clientes.length} ficha${clientes.length === 1 ? "" : "s"} guardada${clientes.length === 1 ? "" : "s"}`;

  let list = [...clientes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  if (filter) {
    const f = filter.toLowerCase();
    list = list.filter(c =>
      (c.data.nombre_completo || "").toLowerCase().includes(f) ||
      (c.data.colonia || "").toLowerCase().includes(f)
    );
  }

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="glyph">DATAK</div>
      <p>${clientes.length === 0 ? "Aún no hay fichas guardadas.<br>Llena el formulario y presiona Guardar." : "Sin resultados para esa búsqueda."}</p></div>`;
    return;
  }

  container.innerHTML = "";
  list.forEach(c => {
    const card = document.createElement("div");
    card.className = "client-card";
    const fecha = new Date(c.updatedAt).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
    card.innerHTML = `
      <div class="info">
        <div class="name">${escapeHtml(c.data.nombre_completo || "(Sin nombre)")}</div>
        <div class="meta">${escapeHtml(c.data.colonia || "Sin colonia")} · ${fecha}</div>
      </div>
      <span class="status-dot ${c.synced ? "synced" : "pending"}" title="${c.synced ? "Sincronizado" : "Pendiente de sincronizar"}"></span>
    `;
    card.addEventListener("click", () => openClient(c.id));
    container.appendChild(card);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function openClient(id) {
  const record = clientes.find(c => c.id === id);
  if (!record) return;
  currentClientId = id;
  fillFormFromData(record.data);
  switchView("form");
  showToast(`Ficha de ${record.data.nombre_completo || "cliente"} cargada`);
}

document.getElementById("searchClients").addEventListener("input", (e) => {
  renderClientList(e.target.value);
});

// ============================================================
// EXPORTAR A EXCEL (ficha individual y base de datos)
// ============================================================
const EXCEL_COLUMNS = [
  ["createdAt", "Fecha de registro"],
  ["nombre_completo", "Nombre completo"],
  ["estado_civil", "Estado civil"],
  ["telefono", "Teléfono"],
  ["habita", "¿Habita la vivienda?"],
  ["colonia", "Colonia"],
  ["calle_numero", "Calle y número"],
  ["ciudad", "Ciudad"],
  ["tipo_propiedad", "Tipo de propiedad"],
  ["tipo_propiedad_otro", "Tipo de propiedad (otro)"],
  ["mts_terreno", "Mts de terreno"],
  ["mts_construccion", "Mts de construcción"],
  ["pisos", "Pisos"],
  ["cuartos", "Cuartos"],
  ["banos", "Baños"],
  ["vitropiso", "Vitropiso"],
  ["caracteristicas", "Características"],
  ["escrituras", "¿Cuenta con escrituras?"],
  ["otro_propiedad", "Otro (propiedad)"],
  ["estado_vivienda", "Estado de la vivienda"],
  ["observaciones_estado", "Observaciones"],
  ["anio_adquisicion", "Año de adquisición"],
  ["saldo_aproximado", "Saldo aproximado"],
  ["tiempo_sin_pagar", "Tiempo sin pagar crédito"],
  ["agua_adeudo", "¿Adeudo de agua?"],
  ["agua_monto", "Monto adeudo agua"],
  ["luz_adeudo", "¿Adeudo de luz?"],
  ["luz_monto", "Monto adeudo luz"],
  ["predial_adeudo", "¿Adeudo de predial?"],
  ["predial_monto", "Monto adeudo predial"],
  ["total_adeudos", "Total de adeudos"],
  ["infonavit_acceso", "¿Acceso a Mi Cuenta Infonavit?"],
  ["nss", "Número de Seguro Social"],
  ["infonavit_password", "Contraseña Infonavit"],
  ["motivo_venta", "Motivo de venta"],
  ["motivo_venta_otro", "Motivo de venta (otro)"],
  ["rehabilitacion_estimada", "Rehabilitación estimada"],
  ["adeudos_estimados", "Adeudos estimados"],
  ["reembolso_estimado", "Reembolso estimado al cliente"],
];

function recordToRow(record) {
  const row = {};
  EXCEL_COLUMNS.forEach(([key, label]) => {
    let v = key === "createdAt"
      ? new Date(record.createdAt).toLocaleString("es-MX")
      : record.data[key];
    if (Array.isArray(v)) v = v.join(", ");
    row[label] = v != null ? v : "";
  });
  return row;
}

function buildWorkbookFromRecords(records) {
  const rows = records.map(recordToRow);
  const ws = XLSX.utils.json_to_sheet(rows);
  // Ancho de columnas razonable
  ws["!cols"] = EXCEL_COLUMNS.map(([key]) => ({
    wch: key === "nombre_completo" || key === "observaciones_estado" || key === "otro_propiedad" ? 28 : 16
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Base de datos");
  return wb;
}

function downloadWorkbook(wb, filename) {
  XLSX.writeFile(wb, filename);
}

document.getElementById("btnExportAllExcel").addEventListener("click", () => {
  if (clientes.length === 0) {
    showToast("No hay fichas guardadas todavía");
    return;
  }
  const wb = buildWorkbookFromRecords(clientes);
  downloadWorkbook(wb, `DATAK_Base_de_Datos_${dateStamp()}.xlsx`);
  showToast("Base de datos exportada");
});

document.getElementById("btnExportClientExcel").addEventListener("click", () => {
  const data = collectFormData();
  if (!data.nombre_completo) {
    showToast("Falta el nombre del propietario");
    return;
  }
  const fakeRecord = { createdAt: new Date().toISOString(), data };
  const wb = buildWorkbookFromRecords([fakeRecord]);
  const safeName = (data.nombre_completo || "cliente")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/\s+/g, "_");
  downloadWorkbook(wb, `DATAK_Ficha_${safeName}_${dateStamp()}.xlsx`);
  showToast("Excel de la ficha generado");
});

document.getElementById("btnExportBackupJSON").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(clientes, null, 2)], { type: "application/json" });
  triggerDownload(blob, `DATAK_Respaldo_${dateStamp()}.json`);
  showToast("Respaldo .json descargado");
});

function dateStamp() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ============================================================
// EXPORTAR A WORD (ficha individual rellenada, formato imprimible)
// ============================================================
async function exportClientToWord() {
  const data = collectFormData();
  if (!data.nombre_completo) {
    showToast("Falta el nombre del propietario");
    return;
  }
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
          WidthType, ShadingType, HeadingLevel, AlignmentType, BorderStyle } = docx;

  const GRAY = "BFBFBF";
  const LIGHT = "EAEAEA";

  function sectionHeaderRow(num, title) {
    return new TableRow({
      children: [new TableCell({
        columnSpan: 4,
        shading: { fill: GRAY, type: ShadingType.CLEAR, color: "auto" },
        children: [new Paragraph({
          children: [new TextRun({ text: `${num}  `, bold: true }), new TextRun({ text: title.toUpperCase(), bold: true })]
        })],
      })],
    });
  }

  function labelRow(label, value, span = 3) {
    return new TableRow({
      children: [
        new TableCell({
          width: { size: 28, type: WidthType.PERCENTAGE },
          shading: { fill: LIGHT, type: ShadingType.CLEAR, color: "auto" },
          children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 18 })] })],
        }),
        new TableCell({
          columnSpan: span,
          children: [new Paragraph({ children: [new TextRun({ text: value || "—", size: 20 })] })],
        }),
      ],
    });
  }

  function fullWidthRow(text) {
    return new TableRow({
      children: [new TableCell({
        columnSpan: 4,
        children: [new Paragraph({ children: [new TextRun({ text: text || "—", size: 20 })] })],
      })],
    });
  }

  const caracteristicas = (data.caracteristicas || []).join(", ") || "Ninguna";

  const rows = [];
  rows.push(sectionHeaderRow(1, "Datos del propietario"));
  rows.push(labelRow("Nombre completo", data.nombre_completo));
  rows.push(labelRow("Estado civil", data.estado_civil));
  rows.push(labelRow("Teléfono", data.telefono));
  rows.push(labelRow("¿Habita la vivienda?", data.habita));

  rows.push(sectionHeaderRow(2, "Datos de la propiedad"));
  rows.push(labelRow("Colonia", data.colonia));
  rows.push(labelRow("Calle y número", data.calle_numero));
  rows.push(labelRow("Ciudad", data.ciudad));
  rows.push(labelRow("Tipo de propiedad", data.tipo_propiedad + (data.tipo_propiedad_otro ? ` (${data.tipo_propiedad_otro})` : "")));
  rows.push(labelRow("Mts terreno / construcción", `${data.mts_terreno || "—"} m² / ${data.mts_construccion || "—"} m²`));
  rows.push(labelRow("Pisos / Cuartos / Baños", `${data.pisos || "—"} / ${data.cuartos || "—"} / ${data.banos || "—"}`));
  rows.push(labelRow("Vitropiso", data.vitropiso));
  rows.push(labelRow("Características", caracteristicas));
  rows.push(labelRow("¿Cuenta con escrituras?", data.escrituras));
  rows.push(labelRow("Otro (observaciones)", data.otro_propiedad));

  rows.push(sectionHeaderRow(3, "Estado de la vivienda"));
  rows.push(labelRow("Estado actual", data.estado_vivienda));
  rows.push(labelRow("Observaciones", data.observaciones_estado));

  rows.push(sectionHeaderRow(4, "Información Infonavit"));
  rows.push(labelRow("Año de adquisición", data.anio_adquisicion));
  rows.push(labelRow("Saldo aproximado", data.saldo_aproximado ? money(data.saldo_aproximado) : "—"));
  rows.push(labelRow("Tiempo sin pagar crédito", data.tiempo_sin_pagar));
  rows.push(labelRow("Adeudo de agua", data.agua_adeudo === "Sí" ? `Sí — ${money(data.agua_monto)}` : "No"));
  rows.push(labelRow("Adeudo de luz", data.luz_adeudo === "Sí" ? `Sí — ${money(data.luz_monto)}` : "No"));
  rows.push(labelRow("Adeudo de predial", data.predial_adeudo === "Sí" ? `Sí — ${money(data.predial_monto)}` : "No"));
  rows.push(labelRow("Total de adeudos", money(data.total_adeudos)));
  rows.push(labelRow("Acceso a Mi Cuenta Infonavit", data.infonavit_acceso));
  rows.push(labelRow("Número de Seguro Social", data.nss));
  rows.push(labelRow("Contraseña Infonavit", data.infonavit_password));

  rows.push(sectionHeaderRow(5, "Evaluación comercial"));
  rows.push(labelRow("Motivo de venta", data.motivo_venta + (data.motivo_venta_otro ? ` (${data.motivo_venta_otro})` : "")));

  rows.push(sectionHeaderRow(6, "Evaluación DATAK"));
  rows.push(labelRow("Rehabilitación estimada", data.rehabilitacion_estimada ? money(data.rehabilitacion_estimada) : "—"));
  rows.push(labelRow("Adeudos estimados", data.adeudos_estimados ? money(data.adeudos_estimados) : "—"));
  rows.push(labelRow("Reembolso estimado al cliente", data.reembolso_estimado ? money(data.reembolso_estimado) : "—"));

  const table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
  });

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "DATAK INMOBILIARIA", bold: true, size: 32 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: "Ficha de Levantamiento — Comarca Lagunera", italics: true, size: 20 })],
        }),
        table,
        new Paragraph({
          spacing: { before: 200 },
          children: [new TextRun({ text: `Generado el ${new Date().toLocaleString("es-MX")}`, size: 16, color: "666666" })],
        }),
      ],
    }],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (data.nombre_completo || "cliente")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // quita acentos solo para el nombre de archivo
    .replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/\s+/g, "_");
  triggerDownload(blob, `DATAK_Ficha_${safeName}_${dateStamp()}.docx`);
  showToast("Documento Word generado");
}

document.getElementById("btnExportClient").addEventListener("click", () => {
  exportClientToWord().catch(err => {
    console.error(err);
    showToast("Ocurrió un error generando el Word");
  });
});

// ============================================================
// AJUSTES — borrar datos, contadores
// ============================================================
function renderSettings() {
  document.getElementById("colCount").textContent =
    `${totalColoniasCount()} colonias en la lista (incluye las que has agregado manualmente).`;
  refreshDriveStatusUI();
}

document.getElementById("btnWipe").addEventListener("click", () => {
  if (confirm("Esto eliminará TODAS las fichas guardadas en este teléfono. ¿Continuar?")) {
    clientes = [];
    persistClientes();
    renderSettings();
    showToast("Datos borrados");
  }
});

// ============================================================
// GOOGLE DRIVE — respaldo automático de la base de datos
// ============================================================
// NOTA: Requiere que el operador configure su propio Client ID de
// Google Cloud (OAuth) en GOOGLE_CLIENT_ID más abajo. Sin ese ID,
// el botón de Drive muestra instrucciones en lugar de conectar.
const GOOGLE_CLIENT_ID = ""; // <-- Completar con tu Client ID de Google Cloud
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

function getDriveToken() {
  const raw = localStorage.getItem(DRIVE_TOKEN_KEY);
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    if (obj.expiresAt && Date.now() > obj.expiresAt) return null;
    return obj.token;
  } catch (e) { return null; }
}

function setDriveToken(token, expiresInSec) {
  localStorage.setItem(DRIVE_TOKEN_KEY, JSON.stringify({
    token, expiresAt: Date.now() + (expiresInSec || 3000) * 1000
  }));
}

function refreshDriveStatusUI() {
  const dot = document.getElementById("driveStatus");
  const text = document.getElementById("driveStatusText");
  if (getDriveToken()) {
    dot.classList.add("connected");
    text.textContent = "Conectado a Google Drive";
  } else {
    dot.classList.remove("connected");
    text.textContent = "No conectado";
  }
}

document.getElementById("btnDriveConnect").addEventListener("click", () => {
  if (!GOOGLE_CLIENT_ID) {
    alert(
      "Para activar el respaldo en Google Drive falta un paso único de configuración:\n\n" +
      "1. Crear un proyecto gratuito en Google Cloud Console.\n" +
      "2. Generar un Client ID de OAuth (tipo 'Web').\n" +
      "3. Pegar ese Client ID en el archivo app.js (variable GOOGLE_CLIENT_ID).\n\n" +
      "Esto lo hace una sola vez quien administre la app. Mientras tanto, puedes seguir " +
      "usando 'Descargar base de datos (Excel)' para respaldar manualmente."
    );
    return;
  }
  requestDriveToken();
});

function requestDriveToken() {
  if (!window.google || !window.google.accounts) {
    showToast("Cargando autenticación de Google…");
    return;
  }
  const client = google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: DRIVE_SCOPE,
    callback: (resp) => {
      if (resp.access_token) {
        setDriveToken(resp.access_token, resp.expires_in);
        refreshDriveStatusUI();
        showToast("Google Drive conectado");
        syncDatabaseToDrive();
      }
    },
  });
  client.requestAccessToken();
}

async function syncDatabaseToDrive() {
  const token = getDriveToken();
  if (!token || clientes.length === 0) return;

  const wb = buildWorkbookFromRecords(clientes);
  const wbBinary = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbBinary], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

  const fileId = localStorage.getItem(DRIVE_FILEID_KEY);
  const metadata = {
    name: "DATAK_Base_de_Datos.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(fileId ? {} : metadata)], { type: "application/json" }));
  form.append("file", blob);

  const url = fileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

  const res = await fetch(url, {
    method: fileId ? "PATCH" : "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) throw new Error("Drive upload failed: " + res.status);
  const json = await res.json();
  if (json.id) localStorage.setItem(DRIVE_FILEID_KEY, json.id);

  clientes.forEach(c => c.synced = true);
  persistClientes();
  showToast("Base de datos sincronizada con Drive");
}

// ============================================================
// Inicialización
// ============================================================
function init() {
  loadClientes();
  initAutocompletes();
  document.getElementById("agua_monto").disabled = true;
  document.getElementById("luz_monto").disabled = true;
  document.getElementById("predial_monto").disabled = true;
  recalcAdeudos();
  refreshDriveStatusUI();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}

document.addEventListener("DOMContentLoaded", init);
