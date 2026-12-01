# CIRCULA — Carta de instrucciones para las herramientas de WEB y APP
Fecha: 10-nov-2026 · De: el equipo del bot · Para: la herramienta de la **web** y la herramienta de la **app (Flutter)**

## 0. La idea en una frase
**La web y la app NO reimplementan los flujos del bot: son "pantallas" de la misma conversación.**
El bot ya expone un canal para ellas (`/api/v1/sesion`, `/api/v1/mensaje`, `/api/v1/mensajes`, `/api/v1/archivo/<id>`). Todo lo que el bot dice llega como "eventos" listos para dibujar, y todo lo que el usuario toca o escribe se manda de vuelta. Así, cada categoría nueva del bot (por ejemplo Tiendas y Panaderías) funciona en web y app **el mismo día**, sin programar nada extra. Lo único propio de web/app es dibujarlo bonito y ofrecer vistas de **lectura** (catálogos, listas).

**Reglas de oro**
1. Nunca copiar la lógica de los flujos (registro, planes, contratos, pedidos, calificaciones): la hace el bot.
2. Botones, textos y pasos deben ser **idénticos** a Telegram y WhatsApp. Si algo difiere, es un error de la web/app.
3. Nada de secretos en el código ni en el repositorio: ni `.env`, ni tokens, ni claves de Meta/Telegram. La URL del servidor va en un archivo de configuración.
4. Los pagos de planes (QR/comprobante) se hacen **dentro de la conversación** (el bot los guía). En la **app** de las tiendas (Google Play / App Store) no agregar un pago propio de suscripciones: puede ser rechazada. Confirmar con las políticas vigentes antes de publicar.

## 1. Contrato técnico (la API)
URL base: la del servidor (`https://api.circula.co`, en pruebas `http://127.0.0.1:5000`).

| Método y ruta | Para qué |
|---|---|
| `POST /api/v1/sesion` `{dispositivo?, push_token?}` + (opcional) `Authorization: Bearer <access_token de /api/v1/app/login>` | Abre la conversación. Devuelve `{token, chat_id, cuenta_vinculada}`. Guardar `token` de forma segura. Con el Bearer de la cuenta, la conversación queda ligada a esa cuenta; sin él es invitado (puede registrarse). |
| `POST /api/v1/mensaje` `{tipo, valor?, archivo?}` + `Authorization: Bearer <token de sesión>` | `tipo`: `texto` (lo escrito, p. ej. `/start`), `boton` (el `id` del botón tocado), `foto` / `documento` / `video` (`archivo={nombre,mime,b64}`; **`valor` = pie de foto**). Devuelve `{eventos:[…]}`. |
| `GET /api/v1/mensajes?desde=N` | Mensajes nuevos que llegan solos (asesor humano, avisos, pedidos). Consultar cada 3–5 s con la pantalla abierta (o con push). |
| `GET /api/v1/archivo/<id>` | Descarga lo que mandó el bot (contratos PDF, etc.). |
| `GET /api/v1/estado` | Salud. |
| `/api/v1/app/*` | Registro, login y recuperación de cuenta (ya implementados). |

**Evento** (lo que se dibuja): `{id, fecha, tipo:"texto|foto|documento", texto, botones:[[{id,titulo},…],…], archivo:{id,nombre,mime}|null}`.
- `botones` son **filas**; cada botón se dibuja con su `titulo` y, al tocarlo, se envía `{tipo:"boton", valor:<id>}`.
- Los `id` son opacos (ej. `tiendas_plan_hasta_50`, `tienda_pedir:12`, `tcal_e:7:5`): **no interpretarlos ni construirlos**, solo reenviarlos.
- El texto usa estilo tipo Telegram (`*negrita*`): mostrarlo con ese formato y emojis intactos.
- Después de un `foto`/`documento` con `archivo`, mostrar la respuesta del bot igual que cualquier evento.
- Un chat con scroll, burbujas (usuario/bot), botones bajo la última burbuja del bot y un campo de texto + clip para adjuntar. Es una pantalla, no un formulario por categoría.

## 2. Qué debe poder hacer la web y la app (todo vía conversación)
Menú principal, igual en todos los canales (10 opciones): **Compra y venta** (comprar / vender / ambos), **Trueques, Restaurantes, 🛍️ Tiendas y Panaderías, Servicios, Inmuebles, Empleo, Empresa, Otra necesidad**, más ayuda/asesor humano.
- Registro con cédula (OCR), contrato y firma (**FIRMO**), planes y pago por QR, calificaciones con estrellas, asesor humano (los mensajes llegan por `/api/v1/mensajes`), documentos PDF (descargar con `/api/v1/archivo`).
- **Subir fotos con pie de foto:** en Tiendas la subida rápida usa `tipo:"foto"` con `valor="Arroz Diana | 500 g | 3.200"`. Es obligatorio que web y app envíen el pie de foto en `valor`.
- **Adjuntar varias fotos seguidas** (catálogo de tienda, restaurante, inmueble) sin cerrar la conversación.
- Notificaciones: la app debe registrar el `push_token`; la web, avisar con título de pestaña/sonido cuando `/mensajes` traiga algo nuevo.

## 3. Vistas de lectura (JSON público, sin sesión) — aquí sí se programa en web/app
Para exploración rápida sin conversación (SEO en la web, listados en la app). Cada ficha termina en un botón "Pedir / Contactar" que **abre la conversación** con el id correspondiente.
- `GET /api/v1/ubicaciones/municipios?buscar=&limite=` — lista oficial de municipios (usar su código para ciudad).
- `GET /api/v1/restaurantes/categorias`, `GET /api/v1/restaurantes?ciudad=&categoria=&busqueda=`, `GET /api/v1/restaurantes/<id>/menu`, fotos: `/logo` y `/productos/<id>/foto`.
- **Tiendas y Panaderías**
  - `GET /api/v1/tiendas?ciudad=&tipo=&zona=` — productos aprobados de tiendas con suscripción vigente. Cada ítem trae: nombre, gramaje, precio, domicilio (gratis/costo), **pedido mínimo (`pedido_minimo_cop`)**, **calificación (`calificacion`, `num_calificaciones`)** y cobertura.
  - `GET /api/v1/tiendas/planes` — Esencial $50.000 (hasta 50 productos) · Plus $100.000 (hasta 299) · Total $200.000 (300+) · sin comisión por venta.
  - `GET /api/v1/tiendas/resenas?tienda_id=` — promedio y últimas reseñas.
  - `GET /api/v1/tiendas/productos/<id>/foto` — foto aprobada.
  - Mostrar siempre: "El pago se hace directamente a la tienda; CIRCULA no cobra comisión por la venta", el pedido mínimo y si el domicilio es gratis o tiene costo.

## 4. Lo que cambió en el bot y que web/app deben respetar (versión del 10-nov)
1. **Tiendas y Panaderías** (nuevo): registro (tipo, ciudad, barrio/conjunto de cobertura, quién hace el domicilio, domicilio gratis o con costo, **pedido mínimo**), contrato propio con firma, pago de la suscripción mensual, subida de productos (rápida o paso a paso), revisión automática y administrativa, pedido del cliente, aviso a la tienda, **calificación 1–5⭐ + lista de opciones + reseña**.
2. **Domicilio y pedido mínimo se fijan al registrarse** y solo cambian al **renovar** la suscripción, con aprobación del administrador. La web/app no debe ofrecer un formulario propio para eso: el bot ya muestra el botón "🔧 Domicilio y pedido mínimo".
3. **Menú principal unificado** (10 opciones, "Compra y venta" agrupa comprar/vender/ambos). No volver a mostrar las tres por separado.
4. **Calificación posterior al pedido** (`tcal_*`): llega como mensaje con botones; solo dibujarlo.
5. **Renovación**: botón "🔄 Renovar suscripción" aparece 5 días antes del vencimiento.
6. **Agente virtual y asesores humanos**: el bot da prioridad a un broker humano y, si no hay, entra el agente virtual. Los mensajes del asesor llegan por `/api/v1/mensajes`.

## 5. Qué debe revisar cada herramienta en SU proyecto (lista de faltantes)
Marcar ✅ / ❌ y completar lo que falte:
- [ ] ¿La pantalla principal es el chat del bot (`/api/v1/sesion` + `/mensaje`)? ¿Maneja `botones` en filas?
- [ ] ¿Envía `valor` como pie de foto al subir imágenes? (probar: `Arroz Diana | 500 g | 3.200`)
- [ ] ¿Permite adjuntar PDF/foto/video y descargar los archivos del bot?
- [ ] ¿Consulta `/api/v1/mensajes` mientras la pantalla está abierta (asesor humano, pedidos nuevos)?
- [ ] ¿Muestra las 10 opciones del menú y ninguna de más o de menos?
- [ ] ¿Existe la vista de Tiendas con filtros ciudad / tipo / zona, calificación, pedido mínimo y domicilio?
- [ ] ¿Existe Restaurantes con categorías, menú y fotos?
- [ ] ¿Login/registro de cuenta con `/api/v1/app/*` y vinculación de la sesión con el Bearer?
- [ ] ¿Política de privacidad, términos y botón "eliminar mi cuenta" desde la app/web?
- [ ] (App) ¿Sin pagos de suscripción dentro de la app? ¿push_token registrado?
- [ ] (Web) ¿CORS configurado con `CIRCULA_API_CORS=https://circula.co` y la URL de la API en un archivo de configuración?

## 6. Prueba de humo que debe pasar (manual o automática), en web y en app
1. Abrir sesión nueva → escribir `/start` → ver el menú de 10 opciones.
2. Tocar **Tiendas y Panaderías** → elegir ciudad y tipo → ver tiendas o el aviso de que aún no hay.
3. Como dueño: registrar una tienda (pasos con botones) → el administrador la aprueba → firmar contrato (`FIRMO`) → ver el PDF.
4. Subir una foto con pie de foto `Arroz Diana | 500 g | 3.200` → recibir "Recibimos…" y subir una de "Televisor LED | 1 unidad | 900.000" → recibir rechazo inmediato.
5. Como cliente: "🛒 Pedir" → cantidad menor al mínimo → aviso del mínimo → cantidad correcta → dirección fuera de cobertura → aviso → dirección válida → "Pedido enviado".
6. La tienda toca "🛵 Entregado" → el cliente recibe la invitación a calificar → estrellas → opciones → reseña.
7. Pedir "asesor" → el mensaje del humano debe aparecer sin recargar.
8. Repetir 2–6 en Telegram o WhatsApp y comparar: **mismos botones, mismos textos**.

## 7. Cómo entregar
- Un zip por proyecto con **solo archivos nuevos o modificados**, sin `.env`, sin bases de datos, sin claves, sin `node_modules`/`build`/`.dart_tool`.
- Indicar en una lista "archivo → carpeta".
- Informar con honestidad lo que se probó (simulación o dispositivo real) y lo que no.
- Si algo del bot parece faltar o fallar, **no lo arregles en web/app**: repórtalo con la secuencia exacta de pasos y la respuesta recibida.
