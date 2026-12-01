# Cambios Implementados - 14 de Noviembre 2026

## Resumen
Se implementaron los cambios especificados en `PROMPT_WEB_Y_APP_SERVICIOS_14NOV.md` para alinear la web con el nuevo flujo del bot de CIRCULA.

## Cambios Realizados

### 1. **config.js**
- ✅ Agregado comentario recordatorio de que `apiBaseUrl` y `chatApiBaseUrl` deben apuntar al **MISMO servidor**
- ✅ Para pruebas locales: usar `http://127.0.0.1:5000/api/v1`
- ✅ El bot requiere `CIRCULA_API_CORS=*` para responder a peticiones locales

### 2. **app.js - Actualización de IDs de Botones**
- ✅ Actualizada tabla `requestChoices` con los IDs correctos del bot:
  - `compra_venta_menu` → `comprar` / `vender` / `ambos`
  - `trueque` → `trueque`
  - `tiendas` → `tiendas_buscar` / `tiendas_registrar` / `tiendas_gestionar`
  - **`servicios` → `serv_ofrecer` / `serv_buscar`** (ahora son IDs diferentes, no iguales)
  - `inmuebles` → `inm_buscar` / `inm_publicar`
  - `empleo_menu` → `empleo` / `trabajadores`
  - `empresa` → `emp_proveedor` / `empr_clientes` / `empr_publicidad`
  - `otra` → `otra`
  - `restaurante_pedido` → `restaurantes`

### 3. **Reemplazo del Formulario de "Solicitud Directa"**
- ✅ El formulario `#category-request-form` se mantiene en el HTML pero siempre oculto (`hidden`)
- ✅ Los botones con `data-open-request` ahora:
  - Si hay una sola opción: envían directamente a `startCategoryAction()` → chat
  - Si hay múltiples opciones: muestran la vista `#category-view` con botones para elegir
- ✅ La nueva función `openCategoryRequest()` maneja ambos casos
- ✅ Agregado evento al botón `#category-continue` para pasar al chat

### 4. **Renderizado de Botones del Bot**
- ✅ La función `renderChatEvent()` ahora dibuja los botones exactamente como vienen del bot
- ✅ Los botones se envían con `{tipo:'boton', valor:item.id}` sin modificación
- ✅ Soporte especial para:
  - `item.id === 'entrega_compartir'` → llama `sendChatLocation()`
  - `item.id.startsWith('municipio:')` → se envía como-está (ej: `municipio:Bogotá`)
  - Otros botones → se envían como `{tipo:'boton', valor:item.id}`
  - URLs → se abren en nueva pestaña

### 5. **Manejo de Errores del Bot**
- ✅ Si el servidor del bot no responde, se muestra: **"El asistente no está disponible ahora. Inténtalo más tarde."**
- ✅ Aplicado en:
  - `sendChatEntry()` - cuando falla enviar mensaje
  - `refreshChat()` - cuando falla obtener mensajes
  - `sendChatLocation()` - cuando falla enviar ubicación
- ✅ El mensaje genérico reemplaza el error técnico para mejor UX

### 6. **Vista de Categoría**
- ✅ La vista `#category-view` ya existía y se actualiza dinámicamente con:
  - Título de la categoría
  - Descripción
  - Botones para cada opción disponible
- ✅ Cada botón en `#category-actions` llama a `startCategoryAction()`
- ✅ El botón `#category-continue` navega al chat

## Compatibilidad
- ✅ El bot traduce los IDs antiguos a los nuevos, así que no hay ruptura de funcionalidad
- ✅ La web ahora envía los IDs correctos del bot
- ✅ El flujo es idéntico en web, Telegram y WhatsApp

## Prueba Local
Para probar sin servidor en internet:
```bash
# 1. Iniciar el bot en local:
export CIRCULA_API_CORS='*'  # Solo para pruebas locales
python bot.py --port 5000

# 2. En config.js, cambiar:
apiBaseUrl: 'http://127.0.0.1:5000/api/v1'
chatApiBaseUrl: 'http://127.0.0.1:5000/api/v1'
demoMode: false

# 3. Abrir la página y probar el chat con los nuevos IDs
```

## Archivos Modificados
- `config.js` - Configuración del servidor
- `app.js` - Toda la lógica de categorías, chat y botones

## Archivos Sin Cambios
- `index.html` - Solo contiene el formulario oculto (no se elimina por compatibilidad)
- `homepage.js`, `styles.css`, `locations.js`, etc. - Sin cambios necesarios

## Notas
- Los IDs antiguos (`Servicios`, `Compra`, etc.) siguen funcionando en el bot (traducción interna)
- La web ahora usa los IDs modernos directamente
- El formulario de solicitud directa ya no se usa, todo fluye por el chat
- Cada tarjeta abre el chat con el contexto correcto automaticamente
