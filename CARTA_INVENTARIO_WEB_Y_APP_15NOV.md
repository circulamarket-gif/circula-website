# Inventario de Tiendas y Panaderías — qué debe hacer la web y la app (15-nov)

El bot ya lo tiene (Telegram y WhatsApp idénticos). La web y la app **no calculan nada**: siguen siendo clientes del mismo chat. Solo deben dibujar bien lo nuevo.

## 1. Catálogo `GET /api/v1/tiendas` — campos nuevos en cada item
| Campo | Qué significa | Qué dibujar |
|---|---|---|
| `stock` | Unidades disponibles. `null` = la tienda no controla inventario | Si es número, mostrarlo solo cuando `ultimas` sea `true` |
| `ultimas` | `true` cuando quedan 3 o menos | Etiqueta naranja: **"🟠 ¡Últimas unidades! Quedan N"** |

- Los productos **agotados ya no vienen** en el catálogo (se apagan solos). No hay que filtrar nada en la web/app.
- El botón "Pedir" sigue siendo `accion_pedir` (`tienda_pedir:<id>`). Si alguien lo toca justo cuando se agotó, el bot responde "se agotó"; solo se muestra el texto que llega.

## 2. Pedido (sin cambios de pantalla)
Flujo igual: `tienda_pedir:<id>` → cantidad (texto) → dirección (texto).
- Si piden más de lo que hay, el bot responde "Solo quedan N unidad(es)" y espera otra cantidad: la app solo muestra ese texto.
- Las unidades se descuentan solas al confirmar el pedido. Si la tienda toca **❌ No puedo**, se devuelven solas.

## 3. Dueño de tienda — botones nuevos (llegan como botones normales de `/mensaje`)
Nuevo botón en *Gestionar mi tienda*: **📦 Mi inventario** → `inv_menu`.

| Botón (`id`) | Qué hace |
|---|---|
| `inv_menu` / `inv_menu:<página>` | Lista de productos con unidades (8 por página, los más escasos primero) |
| `inv_prod:<id>` | Detalle del producto con sus 3 acciones |
| `inv_sumar:<id>` | Pide un número y **suma** unidades nuevas (texto) |
| `inv_fijar:<id>` | Pide un número y **corrige el total** (texto; 0 apaga el producto) |
| `inv_cero:<id>` | Marca agotado de una vez |
| `inv_masivo` | Pide un solo texto con una línea por producto: `12 = 30` (número de la lista = unidades) |

Todos los textos de respuesta vienen del bot; la web/app solo los muestra y reenvía lo que escriba la persona con `tipo: "texto"`. **No crear formularios paralelos de inventario.**

## 4. Alertas al dueño (llegan por todos sus canales)
- Quedan 3 o menos → "🟠 Quedan solo N…" con botón **➕ Sumar unidades** (`inv_sumar:<id>`). Se avisa **una sola vez** hasta que reponga.
- Se agota → "🔴 Se agotó…" con botón **➕ Subir unidades**.
En app/web deben aparecer como mensajes del chat (ya salen por `/mensajes?desde=N`) y, si hay notificaciones push, usar el mismo texto.

## 5. Subir producto (sin cambios de pantalla)
La "subida rápida" acepta ahora las unidades al final del pie de foto: `Arroz Diana | 500 g | 3.200 | 24 unidades`. Sin unidades, el producto queda **apagado** hasta que el dueño las registre (el bot lo recuerda con un botón).
Los productos que ya existían **no se tocan**: siguen disponibles "sin control de inventario" hasta que el dueño registre sus unidades.
