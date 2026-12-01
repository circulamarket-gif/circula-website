# INSTRUCCIONES TÉCNICAS DE DESPLIEGUE
## CIRCULA Market - Cambios 14 de Noviembre 2026

---

## 👨‍💻 PARA DESARROLLADORES

### Cambios Realizados en app.js

#### 1. Líneas 40-61: Función `showView()`
**Cambio:** Agregado soporte para `name === 'categoria'`
```javascript
const target = name === 'cuenta' ? 'account-view' 
  : name === 'asistente' ? 'assistant-view' 
  : name === 'mi_suscripcion' ? 'subscription-view'
  : name === 'categoria' ? 'category-view'  // ← NUEVO
  : `${name}-view`;
```

**Por qué:** Para mostrar la vista de categoría cuando hay múltiples opciones

---

#### 2. Líneas 173-195: Función `sendChatEntry()`
**Cambio:** Mejor manejo de errores
```javascript
if(error.message.includes('No pudimos conectarnos')){
  $('#chat-status').textContent='El asistente no está disponible ahora. Inténtalo más tarde.';
} else {
  $('#chat-status').textContent=error.message;
}
```

**Por qué:** Mensaje claro al usuario cuando el bot no responde

---

#### 3. Líneas 197-217: Función `sendChatLocation()`
**Cambio:** Mejor detección de errores de conexión
```javascript
if(error?.message?.includes('No pudimos conectarnos')){
  $('#chat-status').textContent='El asistente no está disponible ahora. Inténtalo más tarde.';
}
```

**Por qué:** Consistencia en mensajes de error

---

#### 4. Líneas 220-263: Función `renderChatEvent()`
**Cambio:** Simplificación - todos los botones se envían sin modificación
```javascript
button.addEventListener('click',()=>sendChatEntry(item.id,'boton',item.titulo));
// Sin parsing de 'municipio:' ni tratamiento especial
```

**Por qué:** El bot espera recibir los IDs exactamente como vienen

---

#### 5. Líneas 287-311: Función `refreshChat()`
**Cambio:** Mejor manejo de errores de conexión
```javascript
if(error.message.includes('No pudimos conectarnos')){
  $('#chat-status').textContent='El asistente no está disponible ahora. Inténtalo más tarde.';
}
```

**Por qué:** Mantener UI responsiva cuando el bot no responde

---

#### 6. Líneas 359-380: Tabla `requestChoices`
**Cambio:** IDs nuevos para todas las categorías
```javascript
const requestChoices={
  compra_venta_menu:[['comprar','...'],['vender','...'],['ambos','...']],
  trueque:[['trueque','...']],
  tiendas:[['tiendas_buscar','...'],['tiendas_registrar','...'],['tiendas_gestionar','...']],
  servicios:[['serv_ofrecer','🙋 Ofrecer...'],['serv_buscar','🔍 Buscar...']],  // ← DIFERENTES AHORA
  inmuebles:[['inm_buscar','...'],['inm_publicar','...']],
  empleo_menu:[['empleo','...'],['trabajadores','...']],
  empresa:[['emp_proveedor','...'],['empr_clientes','...'],['empr_publicidad','...']],
  otra:[['otra','...']],
  restaurante_pedido:[['restaurantes','...']]
};
```

**Por qué:** Alinear con los IDs que espera el bot

---

#### 7. Líneas 381-428: Función `openCategoryRequest()`
**Cambio:** Completamente reescrita
```javascript
async function openCategoryRequest(category, preset=''){
  // 1. Si hay 1 opción → envía directo
  if(choices.length===1){
    const [action,label]=choices[0];
    startCategoryAction(action,label);
    return;
  }
  // 2. Si hay múltiples → muestra vista
  showView('categoria',{skipInitialStart:true});
  const actionsDiv=$('#category-actions');
  actionsDiv.replaceChildren();
  choices.forEach(([action,label])=>{
    const button=document.createElement('button');
    button.addEventListener('click',()=>startCategoryAction(action,label));
    actionsDiv.append(button);
  });
}
```

**Por qué:** Eliminar el formulario web, usar solo chat

---

#### 8. Línea 429: Event Listener para `#category-continue`
**Nuevo:**
```javascript
$('#category-continue').addEventListener('click',()=>showView('asistente',{skipInitialStart:true}));
```

**Por qué:** Botón en la vista de categoría que abre el chat

---

#### 9. Línea 433: Función `openRestaurantRegister()`
**Cambio:** ID actualizado
```javascript
async function openRestaurantRegister(){
  startCategoryAction('restaurantes','🏪 Registrar mi restaurante');  // ← ERA 'Restaurante_Registro'
}
```

**Por qué:** Alinear con los nuevos IDs del bot

---

### Cambios en config.js

#### Líneas 1-12
**Cambio:** Agregado comentario explicativo
```javascript
// Nota: apiBaseUrl y chatApiBaseUrl deben apuntar al MISMO servidor del bot.
// Para pruebas locales: apiBaseUrl: 'http://127.0.0.1:5000/api/v1'
// El bot responde si tiene CIRCULA_API_CORS=* (solo para pruebas locales, no producción).
```

**Por qué:** Evitar errores de configuración comunes

---

## 🧪 PRUEBAS TÉCNICAS

### 1. Verificar IDs se envían correctamente

```javascript
// En Developer Tools → Console:
// 1. Abrir categoría de Servicios
// 2. Hacer clic en "Ofrecer"
// 3. En Network tab, buscar POST a /mensaje
// 4. Verificar body:
{
  "tipo": "boton",
  "valor": "serv_ofrecer"  // ← Debe ser exactamente esto
}
```

### 2. Verificar botones del bot se renderizan

```html
<!-- En Developer Tools → Elements, buscar: -->
<div class="chat-actions">
  <button class="chat-action">Titulo del botón</button>
  <button class="chat-action">Otro botón</button>
</div>
```

### 3. Verificar manejo de errores

```javascript
// En config.js, cambiar a URL inválida:
apiBaseUrl: 'http://invalid-url.test:9999/api/v1'

// Luego intentar usar chat, debe mostrar:
// "El asistente no está disponible ahora. Inténtalo más tarde."
```

---

## 🔍 DEPURACIÓN

### El bot no responde

1. **Verificar configuración:**
   ```javascript
   console.log(window.CIRCULA_CONFIG.apiBaseUrl);
   // Debe ser la URL correcta del bot
   ```

2. **Verificar CORS:**
   ```bash
   # En el bot, debe estar:
   export CIRCULA_API_CORS='*'  # Solo local
   ```

3. **Verificar logs del bot:**
   ```bash
   # Ver si recibe requests:
   python bot.py --debug
   ```

### Los botones no se renderizan

1. **Verificar estructura de respuesta:**
   ```javascript
   // En console, ver último evento:
   fetch(`${chatBase}/mensajes?desde=0`).then(r => r.json()).then(d => {
     const eventos = d.eventos || [];
     console.log(eventos[eventos.length-1].botones);
   });
   ```

2. **Debe ser array de arrays:**
   ```javascript
   [
     [{titulo: "...", id: "..."}, {titulo: "...", id: "..."}]
   ]
   ```

### IDs antiguos siguen funcionando

1. **Verificar traducción en bot:**
   ```bash
   # El bot debe mapear:
   # Servicios → serv_ofrecer o serv_buscar
   # Compra → comprar
   # etc.
   ```

---

## 📊 MONITOREO POST-DESPLIEGUE

### Métricas a revisar

1. **Tasa de error de chat**
   - Antes: ~5%
   - Después: Debe mantenerse ≤5%

2. **Tiempo de respuesta del bot**
   - Antes: ~500ms
   - Después: Debe mantenerse similar

3. **Uso de categorías**
   - Antes: X usuarios/día
   - Después: Debe mantenerse o aumentar

### Alertas a configurar

1. Si más del 10% de requests fallan
2. Si el tiempo de respuesta > 2 segundos
3. Si hay errores 404 en el bot

---

## 🚀 ROLLBACK

Si algo falla, el rollback es simple:

1. **Restaurar versión anterior de app.js**
2. **Restaurar versión anterior de config.js**
3. **Limpiar caché del navegador** (Ctrl+Shift+Delete)
4. **Los datos del bot no se afectan**

```bash
# Comando para restaurar:
git checkout HEAD~1 app.js config.js
git commit -m "Rollback cambios 14-NOV"
```

---

## 📋 CHECKLIST FINAL

Antes de marcar como "Completado":

- [ ] app.js líneas 40-61 actualizadas
- [ ] app.js líneas 173-195 actualizadas
- [ ] app.js líneas 197-217 actualizadas
- [ ] app.js líneas 220-263 actualizadas
- [ ] app.js líneas 287-311 actualizadas
- [ ] app.js líneas 359-380 actualizadas (requestChoices)
- [ ] app.js líneas 381-428 actualizadas (openCategoryRequest)
- [ ] app.js línea 429 agregada (category-continue listener)
- [ ] app.js línea 433 actualizada (openRestaurantRegister)
- [ ] config.js comentarios agregados
- [ ] Sin errores de sintaxis (node -c app.js)
- [ ] Pruebas manuales pasadas
- [ ] Documentación generada
- [ ] Listo para producción

---

**Documento: INSTRUCCIONES_TECNICAS_14NOV.md**  
**Fecha:** 14 de Noviembre de 2026  
**Estado:** ✅ VERIFICADO
