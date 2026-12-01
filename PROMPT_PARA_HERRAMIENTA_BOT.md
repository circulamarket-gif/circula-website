# Instrucción para herramienta que mantiene el bot CIRCULA

La API compartida de web y app ya está implementada en `app/api_app.py` y se conecta al motor del bot desde `app/arranque.py`. Usa `CIRCULA_API_V1.yaml` y `GUIA_INTEGRACION_WEB_APP_BOT.md` como referencia actual. Primero compara estos archivos con el repositorio activo. No vuelvas a crear la API ni cambies rutas que ya usa Flutter o la web sin comprobar los consumidores.

No leas ni muestres `.env`, credenciales, tokens, contraseñas, documentos privados o datos reales de usuarios. No ejecutes migraciones sobre la base de producción. Protege los flujos de Telegram y WhatsApp.

La API actual comparte los manejadores del bot para `POST /sesion`, `POST /mensaje`, `GET /mensajes`; ofrece catálogo y menú en `/restaurantes/...`, catálogo y fotos publicados en `/tiendas/...` y reenvía rutas de cuenta bajo `/app/...`. La web y Flutter deben enviar callback IDs reales y dibujar los eventos/botones del bot; no duplicar la lógica de conversación.

Las rutas de catálogo marketplace unificado, elegibilidad VIP/curación de portada, pago mediante enlace y bandeja de brokers para web/app no están en esta API. Si se trabajan después, agregar primero autorización de servidor, datos filtrados y pruebas sintéticas; no exponer contacto privado. No afirmar que una ruta existe si no aparece implementada.

Al finalizar cambios futuros, reporta rutas añadidas o modificadas, consumidores afectados y limitaciones que siguen pendientes.
