# Instrucción para la herramienta de la WEB y de la APP — Servicios y demás tarjetas (14-nov-2026)

## Qué estaba mal
La sección «Servicios» (y las otras tarjetas) de la web y de la app enviaban ids de botón de la versión 1 (`Servicios`, `Compra`, `Tiendas_Busqueda`, `Inmueble_Publicacion`, `Busqueda_Empleo`…). El bot ya no los reconocía y contestaba «Esa opción ya no está disponible». Además la web tenía un formulario propio («Solicitud directa» → `POST /solicitudes`) que el bot no tiene (404), y las dos opciones de Servicios («Ofrecer» y «Buscar») enviaban el MISMO id.

## Qué ya se corrigió en el bot
El bot ahora traduce los ids antiguos a los actuales, así que nada se rompe mientras actualizan las pantallas. Aun así, **usen los ids actuales**:

| Pantalla | Enviar `tipo:"boton"`, `valor:` |
|---|---|
| Compra y venta (menú) | `compra_venta_menu` → `comprar` / `vender` / `ambos` |
| Trueques | `trueque` |
| Restaurantes | `restaurantes` |
| Tiendas y Panaderías | `tiendas` → `tiendas_buscar` / `tiendas_registrar` / `tiendas_gestionar` |
| **Servicios** | `servicios` → **`serv_ofrecer`** (Ofrecer) / **`serv_buscar`** (Buscar) |
| Inmuebles | `inmuebles` → `inm_buscar` / `inm_publicar` |
| Empleo | `empleo_menu` → `empleo` / `trabajadores` |
| Emprendedor / empresa | `empresa` → `emp_proveedor` / `empr_clientes` / `empr_publicidad` |
| Otra necesidad | `otra` |
| Mi suscripción | `mi_suscripcion` |

## Qué cambiar
1. **Quitar el formulario «Solicitud directa»** (`category-request-form`, `openCategoryRequest`, `requestChoices`, `POST /solicitudes`). Cada tarjeta debe abrir el **chat** y enviar el id de la tabla (`startCategoryAction(id, etiqueta)`), exactamente como hace Telegram/WhatsApp. Así el flujo de Servicios (municipio, descripción, fotos, plan) es idéntico en los 3 canales.
2. Para Servicios, las dos opciones deben enviar `serv_ofrecer` y `serv_buscar` (no el mismo id).
3. Las respuestas del bot traen sus propios botones: dibujarlos tal cual (`botones` en cada evento) y reenviar su `id` sin modificarlo. El municipio sale como botones `municipio:*`.
4. Si el servidor no responde, mostrar un mensaje claro («El asistente no está disponible ahora») en lugar de quedarse en blanco.
5. `config.js`: `apiBaseUrl` y `chatBaseUrl` deben apuntar al mismo servidor del bot; `demoMode:false` cuando el bot esté encendido.

## Para probar en el computador (sin servidor en internet)
El asistente responde si el bot está corriendo en el mismo PC: `apiBaseUrl: 'http://127.0.0.1:5000/api/v1'` y el bot encendido. Como la página se abre como `file:///`, el navegador envía `Origin: null` y el bot solo contesta si tiene `CIRCULA_API_CORS=*` (solo para pruebas locales; en producción, el dominio real).
