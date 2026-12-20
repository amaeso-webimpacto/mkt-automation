---
name: auditoria-ux-ecommerce
description: Auditoría UX de una tienda online (Shopify, Magento, PrestaShop o VTEX) navegando su URL en vivo en móvil y escritorio, con evaluación heurística (Nielsen) puntuada por área (home, listado, ficha, carrito, checkout, cuenta, buscador y navegación), accesibilidad básica WCAG 2.1 AA y hallazgos priorizados por impacto y esfuerzo. Úsala siempre que se pida una auditoría UX, revisión de usabilidad, análisis de la experiencia de compra, CRO cualitativo, "qué falla en la web", revisar el checkout o la ficha de producto, o preparar una propuesta de mejoras de una tienda, aunque no se nombre la skill.
---

# Auditoría UX de ecommerce

| Versión | Fecha | Creadora | Contacto |
|---|---|---|---|
| 1.1.0 | 20/12/2026 | Ana I. Maeso | amaeso@webimpacto.es |

Una conversación = un cliente. Si aparece otro cliente, avisar y pedir conversación nueva.

## Antes de empezar

1. Confirmar cliente, URL de la tienda, plataforma y versión (si no constan, preguntar) y mercado/idioma a auditar.
2. Confirmar la sociedad que factura al cliente (ficha del cliente) para elegir la línea gráfica del informe: Webimpacto, D2C eCommerce o Fotografía eCommerce. Si no consta, usar Webimpacto y avisarlo.
3. Fijar alcance: todas las áreas o solo parte (p. ej. embudo de compra). Las áreas están en `references/areas-y-heuristicas.md`.

## Cómo auditar

1. Navegar la URL en vivo con el navegador disponible (ver las skills `anthropic-skills:built-in-browser` o `anthropic-skills:chrome-browser`), en dos viewports: móvil (390 px de ancho) y escritorio (1440 px). Capturar pantalla de cada área.
2. Recorrer el embudo real: home → listado → ficha → añadir al carrito → carrito → checkout (**hasta el paso de pago, sin completar ningún pedido ni introducir datos de pago**). No registrarse ni enviar formularios con datos reales; si hace falta probar, usar datos sintéticos y solo en staging.
   Notas prácticas: rechazar las cookies no esenciales en el banner antes de seguir (el banner tapa la primera pantalla en móvil y hay que anotarlo); coger el producto de la parrilla del listado, no de módulos de cabecera o recomendaciones; elegir talla o variante antes de añadir al carrito, porque sin ella la tienda no añade y el carrito queda vacío; cuando el carrito está vacío, el checkout redirige a la home y eso no es un fallo.
3. Evaluar cada área con la lista de `references/areas-y-heuristicas.md`: heurísticas de Nielsen, comprobaciones propias de ecommerce y accesibilidad (contraste, foco visible, teclado, etiquetas de formulario, alt, jerarquía de encabezados).
   Mide en lugar de estimar: contraste calculado sobre fondos sólidos (descarta los falsos positivos sobre imágenes), orden de tabulación y foco visible, tiempos de carga y desplazamiento de diseño, tamaño de texto y de zonas táctiles. Prueba también buscador (con errata y sin resultados), filtros y orden, menú móvil, guía de tallas, cuenta y página 404, no solo el embudo de compra.
   Antes de dar por cierto un hallazgo negativo, comprueba que tu herramienta no se equivoca (un selector que no encuentra algo no prueba que no exista) y revisa la captura. Si más tarde descubres un error propio, corrígelo de forma explícita en el informe.
4. Puntuar cada área de 0 a 5 con el criterio de la referencia y justificar con evidencia (captura y URL), no con opinión.
5. Separar siempre **verificado** (visto en la web) de **supuesto** (hipótesis que requiere analítica, test A/B o investigación). No afirmar causas de conversión sin datos.

## Priorización

Cada hallazgo lleva: área, dispositivo, evidencia, problema, impacto en usuario (alto/medio/bajo), esfuerzo (alto/medio/bajo) y recomendación. Ordenar en cuadrante: quick wins (impacto alto, esfuerzo bajo) primero. Las recomendaciones deben ser viables con los mecanismos de la plataforma (tema duplicado en Shopify, módulos/overrides en PrestaShop, módulos propios en Magento, apps de IO en VTEX), nunca tocando el núcleo.

## Entregable

Documento con la línea gráfica de la sociedad que factura (ver `anthropic-skills:docs` o `anthropic-skills:docx`) con esta estructura:

1. Resumen ejecutivo: puntuación global, 3 mayores problemas, 3 quick wins.
2. Alcance y método (URL, fecha, dispositivos y que son emulados) con una tabla de cobertura: probado, parcial y no probado.
3. Puntuación por área (tabla).
4. Hallazgos por área, con capturas.
5. Aciertos medidos, para que el cliente sepa qué conservar.
6. Matriz impacto/esfuerzo y hoja de ruta propuesta.
7. Qué queda sin verificar y qué datos o tests lo resolverían.

Si hay analítica agregada disponible (GA4 vía Windsor.ai), úsala solo como contexto con métricas agregadas, nunca datos personales. Si se proponen migraciones o rediseños, indicar que hay que conservar URLs o definir los 301 antes de cerrar.
