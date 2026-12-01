# Instrucción para herramienta que desarrolla la app Flutter CIRCULA

El bot ya expone una API compartida bajo `/api/v1` en el servidor combinado. Revisa `CIRCULA_API_V1.yaml` y `GUIA_INTEGRACION_WEB_APP_BOT.md` junto con el código activo antes de cambiar nada. La API web/app no usa las rutas propuestas antiguamente `/assistant/...` ni las rutas inglesas `/restaurants`: el chat compartido usa `/sesion`, `/mensaje` y `/mensajes`; restaurantes usa `/restaurantes`, `/restaurantes/categorias` y `/restaurantes/{id}/menu`; tiendas usa `/tiendas` y `/tiendas/productos/{id}/foto`.

Conserva el diseño actual y protege secretos. No leas ni copies `.env`, tokens, contraseñas o datos privados reales. No empaquetes secretos en Flutter.

1. Mantén el login y registro de cliente existentes (`/app/login`, `/app/signup`, `/app/register`, `/app/me`, `/app/logout`, `/app/terms`). Usa almacenamiento seguro para el token de cuenta.
2. Para el chat, crea una sesión con `POST /sesion`, conserva su token de chat separado del token de cuenta, envía texto o callback exacto con `POST /mensaje` y consulta eventos por `GET /mensajes?desde=N`. Renderiza los eventos y botones que entrega el bot; al tocar un botón envía su campo `id` como `tipo: boton`. Adjuntos usan el formato documentado en la API.
3. Al crear la sesión de chat con una cuenta ya autenticada, manda el token de cliente en `Authorization`; el servidor devolverá `cuenta_vinculada`. No fusiones sesiones por coincidencia de nombre o teléfono.
4. Cambia las búsquedas de restaurantes a los nombres de rutas, parámetros y campos reales en español documentados en `CIRCULA_API_V1.yaml`. Conserva la consulta de tiendas y fotos.
5. No agregues flujos paralelos para proveedor, restaurantes ni categorías: la API ejecuta los mismos manejadores y botones del bot. Los endpoints de catálogo general, VIP, pagos por enlace y bandeja móvil de broker no existen aún; muéstralos como pendientes, no simules operaciones reales.
6. El acceso de personal/broker debe seguir separado del cliente. No muestres bandeja de equipo hasta que el servidor tenga endpoints autenticados para ella; nunca aceptes un rol escogido por el dispositivo como permiso.

Al terminar, informa qué rutas se conectaron y cuáles requieren cambios de backend. No afirmes que la app está sincronizada hasta que use estos endpoints reales.
