# Integración actual de CIRCULA: web, app y bot

## API que ya existe

La API v1 está integrada en el servidor combinado del bot en `app/api_app.py`; `app/arranque.py` entrega allí las rutas `/api/v1`. Comparte los manejadores y flujos del bot, así que web y Flutter envían los mismos callback IDs y reciben eventos con los botones correspondientes. La ruta `run_api.py` se usa para el panel de revisión de cuentas; no es el servidor del chat.

La especificación de las rutas que la web utiliza está en [CIRCULA_API_V1.yaml](CIRCULA_API_V1.yaml). Rutas relevantes:

- `POST /sesion`, `POST /mensaje`, `GET /mensajes?desde=N`, `GET /archivo/{id}`, `GET /estado`.
- `GET /restaurantes/categorias`, `GET /restaurantes`, `GET /restaurantes/{id}/menu` y rutas de fotos públicas.
- `GET /tiendas` y `GET /tiendas/productos/{id}/foto`.
- Rutas de cuenta bajo `/app`.
- `GET /categorias` entrega las opciones del menú activo del bot para que la web y Flutter muestren los mismos nombres y subopciones.
- `GET /solicitudes` consulta el historial de la cuenta cuando la ruta está disponible; las tarjetas no crean solicitudes mediante `POST /solicitudes`.
- `GET /restaurantes` sirve el catálogo público por municipio y categoría. La app conserva su formulario de registro directo de restaurantes; la web inicia este trámite en el bot.

Las sesiones de chat tienen token propio. Si existe una sesión de cuenta, la web la envía al crear la sesión de chat para asociarla al código de cliente. Los documentos privados nunca se sirven desde el catálogo público.

## Conexión de la web

- `apiBaseUrl` y `chatApiBaseUrl` deben apuntar al host HTTPS de CIRCULA y terminar en `/api/v1`. En desarrollo se usa el servidor combinado local.
- La API valida `CIRCULA_API_CORS` con orígenes exactos; no habilitar `*` ni el origen `null`.
- Restaurante: usa las rutas en español (`/restaurantes`, parámetros `ciudad`, `busqueda`, `categoria`) y los campos `nombre`, `ciudad`, `categoria`, `categorias` y `productos` del servidor. Los soportes documentales son privados y no se exponen en el catálogo.
- Tiendas: consulta el catálogo público y abre la consulta comercial mediante el callback existente `tienda_consultar:{producto_id}`.
- Las tarjetas de categorías abren el chat con el ID del menú vigente del bot. Los botones de sus respuestas, como `serv_ofrecer`, `serv_buscar` y `municipio:*`, se envían sin cambiar sus IDs.

## Alcance pendiente

La matriz de solicitudes y restaurantes se comparte entre canales. El catálogo API todavía no expone publicaciones públicas unificadas de productos, inmuebles y servicios, ni metadatos de elegibilidad VIP, curación de portada o enlaces de pagos. El panel de curación queda oculto hasta que exista API autenticada para personal.

La cuenta de cliente (`/app/me`) no representa una sesión del equipo. Los roles de manager, administrador y broker continúan sujetos a las reglas del panel bot; no se deben conceder privilegios administrativos desde una pantalla web.

No leer, copiar ni publicar `.env`, tokens, contraseñas, documentos, datos privados o credenciales de Meta/pago. En archivos compartidos se usan únicamente nombres de variables.
