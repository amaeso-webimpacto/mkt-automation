/* Botones de acción del panel: actualizar, HTML plano y highlights del mes.
   Lee el contexto que expone panel.js y usa los conectores del visor (Gmail, Claude Code Remote). */
(function () {
  "use strict";

  /* ---------- Constantes ---------- */
  const SKILL = "panel-email-cliente";
  const GMAIL = { server: "Gmail", tool: "create_draft" };
  const REMOTE = { server: "Claude Code Remote", tool: "fire_trigger" };
  const TRIGGER_ID_RX = /^trig_[A-Za-z0-9]+$/;
  const COPIED_RESET_MS = 2000;
  const ERROR_TEXT = {
    server_not_connected: "No tienes conectado el conector necesario. Añádelo en claude.ai, Ajustes, Conectores.",
    needs_reauth: "El conector ha caducado. Reconéctalo en claude.ai, Ajustes, Conectores.",
    approval_required: "Hace falta tu aprobación para usar el conector. Vuelve a pulsar el botón y acepta.",
    not_in_manifest: "Este panel no tiene permiso para usar ese conector.",
    blocked_by_policy: "Tu organización bloquea esta acción."
  };

  /* ---------- Utilidades puras ---------- */
  const $ = (name) => document.querySelector('[data-js="' + name + '"]');
  const previousMonthKey = (now) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  };
  const errorMessage = (e) => ERROR_TEXT[e && e.code] || "No se ha podido completar la acción (" + ((e && e.code) || "error") + "). Inténtalo de nuevo más tarde.";

  function updatePrompt(ctx, month) {
    return [
      "Actualiza el panel de email de " + ctx.client + " con la skill " + SKILL + " (modo B, actualizar un mes).",
      "",
      "- Mes: " + month,
      "- Plataforma: " + ctx.platform,
      "",
      "Trabaja solo con datos de " + ctx.client + ": no leas ni uses datos de otros clientes."
    ].join("\n");
  }

  function staticPrompt(ctx) {
    return [
      "Genera la versión HTML plana (estática) del panel de email de " + ctx.client + " con la skill " + SKILL + " (modo D, exportar HTML estático).",
      "",
      "Trabaja solo con datos de " + ctx.client + ": no leas ni uses datos de otros clientes."
    ].join("\n");
  }

  /* ---------- Diálogo ---------- */
  const dialog = () => $("dialogo");

  /** Abre el diálogo con un título; `view` indica qué zonas se muestran. */
  function openDialog(title, view) {
    $("dialogo-titulo").textContent = title;
    $("dialogo-controles").hidden = !view.controls;
    $("dialogo-preview").hidden = !view.preview;
    $("dialogo-texto").hidden = !view.text;
    $("dialogo-texto-label").hidden = !view.text;
    $("dialogo-pie").replaceChildren();
    setMessage(view.message || "", false);
    if (!dialog().open) dialog().showModal();
  }

  function setMessage(text, isError) {
    const el = $("dialogo-mensaje");
    el.textContent = text;
    el.classList.toggle("dialog__msg--error", !!isError);
  }

  function addFooterButton(label, handler, primary) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = primary ? "btn" : "btn btn--ghost";
    b.textContent = label;
    b.addEventListener("click", () => handler(b));
    $("dialogo-pie").appendChild(b);
    return b;
  }

  async function copyText(text, button) {
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copiado";
      setTimeout(() => { button.textContent = label; }, COPIED_RESET_MS);
    } catch (e) {
      const area = $("dialogo-texto");
      area.hidden = false;
      area.value = text;
      area.focus();
      area.select();
      setMessage("No se ha podido copiar automáticamente: el texto está seleccionado, cópialo con Ctrl+C.", true);
    }
  }

  /** Copia con formato mediante la selección del navegador: funciona aunque el portapapeles asíncrono esté bloqueado. */
  function copyRichBySelection(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const holder = document.createElement("div");
    holder.contentEditable = "true";
    holder.className = "dialog__clipboard";
    holder.append(...Array.from(doc.body.childNodes).map((n) => document.importNode(n, true)));
    dialog().appendChild(holder);
    const range = document.createRange();
    range.selectNodeContents(holder);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    const done = document.execCommand("copy");
    selection.removeAllRanges();
    holder.remove();
    return done;
  }

  /** Copia el correo con formato, listo para pegar en el cuerpo de un mensaje de Gmail. */
  async function copyRichMail(mail, button) {
    const label = button.textContent;
    let done = false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([mail.html], { type: "text/html" }), "text/plain": new Blob([mail.text], { type: "text/plain" }) })]);
      done = true;
    } catch (e) {
      done = copyRichBySelection(mail.html);
    }
    if (!done) { copyText(mail.html, button); return; }
    button.textContent = "Copiado: pégalo en Gmail";
    setMessage("Correo copiado con su formato. En Gmail: Redactar, clic en el cuerpo y Ctrl+V (o Cmd+V).", false);
    setTimeout(() => { button.textContent = label; }, COPIED_RESET_MS * 2);
  }

  function showPrompt(title, intro, prompt) {
    openDialog(title, { text: true, message: intro });
    $("dialogo-texto").value = prompt;
    addFooterButton("Copiar petición", (b) => copyText(prompt, b), true);
  }

  /* ---------- Acciones ---------- */
  function actionHtmlPlano() {
    const ctx = window.PanelEmail.getContext();
    showPrompt("HTML plano", "La versión plana la genera la skill fuera del panel. Copia esta petición y pégala en un chat de Claude Code.", staticPrompt(ctx));
  }

  async function fireUpdate(triggerId) {
    const mcp = await window.claude.use("mcp");
    if (!mcp) throw { code: "capability_disabled" };
    return mcp.callTool(REMOTE.server, REMOTE.tool, { trigger_id: triggerId });
  }

  function actionActualizar() {
    const ctx = window.PanelEmail.getContext();
    const month = previousMonthKey(new Date());
    const triggerId = ctx.config.tareaProgramadaId;
    if (!TRIGGER_ID_RX.test(triggerId || "")) {
      showPrompt("Actualizar panel", "Este panel aún no tiene tarea programada asociada. Copia esta petición y pégala en un chat de Claude Code.", updatePrompt(ctx, month));
      return;
    }
    openDialog("Actualizar panel", { message: "Se lanzará ahora la tarea programada de " + ctx.client + ": actualiza el panel con los datos del mes anterior y envía el correo resumen. Tarda unos minutos." });
    addFooterButton("Lanzar actualización", async (b) => {
      b.disabled = true;
      try {
        await fireUpdate(triggerId);
        setMessage("Actualización lanzada. Recibirás el correo resumen cuando termine; recarga el panel después.", false);
      } catch (e) {
        b.disabled = false;
        setMessage(errorMessage(e), true);
      }
    }, true);
  }

  function highlightsFor(ctx, key) {
    const missing = window.PanelHighlights.checkComplete(ctx.findMonth(key));
    return missing.length ? { missing } : { mail: window.PanelHighlights.buildHighlights(ctx, key) };
  }

  async function createDraft(mail) {
    const mcp = await window.claude.use("mcp");
    if (!mcp) throw { code: "capability_disabled" };
    return mcp.callTool(GMAIL.server, GMAIL.tool, { subject: mail.subject, body: mail.text, htmlBody: mail.html });
  }

  function renderHighlights(ctx, key) {
    const footer = $("dialogo-pie");
    footer.replaceChildren();
    const result = highlightsFor(ctx, key);
    const preview = $("dialogo-preview");
    if (result.missing) {
      preview.hidden = true;
      setMessage("El mes no está completo. Falta: " + result.missing.join("; ") + ".", true);
      return;
    }
    preview.hidden = false;
    preview.srcdoc = result.mail.html;
    setMessage("Asunto: " + result.mail.subject, false);
    addFooterButton("Copiar código HTML", (b) => copyText(result.mail.html, b), false);
    addFooterButton("Copiar correo para pegar en Gmail", (b) => copyRichMail(result.mail, b), true);
    addFooterButton("Crear borrador en Gmail", async (b) => {
      b.disabled = true;
      try {
        await createDraft(result.mail);
        setMessage("Borrador creado en Gmail. Revísalo y envíalo tú desde allí.", false);
      } catch (e) {
        b.disabled = false;
        setMessage(errorMessage(e) + " Mientras tanto puedes usar «Copiar correo para pegar en Gmail».", true);
      }
    }, false);
  }

  function actionHighlights() {
    const ctx = window.PanelEmail.getContext();
    if (!ctx.months.length) return;
    openDialog("Email de highlights", { controls: true, preview: true });
    const select = $("highlights-mes");
    select.replaceChildren(...ctx.months.slice().reverse().map((m) => new Option(m.label, m.key)));
    select.onchange = () => renderHighlights(ctx, select.value);
    renderHighlights(ctx, select.value);
  }

  /* ---------- Eventos ---------- */
  const ACTIONS = { actualizar: actionActualizar, "html-plano": actionHtmlPlano, highlights: actionHighlights };

  function onActionClick(event) {
    const button = event.target.closest("[data-js-accion]");
    const handler = button && ACTIONS[button.dataset.jsAccion];
    if (handler) handler();
  }

  function init() {
    const box = $("acciones");
    if (!box) return;
    box.addEventListener("click", onActionClick);
  }

  init();
})();
