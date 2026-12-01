# Guía de Prueba - Cambios 14-NOV

## Checklist de Funcionalidad

### 1. Configuración
- [ ] Verificar que `config.js` tiene los valores correctos
- [ ] `apiBaseUrl` y `chatApiBaseUrl` apuntan al MISMO servidor
- [ ] `demoMode: false`

### 2. IDs de Servicios
- [ ] El botón "Servicios" muestra dos opciones: "Ofrecer" y "Buscar"
- [ ] Ofrecer envía `serv_ofrecer`
- [ ] Buscar envía `serv_buscar`
- [ ] (Verificar con Developer Tools → Network)

### 3. Otros Botones Principales
Probar cada una de estas categorías y verificar que envían los IDs correctos:

**Compra y venta:**
- [ ] Comprar → `comprar`
- [ ] Vender → `vender`
- [ ] Ambos → `ambos`

**Tiendas:**
- [ ] Buscar tiendas → `tiendas_buscar`
- [ ] Registrar tienda → `tiendas_registrar`
- [ ] Gestionar tienda → `tiendas_gestionar`

**Inmuebles:**
- [ ] Buscar → `inm_buscar`
- [ ] Publicar → `inm_publicar`

**Empleo:**
- [ ] Buscar trabajo → `empleo`
- [ ] Buscar trabajadores → `trabajadores`

**Emprendedor/empresa:**
- [ ] Proveedor → `emp_proveedor`
- [ ] Clientes → `empr_clientes`
- [ ] Publicidad → `empr_publicidad`

**Otros:**
- [ ] Trueques → `trueque`
- [ ] Otra necesidad → `otra`

### 4. Flujo de Chat
- [ ] Al hacer clic en cualquier botón de categoría con múltiples opciones, se abre la vista de categoría
- [ ] Se pueden ver los botones de opciones disponibles
- [ ] Al hacer clic en una opción, abre el chat
- [ ] El chat envía el ID correcto al bot
- [ ] El bot responde correctamente

### 5. Botones del Bot
- [ ] Los botones que devuelve el bot se dibujan correctamente
- [ ] Al hacer clic en un botón, se envía su `id` sin modificación
- [ ] Botones especiales:
  - [ ] `entrega_compartir` → abre selector de ubicación
  - [ ] `municipio:*` → se envía como está
  - [ ] URLs → se abren en nueva pestaña

### 6. Manejo de Errores
- [ ] Si el bot no responde, se muestra: "El asistente no está disponible ahora"
- [ ] No se quedan pantallas en blanco esperando respuesta
- [ ] Se puede reintentar

### 7. Compatibilidad
- [ ] Los IDs antiguos del bot siguen siendo reconocidos (traducción interna)
- [ ] No hay ruptura en la funcionalidad existente

## Pruebas Técnicas (Developer Tools - F12)

### Verificar Solicitud POST
1. Abre la consola (F12 → Network)
2. Filtra por "mensaje"
3. Hace clic en un botón del chat
4. Verifica que el POST a `/mensaje` tiene:
   ```json
   {
     "tipo": "boton",
     "valor": "serv_ofrecer"  // o el ID correspondiente
   }
   ```

### Verificar Botones Renderizados
1. Abre el Inspector de Elementos (F12 → Elements)
2. En el chat, busca elementos con clase `chat-action`
3. Verifica que tienen event listeners correctos
4. Hace clic y verifica el request que se envía

### Error Handling
1. Cambia `apiBaseUrl` a una URL inválida en config.js
2. Intenta usar el chat
3. Verifica que aparece el mensaje de error correcto
4. No debe quedar congelada la UI

## Prueba Local (Sin Servidor en Internet)

### Configuración
```javascript
// En config.js:
window.CIRCULA_CONFIG = {
  apiBaseUrl: 'http://127.0.0.1:5000/api/v1',
  chatApiBaseUrl: 'http://127.0.0.1:5000/api/v1',
  demoMode: false
};
```

### Iniciar Bot
```bash
# Terminal 1: Bot
export CIRCULA_API_CORS='*'
python bot.py --port 5000

# Terminal 2: Servir web (si es necesario)
# Python 3.x
python -m http.server 8000

# Luego abrir en navegador:
# http://127.0.0.1:8000
# (Nota: Si abres como file:///, el bot requiere CIRCULA_API_CORS=*)
```

### Pruebas
1. [ ] Chat se conecta al bot
2. [ ] Primer `/start` se envía automáticamente
3. [ ] Bot responde
4. [ ] Botones del bot funcionan
5. [ ] Todos los IDs nuevos se envían correctamente

## Rollback (Si Algo Falla)
Los cambios están en `app.js` y `config.js`. Los cambios principales:
1. Tabla `requestChoices` con IDs nuevos
2. Función `openCategoryRequest()` simplificada
3. Función `renderChatEvent()` mejorada
4. Mejor manejo de errores

Para revertir, restaurar la versión anterior de estos archivos.

## Contacto
Si algo no funciona, verificar:
1. Que el bot está corriendo
2. Que `apiBaseUrl` es correcto
3. Que el bot devuelve la estructura esperada de botones
4. Los logs del navegador (F12 → Console)
5. Los logs del bot (servidor)
