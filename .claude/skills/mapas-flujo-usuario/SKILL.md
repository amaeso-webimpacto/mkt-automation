---
name: mapas-flujo-usuario
description: Crea mapas de flujo de usuario (user flows) de una tienda online o proceso digital, en FigJam editable y en HTML compartible con Mermaid. Muestra pasos, decisiones, puntos de fricción y salidas (compra, registro, devolución, búsqueda, recuperación de contraseña, checkout como invitado). Úsala siempre que se pida un mapa de flujo, user flow, recorrido o journey de usuario, flujo de compra o checkout, arquitectura de pasos de una web, o documentar cómo navega un usuario, aunque no se diga "flujo de usuario".
---

# Mapas de flujo de usuario

| Versión | Fecha | Creadora | Contacto |
|---|---|---|---|
| 1.0.0 | 19/12/2026 | Ana I. Maeso | amaeso@webimpacto.es |

Una conversación = un cliente. No mezclar flujos ni datos de otros clientes.

## Antes de empezar

1. Fijar cliente, plataforma y versión, el objetivo del usuario (p. ej. «comprar como invitado») y el punto de partida (tráfico de Meta, email, buscador…). Si es ambiguo, preguntar.
2. Elegir la línea gráfica según la sociedad que factura al cliente (Webimpacto, D2C eCommerce o Fotografía eCommerce). Si no consta, usar Webimpacto y avisarlo.
3. Decidir el origen: flujo **actual** (as-is, verificado navegando la URL o con una auditoría UX previa) o flujo **propuesto** (to-be). No mezclarlos en el mismo mapa; si se hacen ambos, dos mapas y una comparativa.

## Cómo construirlo

1. Redactar primero el flujo como lista numerada: pantalla, acción del usuario, decisión, resultado y salida de error. Validarlo con el usuario si hay dudas.
2. Convertirlo en un diagrama con un solo objetivo por mapa. Convenciones fijas para que cualquier persona lo lea igual:
   - Óvalo: inicio y fin. Rectángulo: pantalla o paso. Rombo: decisión. Paralelogramo: dato introducido.
   - Etiqueta en cada flecha de decisión («Sí», «No», «Con stock»).
   - Marcar con color y símbolo (no solo color, por accesibilidad) las fricciones detectadas y las salidas de abandono.
3. Máximo unos 15–20 nodos por mapa; si crece, dividir en submapas (compra, cuenta, devolución).
4. Añadir debajo del diagrama una tabla de fricciones: paso, problema, severidad y recomendación. Indicar qué es verificado y qué es supuesto.

## Entregables

- **FigJam**: cargar primero la skill `/figma-generate-diagram` y usar `generate_diagram` del conector de Figma; después `create_session` con la fileKey si se edita un archivo existente.
- **HTML compartible**: página con el diagrama en Mermaid y la tabla de fricciones, en la línea gráfica del cliente, con contraste AA, texto alternativo descriptivo del diagrama y la tabla como equivalente accesible. Sin estilos ni scripts en línea con lógica; CSS en archivo separado. Publicar como artefacto privado y dar el enlace.

No incluir datos personales de clientes finales ni credenciales en capturas o ejemplos; usar datos sintéticos.
