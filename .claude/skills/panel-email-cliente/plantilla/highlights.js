/* Highlights del mes: funciones puras que comprueban si un mes está completo y construyen el correo
   (asunto, HTML con estilos en línea y texto plano) a partir del contexto que expone el panel. */
(function (root) {
  "use strict";

  const TOP_CAMPAIGNS = 3;
  const TOP_FLOWS = 3;
  const MAX_LIST_ITEMS = 4;
  const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const NO_DATA = "sin dato";
  const COLOR = { navy: "#011A4F", azul: "#0047A6", texto: "#1F1F1F", apagado: "#78828F", linea: "#DADFE5", fondo: "#F6F8F9", verde: "#34A853", rojo: "#EA4335", blanco: "#FFFFFF" };
  const FONT = "'Titillium Web','Segoe UI',Arial,sans-serif";
  const FONT_ARIAL = "Arial,Helvetica,sans-serif";
  const FONT_TITLE = "'Josefin Sans','Trebuchet MS',Arial,sans-serif";
  const FLAT_THRESHOLD = 0.005;
  const PANEL_URL_PREFIX = "https://claude.ai/artifact/";

  const isNum = (v) => typeof v === "number" && isFinite(v);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const prevYearKey = (key) => (+key.slice(0, 4) - 1) + key.slice(4);
  const monthName = (key) => MONTH_NAMES[+key.slice(5, 7) - 1] + " " + key.slice(0, 4);
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /** Campos obligatorios de un mes para poder generar los highlights; devuelve los que faltan. */
  function checkComplete(month) {
    const missing = [];
    if (!month) return ["el mes no existe"];
    const b2c = (month.campaigns || []).filter((c) => !c.b2b);
    if (!b2c.length) missing.push("campañas B2C");
    const bbdd = month.bbdd || {};
    if (!["total", "activos", "suscritos"].every((k) => isNum(bbdd[k]))) missing.push("base de datos (total, activos y suscritos)");
    const shop = month.shopify || {};
    if (!isNum(shop.rev) || !isNum(shop.ventaNeta)) missing.push("datos de Shopify (revenue y venta neta)");
    if (!month.analisis || !String(month.analisis.resumen || "").trim()) missing.push("resumen del análisis");
    return missing;
  }

  /** Formato de variación: texto con flecha y color; null si no hay referencia comparable. */
  function variation(cur, prev, lowerIsBetter) {
    if (!isNum(cur) || !isNum(prev) || prev === 0) return null;
    const rel = (cur - prev) / Math.abs(prev);
    if (Math.abs(rel) < FLAT_THRESHOLD) return { arrow: "=", text: "=", color: COLOR.apagado };
    const better = lowerIsBetter ? rel < 0 : rel > 0;
    const pct = Math.abs(rel * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " %";
    return { arrow: rel > 0 ? "▲" : "▼", text: (rel > 0 ? "▲ +" : "▼ −") + pct, color: better ? COLOR.verde : COLOR.rojo };
  }

  function kpiRows(ctx, key) {
    const { fmt, summarize, findMonth } = ctx;
    const m = findMonth(key);
    const idx = ctx.months.indexOf(m);
    const cur = summarize(m);
    const prev = idx > 0 ? summarize(ctx.months[idx - 1]) : null;
    const yoyMonth = findMonth(prevYearKey(key));
    const yoy = yoyMonth ? summarize(yoyMonth) : null;
    const camp = cur.camp || {};
    const defs = [
      ["Revenue de email (" + ctx.platform + ")", fmt.eur(cur.klaviyoRev), cur.klaviyoRev, (s) => s.klaviyoRev, false],
      ["Revenue de campañas", fmt.eur(cur.campRev), cur.campRev, (s) => s.campRev, false],
      ["Revenue de flujos", fmt.eur(cur.flowRev), cur.flowRev, (s) => s.flowRev, false],
      ["Open rate campañas", fmt.pct(camp.or, 1), camp.or, (s) => s.camp && s.camp.or, false],
      ["CTR campañas", fmt.pct(camp.ctr, 2), camp.ctr, (s) => s.camp && s.camp.ctr, false],
      ["Tasa de baja campañas", fmt.pct(camp.unsub, 2), camp.unsub, (s) => s.camp && s.camp.unsub, true]
    ];
    return defs.map(([label, value, raw, pick, lower]) => ({
      label, value: value === "—" ? NO_DATA : value,
      vsPrev: prev ? variation(raw, pick(prev), lower) : null,
      vsYoy: yoy ? variation(raw, pick(yoy), lower) : null
    }));
  }

  function topCampaigns(month) {
    return (month.campaigns || []).filter((c) => !c.b2b && c.rev > 0).sort((a, b) => b.rev - a.rev).slice(0, TOP_CAMPAIGNS);
  }

  function topFlows(ctx, month) {
    return ctx.flowIds.map((id) => ({ name: ctx.flowName(id), data: (month.flows || {})[id] }))
      .filter((f) => f.data && isNum(f.data.rev) && f.data.rev > 0)
      .sort((a, b) => b.data.rev - a.data.rev).slice(0, TOP_FLOWS);
  }

  /** Propuestas del análisis («título | cuándo | texto») como líneas «**título** (cuándo): texto». */
  function proposalLines(list) {
    return takeList(list).map((line) => {
      const [title, when, text] = line.split("|").map((x) => x.trim());
      return "**" + title + "**" + (when ? " (" + when + ")" : "") + (text ? ": " + text : "");
    });
  }

  const takeList = (v) => (Array.isArray(v) ? v : []).filter((x) => typeof x === "string" && x.trim()).slice(0, MAX_LIST_ITEMS);

  /** Convierte **negrita** en <strong> sobre texto ya escapado. */
  const richInline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

  function changeCell(v) {
    return v ? '<span style="color:' + v.color + ';font-weight:600;">' + esc(v.text) + "</span>" : '<span style="color:' + COLOR.apagado + ';">—</span>';
  }

  function kpiTable(rows) {
    const th = (t) => '<th align="left" style="padding:8px 10px;font-size:12px;color:' + COLOR.apagado + ';font-weight:600;border-bottom:1px solid ' + COLOR.linea + ';">' + t + "</th>";
    const td = (t, extra) => '<td style="padding:8px 10px;font-size:14px;color:' + COLOR.texto + ';border-bottom:1px solid ' + COLOR.linea + ";" + (extra || "") + '">' + t + "</td>";
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><thead><tr>' +
      th("Indicador") + th("Mes") + th("Vs mes anterior") + th("Vs año anterior") + "</tr></thead><tbody>" +
      rows.map((r) => "<tr>" + td(esc(r.label)) + td("<strong>" + esc(r.value) + "</strong>") + td(changeCell(r.vsPrev)) + td(changeCell(r.vsYoy)) + "</tr>").join("") +
      "</tbody></table>";
  }

  const BBDD_FIELDS = [["total", "Total"], ["activos", "Activos"], ["suscritos", "Suscritos"], ["enviamos", "Enviamos"]];

  /** Bloque destacado de base de datos: cifra grande por campo y su variación frente al mes anterior. */
  function bbddHtml(ctx, key) {
    const month = ctx.findMonth(key);
    const idx = ctx.months.indexOf(month);
    const cur = ctx.summarize(month).bbdd || {};
    const prev = idx > 0 ? (ctx.summarize(ctx.months[idx - 1]).bbdd || {}) : {};
    const cell = ([field, label]) => {
      const v = variation(cur[field], prev[field], false);
      return '<td width="25%" valign="top" bgcolor="' + COLOR.fondo + '" style="background:' + COLOR.fondo + ';padding:14px 10px;border-top:4px solid ' + COLOR.azul + ';text-align:center;">' +
        '<p style="margin:0;font-family:' + FONT_ARIAL + ';font-size:11px;letter-spacing:1px;text-transform:uppercase;color:' + COLOR.apagado + ';">' + esc(label) + "</p>" +
        '<p style="margin:6px 0 4px;font-family:' + FONT_ARIAL + ';font-size:26px;font-weight:700;line-height:1.1;color:' + COLOR.navy + ';">' + esc(isNum(cur[field]) ? ctx.fmt.int(cur[field]) : NO_DATA) + "</p>" +
        '<p style="margin:0;font-size:12px;">' + changeCell(v) + "</p></td>";
    };
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="border-collapse:separate;"><tr>' + BBDD_FIELDS.map(cell).join("") + "</tr></table>" +
      '<p style="margin:6px 0 0;font-size:12px;color:' + COLOR.apagado + ';">Variación frente al mes anterior.' + (cur.enviamosCalculado ? " «Enviamos» es el total de la última campaña B2C del mes." : "") + "</p>";
  }

  function section(number, title, inner) {
    return '<tr><td style="padding:24px 28px 0;"><h2 style="margin:0 0 10px;font-family:' + FONT_TITLE + ";font-size:18px;color:" + COLOR.navy + ';">' + number + ". " + esc(title) + "</h2>" + inner + "</td></tr>";
  }

  function bulletList(items) {
    if (!items.length) return '<p style="margin:0;font-size:14px;color:' + COLOR.apagado + ';">Sin datos este mes.</p>';
    return '<ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.5;color:' + COLOR.texto + ';">' + items.map((t) => '<li style="margin-bottom:6px;">' + richInline(t) + "</li>").join("") + "</ul>";
  }

  function campaignsHtml(ctx, month) {
    const top = topCampaigns(month);
    if (!top.length) return bulletList([]);
    const f = ctx.fmt;
    return top.map((c, i) => '<p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:' + COLOR.texto + ';"><strong>' + (i + 1) + ". " + esc(c.name) + "</strong>" +
      (c.subject ? "<br>Asunto: " + esc(c.subject) : "") +
      "<br>Revenue " + esc(f.eur(c.rev)) + " · Pedidos " + esc(f.int(c.conv)) + " · OR " + esc(f.pct(c.or, 1)) + " · CTR " + esc(f.pct(c.ctr, 2)) + "</p>").join("");
  }

  function flowsHtml(ctx, month) {
    const top = topFlows(ctx, month);
    if (!top.length) return bulletList([]);
    const f = ctx.fmt;
    return top.map((fl, i) => '<p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:' + COLOR.texto + ';"><strong>' + (i + 1) + ". " + esc(fl.name) + "</strong><br>Revenue " + esc(f.eur(fl.data.rev)) + " · Pedidos " + esc(f.int(fl.data.p)) + " · OR " + esc(f.pct(fl.data.o, 1)) + "</p>").join("");
  }

  function headline(ctx, month, rows) {
    const rev = rows[0];
    const ref = rev.vsYoy ? ["vs el mismo mes del año anterior", rev.vsYoy] : rev.vsPrev ? ["vs el mes anterior", rev.vsPrev] : null;
    const base = "El email (" + ctx.platform + ") generó " + rev.value + " de revenue en " + monthName(month.key);
    return ref ? base + " (" + ref[1].text + " " + ref[0] + ")." : base + ".";
  }

  /** Línea bajo el título: con qué periodos se compara. */
  function compareLine(ctx, key) {
    const idx = ctx.months.indexOf(ctx.findMonth(key));
    const refs = [];
    if (idx > 0) refs.push("el mes anterior (" + monthName(ctx.months[idx - 1].key) + ")");
    if (ctx.findMonth(prevYearKey(key))) refs.push("el mismo mes de " + (+key.slice(0, 4) - 1));
    return refs.length ? "Comparado con " + refs.join(" y ") : "Primer mes con datos en el panel: sin comparación";
  }

  function bbddLines(ctx, key) {
    const cur = ctx.summarize(ctx.findMonth(key)).bbdd || {};
    return BBDD_FIELDS.map(([field, label]) => label + ": " + (isNum(cur[field]) ? ctx.fmt.int(cur[field]) : NO_DATA));
  }

  /** Enlace al panel solo si es una dirección de artefacto de claude.ai; si no, cadena vacía. */
  const safePanelUrl = (url) => (typeof url === "string" && url.startsWith(PANEL_URL_PREFIX) && !/[\s"'<>]/.test(url) ? url : "");

  function panelLinkHtml(url) {
    if (!url) return "";
    return '<tr><td style="padding:20px 28px 0;"><a href="' + esc(url) + '" style="display:inline-block;background:' + COLOR.azul + ';color:' + COLOR.blanco + ';font-family:' + FONT_ARIAL + ';font-size:14px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:6px;">Ver el panel completo</a>' +
      '<p style="margin:8px 0 0;font-size:12px;color:' + COLOR.apagado + ';">Campañas, flujos, base de datos y análisis de todos los meses: <a href="' + esc(url) + '" style="color:' + COLOR.azul + ';">' + esc(url) + "</a></p></td></tr>";
  }

  function plainText(parts) {
    const lines = [parts.title, "", parts.headline, "", "CIFRAS CLAVE"];
    parts.rows.forEach((r) => lines.push("- " + r.label + ": " + r.value + " | vs mes ant.: " + (r.vsPrev ? r.vsPrev.text : "—") + " | vs año ant.: " + (r.vsYoy ? r.vsYoy.text : "—")));
    lines.push("", "BASE DE DATOS", ...parts.bbdd.map((b) => "- " + b));
    lines.push("", "RESUMEN", parts.resumen);
    lines.push("", "LO QUE HA FUNCIONADO", ...parts.funciono.map((t) => "- " + t.replace(/\*\*/g, "")));
    lines.push("", "MEJORAS", ...parts.corregir.map((t) => "- " + t.replace(/\*\*/g, "")));
    lines.push("", "PRÓXIMOS PASOS", ...parts.proximos.map((t) => "- " + t.replace(/\*\*/g, "")));
    if (parts.panelUrl) lines.push("", "Panel completo: " + parts.panelUrl);
    return lines.join("\n");
  }

  /** Construye el correo de highlights del mes `key`; {subject, html, text}. Solo usa datos del panel. */
  function buildHighlights(ctx, key) {
    const month = ctx.findMonth(key);
    const rows = kpiRows(ctx, key);
    const a = month.analisis || {};
    const parts = {
      title: ctx.client + " · Highlights del mes (" + capitalize(monthName(key)) + ")",
      eyebrow: "D2C ECOMMERCE · HIGHLIGHTS DEL MES",
      heading: (ctx.client + " · " + monthName(key)).toUpperCase(),
      compare: compareLine(ctx, key),
      bbdd: bbddLines(ctx, key),
      panelUrl: safePanelUrl(ctx.panelUrl),
      headline: headline(ctx, month, rows), rows,
      resumen: String(a.resumen || "").replace(/\*\*/g, ""),
      funciono: takeList(a.funciono), corregir: takeList(a.corregir), proximos: proposalLines(a.propuestas)
    };
    const cols = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="top" width="50%" style="padding-right:8px;"><h3 style="margin:0 0 6px;font-size:14px;color:' + COLOR.verde + ';">Lo que ha funcionado</h3>' + bulletList(parts.funciono) +
      '</td><td valign="top" width="50%" style="padding-left:8px;"><h3 style="margin:0 0 6px;font-size:14px;color:' + COLOR.rojo + ';">Mejoras</h3>' + bulletList(parts.corregir) + "</td></tr></table>";
    const html = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + COLOR.fondo + ';font-family:' + FONT + ';"><tr><td align="center" style="padding:16px;">' +
      '<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:' + COLOR.blanco + ';border:1px solid ' + COLOR.linea + ';">' +
      '<tr><td bgcolor="' + COLOR.navy + '" style="background:' + COLOR.navy + ';padding:28px;"><p style="margin:0;font-family:' + FONT_ARIAL + ';font-size:14px;letter-spacing:3px;color:#C9D6EA;">' + esc(parts.eyebrow) + '</p><h1 style="margin:10px 0 0;font-family:' + FONT_ARIAL + ';font-size:32px;line-height:1.15;font-weight:700;color:' + COLOR.blanco + ';">' + esc(parts.heading) + '</h1><p style="margin:12px 0 0;font-family:' + FONT_ARIAL + ';font-size:15px;line-height:1.5;color:#C9D6EA;">' + esc(parts.compare) + "</p></td></tr>" +
      '<tr><td style="padding:22px 28px 0;"><p style="margin:0;font-size:16px;line-height:1.5;color:' + COLOR.navy + ';font-weight:600;">' + esc(parts.headline) + "</p></td></tr>" +
      '<tr><td style="padding:18px 28px 0;">' + kpiTable(rows) + "</td></tr>" +
      section("1", "Base de datos", bbddHtml(ctx, key)) +
      section("2", "Campañas más destacadas", campaignsHtml(ctx, month)) +
      section("3", "Flujos más destacados", flowsHtml(ctx, month)) +
      section("4", "Resumen del mes", '<p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:' + COLOR.texto + ';">' + richInline(parts.resumen) + "</p>" + cols) +
      section("5", "Próximos pasos", bulletList(parts.proximos)) +
      panelLinkHtml(parts.panelUrl) +
      '<tr><td style="padding:24px 28px;"><p style="margin:0;font-size:12px;color:' + COLOR.apagado + ';">Campañas B2B excluidas. Datos del panel de email de ' + esc(ctx.client) + ".</p></td></tr>" +
      "</table></td></tr></table>";
    return { subject: parts.title, html, text: plainText(parts) };
  }

  root.PanelHighlights = Object.freeze({ checkComplete, buildHighlights });
})(window);
