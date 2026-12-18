---
name: panel-email-cliente
description: Actualiza cada mes, crea si aún no existe, o exporta en HTML estático el panel de email marketing de un cliente (Klaviyo, iCommkt, Connectif o HubSpot, siempre con tienda Shopify), y pasa el contexto del mes al análisis. Úsala cuando se pida actualizar, crear o revisar el panel o dashboard de email de un cliente, incorporar el contexto del mes, preparar el correo de highlights del mes, o la versión para Google Sites, aunque no se nombre la skill.
---

# Panel de email marketing por cliente

| Versión | Fecha | Creadora | Contacto |
|---|---|---|---|
| 1.10.0 | 17/12/2026 | Ana I. Maeso | amaeso@webimpacto.es |

Cada cliente tiene un artefacto llamado **«Panel Email <Cliente>»** con la línea gráfica de la sociedad que factura. Hoy solo existe la plantilla de **D2C eCommerce**: si el cliente factura con Webimpacto u otra sociedad, avisar y no continuar sin su plantilla. Los datos viven en la base de datos del artefacto (`db`); el diseño es el mismo para todos y está en `plantilla/` dentro de esta skill.

**Norma: cada panel solo con datos de su cliente.** El panel de Azarey lleva solo datos de Azarey, el de Genuins solo de Genuins, y así con todos. Nunca se copian, comparan ni completan cifras, campañas, flujos, contexto o análisis con datos de otro cliente, ni siquiera como ejemplo o referencia. Antes de leer datos, confirmar que el conector es el del cliente del panel (`get_account_context`, `get-shop-info` o el nombre del conector). Una conversación = un cliente: si en la conversación aparecen datos de otro cliente, avisar y pedir una conversación nueva.

**Ficheros de la skill:** este `SKILL.md` (lo común), `plataformas/<plataforma>.md` (cómo sacar los datos de cada plataforma) y `plantilla/` (el panel). **Si falta `plantilla/` o `plataformas/`** (por ejemplo, si se subió solo el `SKILL.md`), no improvisar: obtenerlos del repositorio `amaeso-webimpacto/mkt-automation`, rama `main`, en `.claude/skills/panel-email-cliente/` (con `add_repo` y clonado si hace falta). Si tampoco hay acceso, avisar de que hay que reinstalar la skill con el zip completo.

## Paso 0 · ¿Actualizar o crear?

1. Identificar el cliente, su plataforma y el mes. Si no se dice el mes, es el **mes anterior** al de hoy. No cerrar un mes antes del día que marque la ventana de atribución de su plataforma (ver `plataformas/`); avisar si se pide antes.
2. Buscar su panel: `Artifact` con `action: "list"` (`scope: "all"`) y localizar el título «Panel Email <Cliente>». Si hay un enlace en la petición, usarlo.
3. **Existe → actualizar** (modo B). **No existe → crear** (modo A), y antes confirmar con quien lo pide que es un cliente nuevo.
4. Leer **solo** el fichero de su plataforma: `plataformas/klaviyo.md`, `plataformas/icommkt.md`. Para Connectif y HubSpot todavía no hay fichero: datos a mano (ver modo A).

Lo normal, una vez creados los paneles, es actualizar.

**Actualización automática:** la skill `programar-panel-email` crea la tarea programada mensual de uno o varios clientes (una tarea por cliente) con el texto de su `plantilla-tarea.md`. Si cambia el modo B o los datos manuales, revisar también esa plantilla. Esa tarea **no** genera los highlights (modo E): se piden aparte cuando el panel está completo.

**Listado «Paneles Email»** (https://claude.ai/artifact/Tstgau5tAfbTJ3Fauz7cQc): reúne el enlace de cada panel, un aviso por cliente con los datos que hay que meter a mano y peticiones listas para copiar (actualizar un mes o crear un panel) que cada persona pega en su propia conversación con esta skill. El código está en `dashboards/hub/` del repositorio.

## Criterios comunes (iguales en todas las plataformas)

| Dato | Criterio |
|---|---|
| Campañas B2B / mayoristas | Fuera de todo cálculo (`b2b: true`). Nombre con B2B, BSB, MAYORISTA o [Seguimiento], **o** alguna audiencia, lista o segmento de envío con «MAYORISTA» o «B2B». Mirar siempre las audiencias, no solo el nombre. **Exclusiones propias del cliente:** si `config/cliente.exclusiones` trae textos, se marca también `b2b: true` toda campaña cuyo nombre, audiencia o remitente contenga alguno. Se marcan por defecto al cargar y el equipo las recupera en «Editar datos» con la casilla «Incluir». |
| Ingresos canal email (Shopify) | Atribución **último clic no directo**. Antes de usar el conector de Shopify, `get-shop-info` y confirmar que la tienda es la del cliente. **En clientes iCommkt es la única fuente de ingresos del canal (la plataforma no da revenue) y el conector de Shopify de la tienda del cliente es obligatorio**: si no está conectado o es de otra tienda, avisar con un warning y parar la actualización sin escribir el mes hasta que lo reconecten (los ingresos de Shopify no se dejan como dato manual; la venta neta sí sigue siendo siempre manual, de la fuente del cliente). En el resto de plataformas, si no es la tienda del cliente, no usar esos datos y dejarlo como dato manual. |
| Venta neta | **Siempre dato manual** que facilita el cliente. |
| BBDD enviamos | Destinatarios de la **última campaña B2C** enviada en el mes. Si se envía por idiomas o segmentos (iCommkt), la **suma** de todas sus versiones. |
| BBDD total, suscritos y activos | El día de la actualización. Cómo se obtienen depende de la plataforma (`plataformas/`): en iCommkt, suscritos = segmento(s) Masterdata_total y activos = contactos activos de iCommkt. |
| Flujos | De la plataforma de email. En clientes iCommkt también salen de Shopify: cargar ambos, con la herramienta en el nombre del flujo. |
| Reparto Shopify campañas / flujos | Si Shopify da el reparto real, se guarda en `shopify.revCampanas` y `shopify.revFlujos`. Si no (lo normal en Klaviyo), el panel lo **estima en proporción a la atribución de la plataforma**: Shopify campañas = canal Shopify × revenue de campañas ÷ (campañas + flujos) de la plataforma, y lo mismo para flujos, mes a mes. Se muestra marcado como estimado. Ejemplo: plataforma 10.000 € (2.000 campañas, 8.000 flujos) y Shopify 5.000 € → 1.000 € campañas y 4.000 € flujos. No guardar la estimación en la base de datos: la calcula el panel. |
| Facturación Klaviyo (solo Klaviyo) | Consumo del plan el día de la actualización: perfiles activos y emails enviados, con lo usado y el límite del plan, del periodo de facturación en curso (no coincide con el mes natural). Se guarda en `facturacion` del mes que se actualiza; el porcentaje lo calcula el panel. En el resto de plataformas no se carga y el apartado no se muestra. |
| Segmento de envío y asunto | Audiencias, listas o segmentos incluidos y excluidos de cada campaña, guardados en `audiences`, y su asunto en `subject`. Las mejores campañas los muestran en sus tarjetas. |

## Datos del panel

- `config/cliente`: `cliente`, `plataforma` (se muestra en el panel: «Klaviyo», «iCommkt»…), `tienda`, `sociedad`, `conector`, datos propios de la plataforma (por ejemplo `metricaPlacedOrder` en Klaviyo), `flujos` (`id → {name, status, nota}`; `status`: `live`, `manual`, `draft`, `archived` o `deleted`, el estado del flujo en la plataforma el día de la actualización; `nota` opcional: explicación del equipo de por qué el flujo rinde así, que se muestra como «Por qué:» en su tarjeta de «Salud de flujos»; los flujos de prueba no se cargan), `marcas` (opcional, solo clientes con varias marcas en la misma cuenta: `[{name}, {name, match}]`; la que no tiene `match` es la marca por defecto y las demás agrupan las campañas cuyo nombre contiene `match`), `mercados` (opcional, solo clientes que envían por país con prefijo en el nombre de la campaña, como «ES - …»: `[{code, name}]`; activa «Rendimiento por mercado» en la pestaña Campañas, con una fila por mercado y «Otros» para las campañas sin uno de esos prefijos), `pestanasOcultas` (opcional: lista de pestañas que el cliente no quiere ver, por su `data-tab`: `campanas`, `flujos`, `interanual` o `analisis`; «General» y «Editar datos» no se pueden ocultar), `carpetaExports` (opcional, **solo clientes iCommkt**: enlace de la carpeta de Drive donde se suben los exports de iCommkt del cliente, uno por mes), `exclusiones` (opcional: lista de textos, por ejemplo un remitente o marca ajena a la tienda, que marcan como excluida, igual que B2B, toda campaña cuyo nombre, audiencia o remitente los contenga), `flujosPorCrear`, `accionesFlujos` (opcional: acciones manuales sobre flujos, líneas `título | prioridad | detalle`, que se suman a «Oportunidades en los flujos» ordenadas por prioridad), `estrategia` (`campanas`, `flujos`, `segmentacion`, `captacion`; líneas `título | prioridad | detalle`), `criterios`, `notaFuentes` (texto del pie del panel con las fuentes y criterios de ese cliente).
- `months/<AAAA-MM>`: `key`, `label` («Oct 26»), `shopify {rev, ventaNeta, revCampanas, revFlujos}` (los dos últimos solo con reparto real de Shopify), `bbdd {total, activos, suscritos, enviamos}`, `facturacion {perfiles {usados, max}, emails {usados, max}, periodoInicio, periodoFin, fecha}` (solo Klaviyo; fechas `AAAA-MM-DD`), `campaigns` (`id, name, subject, date, hour, recipients, or, ctr, ctor, cr, unsub, conv, rev, aov, rpr, b2b, audiences, marca`; `subject` es el asunto; `hour` es la hora de envío 0-23 en la hora local de la cuenta y alimenta «Análisis por día y hora de envío»; `marca` solo se guarda para corregir a mano la marca que sale del nombre; `mercado` solo se guarda para corregir a mano el mercado cuando el prefijo del nombre no coincide con la audiencia, con un `code` de `config.mercados`), `flows` (`id → {r, o, c, p, rev}`), `contexto`, `analisis {resumen, funciono, corregir, acciones, propuestas}`, `fuentes {klaviyo, shopify, bbdd}` (`fuentes.klaviyo` guarda la fuente de la plataforma de email, sea cual sea), `actualizacion {fecha, modo}` (`manual` o `programada`), `updatedAt`.
- Porcentajes como fracción (0,35 = 35 %). Un dato que la plataforma no da se guarda como `null`, nunca como 0. Lectura y escritura con `ArtifactData`, siempre leyendo antes y escribiendo con `if_version`.

## Modo B · Actualizar un mes

1. **Leer primero** `months/<mes>` (si existe) y `config/cliente`. Respetar todo lo escrito por el equipo: contexto, venta neta, ingresos Shopify y valores corregidos a mano. No sobrescribirlos.
2. **Campañas, flujos y BBDD** como indique `plataformas/<plataforma>.md`. Si la petición trae un enlace de Drive al export de iCommkt, seguir «Export de iCommkt» de `plataformas/icommkt.md`. Guardar audiencias y hora de envío, y marcar B2B y `config.exclusiones`. Revisar siempre el **estado de cada flujo** y guardarlo en `config.flujos`: un flujo con ingresos que pasa a borrador o manual va a `analisis.corregir`. En Klaviyo, también el consumo del plan (`facturacion`).
3. **Shopify:** `get-shop-info` y confirmar que es la tienda del cliente. En clientes **iCommkt es obligatorio**: si el conector falta o es de otra tienda, avisar con un warning y **parar antes de escribir nada** (también en la tarea programada: avisar en el correo) hasta que lo reconecten. En el resto, solo si el conector está en la tienda del cliente.
4. **Análisis** con el contexto del mes (modo C) y voz D2C (abajo).
5. Escribir `months/<mes>` con `actualizacion: {fecha: <ahora en ISO>, modo: "manual"}` (o `"programada"` si la lanza la tarea programada) y, si cambia, `config/cliente`.
6. **Versión estática** (modo D) y entregarla.
7. **Resumen** para quien lo pidió: qué se ha cargado, qué falta de dato manual y anomalías (campañas sin audiencia, B2B dudosas, saltos raros).
8. **Si la petición viene del listado «Paneles Email»** (lo indica y trae su enlace), dejar el resultado allí: `ArtifactData update` de `paneles/<id>`, leyendo antes y con `if_version`, con `ultimaActualizacion {fecha, mes, estado, nota}` (`estado`: `ok`, `incompleta` o `error`) y `pendientesManual` (lista `{dato, mes, detalle}` de lo que el equipo tiene que meter a mano en «Editar datos» porque sigue vacío tras la carga: venta neta, ingresos de Shopify si el conector no es de su tienda y lo que su fichero de plataforma marque como manual; `[]` si no falta nada). El listado muestra esa lista como aviso del cliente. Sin cifras ni datos personales: el listado es común a todos los clientes.

## Modo A · Crear el panel de un cliente nuevo

Pedir solo lo que falte: nombre, sociedad que factura, plataforma, conector, y en clientes iCommkt la carpeta de Drive de sus exports (`carpetaExports`), desde qué mes cargar y, si existe, el panel o la hoja anterior para el histórico.

**Al publicar un panel (nuevo o existente) usar siempre la plantilla vigente:** regenerar su `index.html` con `node plantilla/nuevo-cliente.js <slug> "<Nombre>" [carpeta] --force` y publicar ese fichero con `panel.css`, `panel.js`, `highlights.js`, `acciones.js` y `logo_d2c.png` de la misma plantilla. Si se publica un `index.html` antiguo con un `panel.js` nuevo, faltan partes del panel (secciones, columnas, campos de edición).

1. Copiar la carpeta `plantilla/` de esta skill a la carpeta de trabajo (el `Artifact` solo publica ficheros de la carpeta de trabajo o del scratchpad) y ejecutar `node plantilla/nuevo-cliente.js <slug> "<Nombre>"`.
2. Publicar: `Artifact` con `file_path` `<slug>/index.html`, `files` `{"panel.css": ..., "panel.js": ..., "highlights.js": ..., "acciones.js": ..., "logo_d2c.png": ...}` desde la copia de `plantilla/`, `capabilities: {db: {}, user: {}, mcp: {servers: [{server: "Gmail", tools: ["create_draft"]}, {server: "Claude Code Remote", tools: ["fire_trigger"]}]}}` (declararlas antes de publicar si el panel ya existe), `icon: "chart"`, y una `description` de una frase.
3. Histórico: del panel anterior si lo hay (cuadrar sus cifras con la plataforma en uno o dos meses antes de cargarlo todo); si no, mes a mes desde la plataforma. Si las respuestas son grandes, delegar en un agente que escriba un JSON y devuelva solo el recuento.
4. Cargar `config/cliente` (con `plataforma`, `conector`, `notaFuentes` y `panelUrl`, el enlace del artefacto del panel: `https://claude.ai/artifact/...`, que usa el correo de highlights) y los meses con `ArtifactData batch` (máximo 50 escrituras por lote).
5. Redactar el análisis del último mes y comprobar con un `list` de `months` usando `as_level: "view"`.
6. Dar el enlace y recordar que es privado hasta que se comparta desde «Compartir».
7. **Registrar el panel en el listado «Paneles Email»**: `ArtifactData set` de `paneles/<id del artefacto del panel>` con `cliente`, `plataforma`, `url`, `ultimaActualizacion` y `pendientesManual` como en el paso 8 del modo B.

Plataformas sin conector: mismo panel; los datos del mes se cargan desde la exportación que pase el equipo o a mano en «Editar datos».

## Modo C · Pasar el contexto al análisis

El equipo escribe el contexto, el análisis del mes y el marco estratégico en «Editar datos»: es el único sitio donde se editan, y «Análisis y contexto» los muestra en modo lectura. Al actualizar, o cuando se pida:
- Cada acción del contexto pasa a `analisis.acciones` (lo hecho en negrita y con fecha si se conoce). Comprobar en la plataforma lo verificable (por ejemplo, que un flujo existe y desde cuándo) y decir lo que no se ha podido comprobar.
- Ajustar `resumen` y `corregir` si el contexto explica un dato.
- Actualizar `config.estrategia` y `config.flujosPorCrear` si algo pasa de «por hacer» a «hecho» o «medir».

## Modo D · Versión estática para Google Sites

1. Exportar: `ArtifactData list` de `months` y `get` de `config/cliente`, ambos con el mismo `out_dir`.
2. `node plantilla/build-static.js "<Nombre>" <out_dir> "Panel-Email-<Cliente>-<AAAA-MM>.html"`.
3. Entregar el fichero. Se pega en Google Sites con «Insertar» → «Insertar código». Es una foto fija de ese momento, sin edición; los datos van dentro del código, así que solo para Sites privados.

## Modo E · Highlights del mes por email

Correo con los highlights de un mes cerrado, con la estructura del informe semanal D2C: cabecera, titular, cifras clave frente al mes anterior, secciones numeradas y próximos pasos. Se pide **aparte** de la actualización (desde el listado «Paneles Email»): la tarea programada no lo genera, porque la venta neta es siempre dato manual y el panel no está completo hasta que el equipo la mete.

1. **Comprobar que el panel está completo.** Leer `months/<mes>` y `config/cliente`. Está completo si el mes tiene campañas, `bbdd` sin `null`, `shopify.rev` y `shopify.ventaNeta` rellenos y `analisis.resumen` escrito, y si en la fila del listado `paneles/<id>` no queda en `pendientesManual` ningún dato de ese mes (si no hay fila, vale con lo anterior). Si falta algo, **no generar nada**: listar lo que falta y pedir que se meta en «Editar datos». Solo se sigue con datos incompletos si quien lo pide lo confirma, y entonces el correo dice qué cifras no constan.
2. **Solo datos del panel.** Los highlights salen de `months/<mes>`, del mes anterior y del mismo mes del año anterior si existe, y de `config/cliente`. No se llama a la plataforma de email ni a Shopify.
3. **Contenido**, en este orden:
   - Cabecera: línea pequeña «D2C ECOMMERCE · HIGHLIGHTS DEL MES», título grande en mayúsculas «<CLIENTE> · <MES AÑO>» en Arial negrita y una línea con la comparación («Comparado con <mes anterior> y el mismo mes del año anterior»).
   - Titular: un párrafo con la conclusión del mes y la cifra principal con su variación.
   - Cifras clave, cada una con ▲/▼ y variación frente al mes anterior y al año anterior: revenue de email, de campañas y de flujos, open rate, CTR y tasa de baja. Sin B2B.
   - **1. Base de datos** (bloque destacado, cifra grande por campo): total, activos, suscritos y enviamos, con variación frente al mes anterior.
   - **2. Campañas:** las tres mejores por ingresos con asunto, fecha, destinatarios, OR, CTR y revenue.
   - **3. Flujos:** los tres con más ingresos.
   - **4. Resumen del mes:** `analisis.resumen`, y en dos columnas «Lo que ha funcionado» (`analisis.funciono`) y «Mejoras» (`analisis.corregir`), 4 puntos como máximo cada una.
   - **5. Próximos pasos:** de `analisis.propuestas`.
   - Pie: botón «Ver el panel completo» con el enlace de `config/cliente.panelUrl` (si no consta, se omite).
4. **Voz y datos:** la del análisis (abajo). Sin datos personales de clientes finales y sin cifras de otro cliente. Si un dato es `null`, se escribe «sin dato», nunca 0.
5. **HTML de correo** con la paleta D2C (`--navy`, `--azul`, `--texto`, `--verde`, `--rojo` de `plantilla/panel.css`), tablas para la maquetación, sin imágenes externas y con `alt` en las que haya. Los clientes de correo solo respetan estilos en línea, por eso es la única excepción a la norma de no usar CSS en línea. Texto en negro sobre blanco o blanco sobre navy, para cumplir el contraste AA; ▲ en verde y ▼ en rojo siempre acompañados del texto de la variación, nunca solo por color.
6. **Entrega: borrador en Gmail, nunca envío.** `create_draft` con `htmlBody` y `body` (mismo contenido en texto plano), para quien lo pide salvo que indique otros destinatarios. Asunto: «<Cliente> · Highlights del mes (<Mes Año>)». Dar el enlace al borrador y avisar de que lo revisa y envía esa persona.

### Botones en el panel

Cada panel (no la versión estática) trae tres botones en la cabecera: **Actualizar panel** (lanza la tarea programada guardada en `config/cliente.tareaProgramadaId` con `fire_trigger`; si no hay tarea, muestra la petición del modo B para pegarla en un chat), **HTML plano** (muestra la petición del modo D para pegarla en un chat) y **Generar email highlights** (ventana con selector de mes, vista previa, «Copiar HTML» y «Crear borrador en Gmail»). El correo del botón lo monta el propio panel con la plantilla `highlights.js`, con la misma estructura que este modo pero sin la comprobación de `pendientesManual` del listado y sin redactar texto nuevo: usa `analisis` del mes. Nunca envía: solo crea el borrador. Si se pide por chat, se sigue este modo.

## Análisis: forma y voz

- `resumen` (un párrafo), `funciono` y `corregir` (3-5 puntos con cifra y comparación con el mes o el año anterior), `acciones`, `propuestas` (`título | cuándo | descripción`, apoyadas en lo que ha funcionado en el histórico).
- Cada punto empieza con la idea en `**negrita**` y sigue con el dato.
- Voz D2C: titulares que afirman, cifras con periodo, sin emojis ni exclamaciones, sin «no es X, es Y». No inventar causas: si un dato no se explica, decirlo y proponer comprobarlo.

## Historial de versiones

| Versión | Fecha | Cambios |
|---|---|---|
| 1.10.0 | 17/12/2026 | Botones en cada panel: actualizar (tarea programada), HTML plano (petición para el chat) y highlights con vista previa, copiar HTML y borrador en Gmail. Nuevos ficheros de plantilla `highlights.js` y `acciones.js`; los paneles necesitan la capacidad `mcp` y republicarse con la plantilla vigente. Incluye todo lo de la 1.9.0. |
| 1.9.0 | 17/12/2026 | Modo E: highlights del mes por email (borrador en Gmail), solo con el panel completo y a petición desde el listado «Paneles Email». Incluye todo lo de la 1.8.1. |
| 1.8.1 | 12/11/2026 | La pestaña Campañas ya no falla en campañas sin revenue (iCommkt): «€ por destinatario» muestra «—». Hay que republicar el `panel.js` de los paneles iCommkt ya creados. |
| 1.8.0 | 12/11/2026 | Solo clientes iCommkt: carpeta de Drive de los exports de cada cliente (`config.carpetaExports`), que se usa si no se pega un enlace; se pide al crear el panel. La venta neta sigue siendo siempre dato manual. |
| 1.7.0 | 12/11/2026 | Norma iCommkt: el conector de Shopify de la tienda del cliente es obligatorio y, si falta, la actualización se para con un aviso. Lectura del export de iCommkt desde un enlace de Drive. `config.exclusiones` para excluir por defecto envíos ajenos, recuperables en «Editar datos». Limpieza de filas duplicadas en «Criterios comunes». |
| 1.6.3 | 12/11/2026 | Los gráficos de evolución mensual (canal email y venta neta, BBDD, envíos, revenue de campañas y flujos por mes) muestran siempre todo el histórico; los meses fuera del periodo seleccionado salen atenuados. Los gráficos por campaña, flujo o mercado siguen el periodo. |
| 1.6.2 | 12/11/2026 | Nota por flujo (`config.flujos[id].nota`) con el porqué de su rendimiento en «Salud de flujos». Acciones manuales sobre flujos (`config.accionesFlujos`) en «Oportunidades en los flujos», que ahora se ordenan por prioridad. |
| 1.6.1 | 12/11/2026 | Los chips de variación de los KPI comparan con el año anterior si hay datos; si no, con el mes anterior («vs mes ant.») o con el periodo anterior de la misma duración («vs periodo ant.»). La BBDD compara con el mes anterior si no hay año anterior. Verde si mejora, gris si no. |
| 1.6.0 | 12/11/2026 | Bloque «Rendimiento por mercado» en la pestaña Campañas (tabla y gráfica de OR y CTR por país), activado con `config.mercados`; campo `mercado` para corregir el mercado de una campaña. `config.pestanasOcultas` oculta pestañas a un cliente sin tocar la plantilla. Primer cliente: Tuc tuc. |
| 1.5.0 | 10/11/2026 | Estado de cada flujo en la tabla de flujos, con aviso si un flujo con ingresos está en borrador. Bloque «Análisis por día y hora de envío» (campo `hour`). Desglose por marca opcional (`config.marcas` y campo `marca`). |
| 1.4.0 | 10/11/2026 | Nuevo apartado «Facturación Klaviyo» en la pestaña General, solo en clientes Klaviyo: perfiles activos usados y emails enviados del periodo de facturación, con su porcentaje sobre el plan. Se guarda en `facturacion` de cada mes y se edita en «Editar datos». Las secciones de General se numeran solas. |
| 1.3.0 | 09/11/2026 | El análisis del mes y el marco estratégico se editan en «Editar datos» (junto con el contexto); «Análisis y contexto» queda en modo lectura. «Vs año anterior» muestra las mejores campañas del periodo y del periodo comparado (año anterior o, si no hay datos, el periodo anterior). Las tarjetas de mejores campañas muestran el asunto (`subject`), que también se edita en «Editar datos». `nuevo-cliente.js --force` regenera el `index.html` de un panel desde la plantilla antes de publicar. |
| 1.2.1 | 09/11/2026 | En «Editar datos», cada campaña tiene una casilla «Incluir» (desmarcada = B2B, fuera de los cálculos). La cabecera de las tablas ya no queda por debajo de los campos al desplazarse. |
| 1.2.0 | 09/11/2026 | Reparto de los ingresos de Shopify entre campañas y flujos en proporción a la atribución de la plataforma (o real si Shopify lo da). Norma explícita: cada panel solo con datos de su cliente. El contexto del mes se edita solo en «Editar datos». |
| 1.1.0 | 07/11/2026 | Instrucciones por plataforma en `plataformas/` (Klaviyo e iCommkt). El panel muestra la plataforma de cada cliente y el pie de fuentes se configura por cliente (`notaFuentes`). Bloque de versión y autoría. |
| 1.0.0 | 06/11/2026 | Primera versión: panel D2C con base de datos, criterios comunes, actualización mensual, contexto y versión estática. Basada en Klaviyo (Azarey). |
