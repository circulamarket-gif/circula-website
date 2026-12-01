# CIRCULA — Carta ACTUALIZADA para las herramientas de WEB y APP (12-nov-2026)
Reemplaza y completa la carta del 10-nov (`CARTA_INSTRUCCIONES_WEB_Y_APP.md`). Del equipo del bot, para la herramienta de la **web** y la de la **app (Flutter)**.

## 0. Principio (no cambia)
Web y app son **pantallas de la MISMA conversación del bot** (`/api/v1/sesion`, `/mensaje`, `/mensajes`, `/archivo`). No reimplementan flujos. Los `id` de botón son opacos: se reenvían tal cual. Telegram, WhatsApp, app y web deben mostrar **los mismos botones, textos y pasos**.

## 1. Qué hay de nuevo en el bot (ya llega solo por la conversación)
1. **Menú de municipios en todos los campos de ciudad** (registro, restaurantes, tiendas, inmuebles, empleo, servicios, proveedor, tienda física): el usuario escribe el nombre y el bot responde con botones `municipio:<alcance>:<codigo>` (lista oficial DIVIPOLA). En servicios se pueden agregar varias ciudades (`municipio_mas` / `municipio_listo`). → Solo dibujar los botones; **no** poner campos de ciudad libres propios.
2. **Planes de Tiendas y Panaderías** con precio y productos: «$50.000 al mes · hasta 50 productos», «$100.000 al mes · hasta 299 productos», «$200.000 al mes · desde 300 productos en adelante». `GET /api/v1/tiendas/planes` ahora trae `descripcion` con ese texto: **mostrar `descripcion`, nunca solo «50»**.
3. **Horario y Abierto/Cerrado** (tiendas y restaurantes): el horario se pide en el registro; el dueño abre/cierra con un botón (🟢/🔴) para recibir pedidos; los negocios nuevos empiezan **cerrados**. Los JSON públicos (`/tiendas`, `/restaurantes`) incluyen `horario` y `abierto`. → Mostrar 🟢 Abierto / 🔴 Cerrado y el horario en cada tarjeta; si `abierto` es falso, deshabilitar «Pedir».
4. **Suscripciones (planes de usuario y tiendas), igual en los 3 canales:**
   - El usuario paga por QR y envía el comprobante (foto/PDF por la conversación). El **administrador confirma con un botón**; solo entonces se activa.
   - Al activarse llega **automáticamente** un mensaje de bienvenida con beneficios y **30 días** de duración.
   - Avisos automáticos **5 días y 1 día antes** de vencer, y otro al vencer (el plan vuelve a Gratis / la tienda se cierra). Traen botón «Renovar ahora».
   - Nuevo 10.º botón del menú principal **📅 Mi suscripción** (`mi_suscripcion`): muestra plan, días que quedan y vencimiento. → Mostrarlo en el menú y en el perfil; los avisos llegan por `/api/v1/mensajes` (y push en la app).

## 2. Qué debe hacer la WEB
- Quitar `demoMode` (dejar en `false`) y usar la URL `https://` real del servidor desde `config.js`.
- **Eliminar los formularios paralelos** que llaman a rutas que el bot NO tiene (`/solicitudes`, `POST /restaurantes`, `/categorias`, `GET /restaurantes/mios`): darían 404. Cada botón de la web («Quiero comprar», «Registrar restaurante», etc.) debe abrir el **chat** (la conversación) y enviar el atajo correspondiente, p. ej. `tipo:"boton", valor:"restaurantes"`.
- Datalist/selector de ciudades: en vistas de **lectura** (filtros) usar `GET /api/v1/ubicaciones/municipios?q=`; en cualquier registro, la ciudad la resuelve el chat.
- Catálogo de tiendas: botón «Pedir» usando la `accion_pedir` que trae cada producto; etiquetas de plan con `descripcion`; 🟢/🔴 y horario.
- Corregir ids erróneos: `Restaurante_Busqueda` y `Servicios` duplicado; revisar README/YAML (rutas y puertos).
- Agregar política de privacidad y opción «eliminar mi cuenta» (también la pedirán las tiendas de apps).
- Título de pestaña/sonido cuando `/mensajes` traiga algo nuevo (avisos de vencimiento, pedidos).

## 3. Qué debe hacer la APP
- Menú principal de **10 botones** (el nuevo es 📅 Mi suscripción); dibujar listas largas con scroll.
- Botones `municipio:*` como lista seleccionable; `municipio_mas`/`municipio_listo` como botones normales.
- Registrar `push_token` y mostrar como notificación todo lo que llegue por `/mensajes` (vencimientos, pedidos, comprobante aprobado).
- Fotos con pie de foto en `valor` (subida rápida de productos). Varias fotos seguidas.
- **No** implementar pago propio de suscripciones dentro de la app (políticas de Google Play / App Store): el pago es por QR dentro del chat; confirmar con las políticas vigentes antes de publicar.
- Tarjetas de tiendas/restaurantes: `abierto`, `horario`, calificación ⭐, `descripcion` del plan.

## 4. Prueba de aceptación (misma en web y app)
1. Registrarse; en «Ciudad» escribir «Cali» → aparecen botones de municipio → elegir.
2. Tiendas → planes: cada plan muestra su precio y «hasta N productos» (nunca solo el número).
3. Pagar plan → enviar comprobante → (el admin confirma) → llega bienvenida con beneficios y 30 días.
4. Tocar 📅 Mi suscripción → «Te quedan 30 días».
5. Registrar tienda con horario → aparece cerrada → el dueño toca 🟢 Abrir → ya se puede pedir.
Si algo difiere de Telegram/WhatsApp, es un error de la web/app.

---
# ADENDA 13-nov-2026 — ⚠️ «Reportar problema con mi pedido» (listo en el bot para web y app el mismo día)
Todo esto ya funciona por la misma conversación (`/api/v1/mensaje`, `/mensajes`), así que **web y app no programan lógica**: solo dibujan botones y adjuntan fotos.

**Dónde está el botón:** Tiendas y Panaderías → **⚠️ Reportar problema con mi pedido** (`trep_menu`). Para el dueño de tienda: **⚠️ Reportes de mis clientes** (`trep_t_lista`) y **💸 Mis multas** (`trep_t_multas`) dentro de «Gestionar mi tienda».

**Flujo (idéntico en Telegram, WhatsApp, app y web):**
1. Cliente: elige el pedido → elige el motivo (equivocado, faltante, dañado, error del despachador, me equivoqué, práctica deshonesta, otro) → escribe **observaciones** → adjunta **de 1 a 4 fotos** (`tipo:"foto"`, una por mensaje; máximo 4) → escribe `LISTO` → botón **Enviar reporte**.
2. La tienda recibe el reporte con las fotos y tiene **24 h** para: 🔄 aceptar el cambio, 💵 aceptar devolver el dinero, o ❌ rechazar **con sustento escrito**.
3. Si acepta, debe cumplir de inmediato (máx. 24 h) y toca «Ya cumplí»; entonces el cliente ve **«😊 Quedé satisfecho»** (cierra el caso al instante) o **«😕 No quedé satisfecho»** (lo eleva a CIRCULA).
4. Si la tienda rechaza, el cliente ve el sustento y elige **«Acepto la respuesta»** o **«⚖️ Elevar a CIRCULA (PQR)»** (escribe su sustento y puede añadir hasta 4 fotos más).
5. CIRCULA decide con **motivo obligatorio**; ambas partes lo reciben por chat/app/web. Plazo máximo de CIRCULA: 15 días hábiles (validar con abogado). Cada paso queda como constancia.
6. **Sanciones:** la tienda que no responde o no cumple a tiempo recibe **multa = 100 % del plan** (una por incumplimiento) y, si no responde, el caso pasa solo a CIRCULA. Multa sin pagar antes/durante la renovación → **tienda cerrada y 0 estrellas** (`/tiendas` devuelve `calificacion: 0`, `abierto: false`). Al pagarla se restablece.

**Qué debe cuidar la web/app:**
- Dibujar los botones tal cual llegan (ids opacos: `trep_*`).
- El selector de fotos del chat debe permitir **varias fotos seguidas** (hasta 4) y mostrar el aviso «Foto N de 4».
- 📋 *Mis reportes* siempre muestra el estado actual y los botones que correspondan; los avisos de la tienda/CIRCULA llegan por `/api/v1/mensajes` (y push en la app).
- Si `calificacion` es 0 o `abierto` es falso, mostrar la tienda cerrada y sin botón «Pedir».

---
# ADENDA 2 (14-nov-2026) — 🚩 «Reportar a un cliente» (igualdad de condiciones para la tienda)
También sale por la misma conversación: web y app solo dibujan botones y suben fotos.
- Botón del dueño en «Gestionar mi tienda»: **🚩 Reportar a un cliente** (`trep_t_cli_nuevo`). Pasos: elegir pedido (hasta 30 días) → motivo (pedido falso, no pagó, datos falsos, maltrato, intento de fraude o pago por fuera, reclamo fraudulento, otro) → observaciones → **1 a 4 fotos** → `LISTO` → enviar.
- El **cliente** recibe el aviso por chat/app/web con el botón **✍️ Dar mi versión** (`trep_cli_descargo:<id>`): tiene 24 h para escribir y adjuntar hasta 4 fotos. Si no responde, el caso pasa solo a CIRCULA.
- **CIRCULA decide con motivo obligatorio** y ambas partes lo reciben. Si da la razón a la tienda, el cliente recibe una **advertencia** (al llegar a 3, el admin recibe alerta para evaluar suspender; lo decide una persona). Queda constancia de todo.
- La web/app no deben mostrar datos de contacto de ninguna de las dos partes (el chat ya los oculta).
