# Mi Turno Minero — PWA Automática de Turnos y Feriados

🌐 **Producción en vivo:** https://turnos.redenlace.cl

Aplicación Web Progresiva (PWA) oficial del ecosistema **Enlace** 100% offline para trabajadores de minería que automatiza la proyección de turnos, días de viaje (Subida y Bajada) y el impacto en feriados nacionales.

## Características principales

- **Cuestionario rápido e instantáneo**:
  - Turnos soportados: `7x7`, `14x14`, `10x10`, `4x3`, `5x2`.
  - Selección de día de comienzo (Día 1 de trabajo) y horizonte de **3, 4, 5, 6 meses o Año Completo (12 meses)**.
  - Selector de feriados oficiales para **Chile 🇨🇱**, **Perú 🇵🇪** y **Argentina 🇦🇷** (con cálculo automático de Semana Santa y feriados trasladables/irrenunciables).
- **Días de viaje diferenciados**:
  - **Bajada** (violeta): último día del bloque de trabajo.
  - **Subida** (celeste/cyan): último día del bloque de descanso.
  - Activables o desactivables con un toque según el tipo de turno.
- **Calendario visual por semanas**:
  - Semanas marcadas con barra cromática lateral y bloques continuos por estado.
  - Detalle interactivo al tocar cualquier día.
- **Informe de feriados y exportación**:
  - Resumen de cuántos feriados importantes (Navidad, Año Nuevo, Fiestas Patrias, Día del Trabajador, Semana Santa) estarás **en descanso**, **trabajando** o **viajando**.
  - Compartir resumen por **WhatsApp / portapapeles**, exportar eventos `.ICS` al calendario del teléfono e **Imprimir / Guardar PDF**.

## Comandos

```powershell
cd d:\Proyectos\apps\Enlace_Soluciones\turnos-mineria
npm run dev      # Servidor local de desarrollo
npm run build    # Compilar PWA de producción con Service Worker offline
npm run deploy   # Desplegar directamente a https://turnos.redenlace.cl (Cloudflare Workers)
```
