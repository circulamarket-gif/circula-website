# Sitio web de CIRCULA Market

Este es un sitio web adaptable a computador y celular, basado en la identidad menta y las secciones de la app Flutter entregada: restaurantes, asistente y cuenta. La navegación conecta las categorías de Servicios y la página de Restaurantes con el bot.

## Dominio público

Los dominios del sitio son `https://circulamarket.com` y `https://www.circulamarket.com`. Ambos deben agregarse y verificarse como dominios personalizados del proyecto de Cloudflare Pages; la redirección entre ellos se configura en Cloudflare, no en estos archivos.

La dirección configurada para la API compartida es `https://api.circulamarket.com/api/v1`. Es un servicio separado de la web: su DNS, servidor y certificado deben estar configurados y verificados por separado. En el servidor del bot, autoriza en CORS los orígenes exactos `https://circulamarket.com` y `https://www.circulamarket.com` si ambos se utilizan; sigue el formato de configuración admitido por ese servidor y no uses `*`.

## Qué funciona en el sitio

- Navegación pública, inicio y categorías de CIRCULA.
- La página de restaurantes filtra por municipio, barrio y tipo de restaurante. El selector usa las mismas categorías activas que el bot; el catálogo muestra los restaurantes registrados que coinciden con los filtros.
- La página pública de Tiendas y Panaderías filtra productos aprobados por ciudad, tipo de negocio y zona; no publica teléfonos ni direcciones exactas.
- Chat web conectado al mismo motor y protocolo del bot que usa la app móvil; al abrir una conversación vacía, solicita al bot su flujo inicial `/start`.
- Inicio de sesión y solicitud de vinculación de cuenta conectados al contrato de la app.
- Diseño responsive y uso de la marca de CIRCULA.
- Las tarjetas de Servicios abren sus opciones en el asistente; Restaurantes también tiene su propia página con búsqueda, beneficios y vinculación.
- Regalado abre el menú compartido del bot para regalar, consultar regalos, revisar solicitudes y conocer las condiciones. Regalar está disponible desde el plan Gratis; recibir requiere un plan de pago activo y está sujeto a su cupo. Los regalos se revisan antes de publicarse.
- Sección visible de cuenta con inicio de sesión, registro nuevo y vínculo de una cuenta existente.

## Qué falta antes de publicar

El bot ya expone el canal compartido de chat bajo `/api/v1` mediante `app/api_app.py`. La web y Flutter deben apuntar a ese servicio para que mensajes, botones y respuestas de asesores pasen por los mismos flujos que Telegram y WhatsApp. Las conversaciones libres se derivan primero al personal conectado; si no hay agentes o no se logra entregar el aviso, responde la IA sin afirmar que el traslado fue exitoso. Los formularios guiados de compra, venta, inmuebles, servicios y empleo conservan sus pasos y se atienden desde el motor compartido; esta conexión no los reemplaza por formularios web paralelos.

Telegram, la web y Flutter mantienen **Comprar un producto**, **Vender un producto** y **Comprar y vender** como opciones separadas; solo WhatsApp las agrupa bajo **Compra y venta**. Restaurantes y Tiendas y Panaderías tienen páginas públicas propias. Desde un producto, el cliente inicia una consulta mediada por el chat de CIRCULA; la tienda no muestra sus datos de contacto.

La solicitud de una tienda sigue pendiente de aprobación administrativa. Los productos solo se publican tras aprobación automática de casos claros o revisión administrativa cuando hay incertidumbre. La suscripción se activa después de la verificación manual del comprobante. Los pedidos y pagos de productos dentro de CIRCULA no están habilitados; el sitio informa que el pago se realiza directamente a la tienda.

## Configuración local

1. Publica estos archivos estáticos en un servidor web o sírvelos desde el equipo para revisar el diseño.
2. Inicia el servidor combinado del bot, que ofrece chat, catálogo y rutas de cuenta en el mismo puerto (`5000` local por defecto). La API de cuentas requiere `CIRCULA_APP_ADMIN_SESSION_SECRET`; el panel administrativo independiente puede seguir usando `run_api.py` en el puerto `8000`.
3. En `config.js`, configura `apiBaseUrl` y `chatApiBaseUrl` con la URL del mismo servidor; en desarrollo local ambas usan `http://127.0.0.1:5000/api/v1`. En producción usa la URL HTTPS pública correspondiente.
4. En Flutter, usa la URL pública verificada del mismo servidor; la web actualmente tiene configurada `https://api.circulamarket.com/api/v1` para ambas API.
5. Configura `CIRCULA_API_CORS` con el dominio exacto de este sitio y los orígenes locales utilizados para desarrollo. No uses `*`.
6. No agregues tokens, contraseñas, secretos de Meta ni el contenido de `.env` a estos archivos.

La web y Flutter no se conectan directamente entre sí. Ambos usan los servicios compartidos del servidor; Telegram y WhatsApp conservan sus adaptadores y se conectan a esos mismos flujos. Al abrir una conversación vacía, web y Flutter envían `/start` al motor para recibir el mensaje, registro o menú que corresponda a esa cuenta; las opciones de categoría envían los callback IDs reales del bot. El chat crea una sesión con `POST /api/v1/sesion`, envía texto, botones o adjuntos a `POST /api/v1/mensaje` y recoge mensajes y respuestas del personal con `GET /api/v1/mensajes?desde=N`.

El archivo `config.js` solo lleva una URL pública. La autenticación se conserva en `sessionStorage` del navegador y no se escribe en el proyecto.

## Registro y cuenta compartida

La pantalla ofrece tres opciones distintas:

- **Iniciar sesión:** código CIRCULA y contraseña.
- **Crear cuenta:** nombre, correo, celular/WhatsApp, fecha de nacimiento, contraseña de mínimo 12 caracteres, confirmación de mayoría de edad, aceptación de términos, autorización de datos y ambas caras del documento. El estado esperado es `Pendiente_KYC` hasta la revisión del equipo, como en Telegram.
- **Ya tengo código:** vinculación de una cuenta existente del bot, sin crear un perfil duplicado ni cambiar su plan.

El bot actual no pide contraseña cuando alguien inicia su primer registro. La web la pide para habilitar el acceso a web y app; el servidor debe guardar solo un hash de contraseña. El bot, la web y Flutter deben consultar el mismo perfil de CIRCULA. Unir canales requiere verificar que la persona controla la cuenta; no se deben juntar perfiles solo porque coincidan el nombre o el teléfono.

La cuenta nueva usa `POST /app/signup` (multipart), igual que la app móvil; el vínculo existente usa `POST /app/register`, y el inicio de sesión usa `POST /app/login`. Estas rutas se sirven bajo `/api/v1`, por lo que `apiBaseUrl` debe terminar en `/api/v1`. Antes de permitir enviar el registro, la web consulta `GET /app/terms` y presenta los términos y su versión desde el mismo servidor que usa la app. El registro nuevo envía `nombre`, `correo`, `telefono`, `fecha_nacimiento`, `contrasena`, `confirmacion`, `confirma_mayoria_edad`, `acepta_terminos`, `autoriza_datos`, `documento_frontal` y `documento_posterior`. La API asigna el código, valida mayoría de edad y consentimientos, registra la solicitud pendiente y guarda los documentos en el almacenamiento privado configurado en el servidor. La página no escribe documentos a una carpeta local ni determina la ruta física de `AppData`.

La API actual reutiliza la base y los servicios del bot para el chat, tiendas y restaurantes. La estructura general de `AppData` todavía no está definida ni conectada; `storageMode` en `config.js` es solo una marca descriptiva y no guarda datos.

## API compartida que usa la web

La API implementada en el bot sirve el chat web/app con los mismos manejadores, flujos y base de datos del bot. El servidor combinado se inicia desde el proyecto del bot; la dirección pública se configura en `config.js` y termina en `/api/v1`. No uses `run_api.py` como dirección del chat: ese proceso es el panel independiente de revisión administrativa.

- `GET /restaurantes/categorias` y `GET /restaurantes?ciudad=&codigo_municipio=&zona=&categoria=&busqueda=&limite=` → categorías y restaurantes publicados, filtrados por municipio y barrio/sector.
- `GET /restaurantes/{id}/menu` → restaurante, categorías y productos de menú; los logos y fotos publicados usan sus rutas `/restaurantes/.../foto`.
- `GET /tiendas?ciudad=&tipo=&zona=` → productos aprobados de tiendas aprobadas con suscripción activa; no entrega contactos privados.
- `GET /tiendas/productos/{id}/foto` → foto de un producto que sigue publicado.
- `POST /sesion` → crea sesión. Puede recibir `Authorization: Bearer <token de cuenta>` para asociarla a ese código de CIRCULA.
- `POST /mensaje` y `GET /mensajes?desde=N` → envían texto o la acción exacta de un botón, y reciben los mismos mensajes y botones que produce el bot.
- `POST /app/login`, `POST /app/signup`, `POST /app/register`, `GET /app/me`, `POST /app/logout` y `GET /app/terms` → rutas de cuenta compartidas con Flutter.

Las tarjetas de servicios, inmuebles, empleo y emprendimiento abren el chat y mandan los identificadores reales del menú del bot. Por ejemplo, Emprendedor / empresa muestra las opciones reales del bot, incluida **Soy proveedor**; la página no duplica las preguntas de ese flujo. El dueño de una tienda o restaurante también entra por los botones del bot.

## Lo que la API aún no entrega a la portada

La portada actual carga restaurantes y productos de tiendas aprobados. El servidor todavía no ofrece catálogo público unificado de anuncios generales de productos, inmuebles y servicios, ni devuelve las marcas de prioridad VIP necesarias para ordenar anuncios por plan. Por eso no inventamos prioridad VIP ni mostramos como reales los ejemplos de demostración. Tampoco existen todavía rutas de curación de portada ni `plans/payment-options`; el pago continúa por el flujo del bot oficial.

El control de curación administrativa permanece oculto hasta que exista una API de personal con autorización del lado servidor. `/app/me` es solo el perfil del cliente y no concede permisos administrativos. Ocultar controles en el navegador no sustituye la autorización en el servidor.

Al revisar el sitio desde el archivo local, el navegador puede bloquear las llamadas por CORS. Para conectar la API, sirve la web desde un origen local HTTP y agrega ese origen exacto a `CIRCULA_API_CORS` en el servidor. No se debe permitir el origen `null` ni usar `*`.

Para el contrato de rutas actualmente usadas, consulta [CIRCULA_API_V1.yaml](CIRCULA_API_V1.yaml). El contrato describe endpoints del servidor; no contiene credenciales y no sustituye la configuración privada del bot.
## Páginas públicas y restaurantes

La navegación separa Inicio, Nosotros, Servicios y Restaurantes. Al elegir una opción, el menú móvil se cierra. Inicio mantiene el carrusel general, la vitrina VIP y los planes; Nosotros presenta CIRCULA y el acceso al asistente; Servicios presenta las categorías, incluida Regalado; Restaurantes también ocupa una página propia. La sección Restaurantes presenta el acceso para vincular un negocio, un resumen de beneficios de planes y la búsqueda del cliente por ciudad y tipo de comida.

El registro, la búsqueda de restaurantes y el catálogo de tiendas consultan el catálogo DIVIPOLA compartido por la API del bot. Los selectores distinguen municipios homónimos mediante el departamento y envían el código DIVIPOLA de cinco dígitos. El snapshot incluye 1.122 municipios con corte al 30 de diciembre de 2024; no contiene centros poblados. Fuente: DANE, DIVIPOLA - Códigos municipios (https://www.datos.gov.co/resource/gdxc-w37w.json), licencia CC BY-SA 4.0. Para la respuesta y metadatos del endpoint, consulta [CIRCULA_API_V1.yaml](CIRCULA_API_V1.yaml).

La web carga primero el snapshot local de `municipalities.js` y lo actualiza con la respuesta de la API cuando está disponible. Si la consulta falla, conserva el listado local e indica su origen en pantalla.

La web consulta restaurantes, categorías, logos y menús mediante los endpoints existentes. El enlace “Vincular mi restaurante” abre el flujo del bot, que conserva el registro y la gestión del menú; la web no duplica ese formulario ni guarda fotos privadas.


## Sección Descargas

La pestaña Descargas enlaza el APK beta `CirculaM.apk` alojado en Google Drive. El enlace público permite ver el archivo sin iniciar sesión y desde Drive se pulsa Descargar. La beta Android `0.1.2` es para pruebas y no es la versión de Google Play. iOS requiere una compilación y firma separadas en macOS con Xcode; no se genera un APK para iPhone.


## Roles del equipo e intermediación

- Consulta `PRONTUARIO_ROLES_Y_INTERMEDIACION.md` para la matriz de permisos, límites por rol, correspondencia con los nombres ya usados por el bot, flujo entre web/app/canales y contrato actual de la API y las rutas que siguen pendientes.
- Abre `equipo_intermediacion.html` para ver la propuesta visual de la bandeja del broker. Es una maqueta con ejemplos identificados y controles deshabilitados; no inicia sesión ni muestra conversaciones reales.
- La app móvil y la web del cliente todavía no tienen autenticación interna ni bandeja de broker. Activar la intermediación requiere implementar las rutas `/staff/...` de ese documento en el backend común y añadir la entrada de equipo en Flutter.

## Paquete para integración con la app y el bot

La web, Flutter y los adaptadores de Telegram/WhatsApp deben usar el mismo backend `/api/v1` y una conversación canónica. El contrato, el prontuario actualizado y las instrucciones para cada herramienta están aquí:

- `CIRCULA_API_V1.yaml`: contrato de rutas y autenticación.
- `GUIA_INTEGRACION_WEB_APP_BOT.md`: fuente de verdad de integración, roles y pendientes.
- `PROMPT_PARA_HERRAMIENTA_APP.md`: instrucciones para el desarrollador de Flutter.
- `PROMPT_PARA_HERRAMIENTA_BOT.md`: instrucciones para el desarrollador del bot.
- `PRONTUARIO_ROLES_Y_INTERMEDIACION.md`: permisos y operación de intermediación.

El contrato enumera las rutas existentes que consume la web; las funciones de portada VIP, curación y pago directo siguen pendientes de endpoints propios. No pongas credenciales, tokens ni valores de `.env` en la configuración del sitio o la app.


## Compartir tiendas y restaurantes

Las fichas de restaurantes y las tarjetas de productos de tiendas permiten copiar o compartir una invitación. El enlace web conserva el identificador del restaurante o de la tienda/producto y los filtros de ubicación para volver a mostrar esa ficha. La invitación también ofrece abrir la categoría correspondiente en Telegram y, si está configurada, descargar la app. `telegramBotUrl` es una dirección pública del bot, no un secreto.

El catálogo de tiendas devuelve productos aprobados, no una ficha independiente de tienda; por eso la invitación de tienda abre los productos visibles de esa tienda que coincidan con la búsqueda. Los pedidos/pagos de restaurantes siguen pendientes; los pedidos de tiendas continúan usando el flujo existente.


## Beta Android alojada en Drive

El APK release firmado se conserva en `mobile/circula_app_platforms/build/app/outputs/flutter-apk/CirculaM.apk`. La web abre el enlace público de Google Drive configurado en `config.js`; el usuario pulsa Descargar en Drive. Drive puede aplicar límites temporales si recibe muchas descargas en poco tiempo. La beta `0.1.2` es solo para pruebas y no debe presentarse como publicación de Google Play.
