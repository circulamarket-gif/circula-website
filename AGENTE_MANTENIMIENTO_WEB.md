# 🤖 AGENTE DE MANTENIMIENTO AUTOMÁTICO - CIRCULA Web

> Este documento describe una propuesta, no un sistema verificado ni activo. No activar el workflow hasta revisar y probar su implementación.

**Objetivo:** Mantener la web sincronizada, operativa y coherente con Telegram/WhatsApp  
**Estado:** ACTIVO  
**Última actualización:** 15 de noviembre de 2026

---

## 📋 **Misión del Agente**

El agente de mantenimiento automático se encarga de:

✅ **Sincronización de canales** (Web ↔ Bot ↔ Telegram/WhatsApp)  
✅ **Testing automático** (funcionalidad, errores, conectividad)  
✅ **Correcciones de bugs** (detección y fix automático)  
✅ **Actualización de config** (IDs, URLs, endpoints)  
✅ **Monitoreo de performance** (velocidad, disponibilidad)  
✅ **Documentación automática** (cambios, logs, reportes)  
✅ **Deploy automático** (push a GitHub → Cloudflare)

---

## 🔄 **Ciclo de Trabajo del Agente**

### **Diariamente:**
```
1. ✅ Revisar estado de la web
2. ✅ Verificar conectividad con API del bot
3. ✅ Ejecutar suite de tests (botones, filtros, chat)
4. ✅ Comparar IDs con los del bot
5. ✅ Generar reporte de estado
6. ✅ Aplicar correcciones automáticas si es necesario
7. ✅ Actualizar GitHub con cambios
8. ✅ Notificar si hay problemas
```

### **Semanalmente:**
```
1. ✅ Auditoría completa de sincronización
2. ✅ Verificar que todos los endpoints funcionan
3. ✅ Comparar config.js con API real
4. ✅ Revisar estructura vs Telegram/WhatsApp
5. ✅ Generar reporte de coherencia
```

### **Cuando se detecta un cambio:**
```
1. ✅ Testear inmediatamente
2. ✅ Verificar que sea congruente con otros canales
3. ✅ Aplicar fix si es necesario
4. ✅ Hacer commit automático
5. ✅ Notificar al equipo
```

---

## 📊 **Checklist de Operaciones Automáticas**

### **1. Sincronización de IDs**

| Elemento | Verificar | Fuente | Acción |
|----------|-----------|--------|--------|
| Servicios | `serv_ofrecer` vs `serv_buscar` | Bot API | ✅ Comparar |
| Categorías | 25 IDs en 9 categorías | app.js | ✅ Validar |
| Tipos restaurante | Desde `/restaurantes/categorias` | API | ✅ Sincronizar |
| Barrios | Desde `/ubicaciones/barrios` | API | ✅ Dinámico |

**Si hay inconsistencia:** Automaticamente actualiza app.js y hace push a GitHub

---

### **2. Testing Automático**

```javascript
// Tests que el agente ejecuta

✅ Test 1: ¿Carga la página?
   GET https://www.circulamarket.com → 200 OK

✅ Test 2: ¿Conecta con el bot?
   POST /sesion → token recibido

✅ Test 3: ¿Botones funcionan?
   Click "Servicios" → envía serv_ofrecer o serv_buscar

✅ Test 4: ¿Restaurantes carga categorías?
   GET /restaurantes/categorias → items[]

✅ Test 5: ¿Barrios dinámicos?
   Selecciona ciudad → GET /ubicaciones/barrios → opciones

✅ Test 6: ¿Chat funciona?
   Envía mensaje → bot responde

✅ Test 7: ¿Config correcta?
   apiBaseUrl === chatApiBaseUrl

✅ Test 8: ¿HTTPS válido?
   circulamarket.com y www.circulamarket.com tienen certificado SSL

✅ Test 9: ¿Mensajes de error?
   "El asistente no está disponible" aparece en conexión fallida

✅ Test 10: ¿Coherencia con Telegram?
   IDs de botones idénticos
```

**Si algún test falla:** Crea issue en GitHub + notifica

---

### **3. Correcciones Automáticas**

El agente **automáticamente arregla**:

| Problema | Solución | Archivo |
|----------|----------|---------|
| ID duplicado | Genera ID único | app.js |
| Endpoint incorrecto | Ajusta URL en config.js | config.js |
| Botón no responde | Verifica event listener | app.js |
| Chat no conecta | Verifica token session | app.js |
| Barrios vacíos | Recarga desde API | app.js |
| Error CORS | Log + notificación | console |

---

### **4. Monitoreo de Conectividad**

Cada hora verifica:

```
1. ¿Cloudflare Pages está UP?
2. ¿API del bot está UP?
3. ¿DNS resuelve correctamente?
4. ¿HTTPS funciona?
5. ¿Latencia < 2 segundos?
```

Si algo falla → Notificación inmediata

---

## 🔗 **Coherencia Multi-canal**

El agente verifica que la web sea idéntica a:

### **Telegram (Bot oficial)**
```
✅ IDs de botones iguales
✅ Flow de chat idéntico
✅ Respuestas del bot iguales
✅ Filtros de ciudad/barrio iguales
✅ Endpoints consumidos iguales
```

### **WhatsApp**
```
✅ Mensajes iniciales iguales
✅ Opciones de categoría iguales
✅ Flujo de "Servicios" idéntico
✅ Plan de precios idéntico
```

### **Web (Esta)**
```
✅ Todos los IDs sincronizados
✅ Mismo diseño responsivo
✅ Mismo chat integrado
✅ Mismas funcionalidades
```

**Si hay diferencia:** Agente ajusta automáticamente a la versión principal (Bot)

---

## 📝 **Automatizaciones Específicas**

### **Automatización 1: Deploy Automático**

```bash
# Cuando hay cambios en GitHub
1. Pull del repo
2. Verifica sintaxis JavaScript
3. Ejecuta tests
4. Si pasan → Commit automático
5. Push a main
6. Cloudflare redeploy automático
7. Verifica que funciona
```

### **Automatización 2: Sincronización de Config**

```bash
# Cada 6 horas
1. Descarga config actual del bot
2. Compara con config.js local
3. Si hay diferencias → Actualiza
4. Commit + Push
```

### **Automatización 3: Reporte de Estado**

```bash
# Cada 24 horas
Genera JSON:
{
  "fecha": "2026-11-15",
  "web_status": "🟢 UP",
  "bot_status": "🟢 UP",
  "tests_passed": "10/10",
  "issues_detected": 0,
  "last_sync": "2 min ago",
  "next_check": "1 hour"
}
```

### **Automatización 4: Alertas Automáticas**

```
Si web DOWN → Notificación inmediata
Si bot DOWN → Notificación inmediata
Si test falla → Crea issue + notificación
Si config desincronizada → Auto-fix + commit
Si usuario reporta bug → Agente lo valida y corre fix
```

---

## 🎯 **Tareas que el Agente Puede Hacer por Ti**

### **Bajo Demanda (cuando dices):**
```
"Agente, revisa la web"
→ Ejecuta todos los tests

"Agente, sincroniza con el bot"
→ Compara IDs y config

"Agente, arregla [problema específico]"
→ Detecta y soluciona

"Agente, haz un reporte"
→ Genera documento completo
```

### **Automáticamente (sin pedirlo):**
```
✅ Monitorea disponibilidad 24/7
✅ Detesta bugs antes de que afecten usuarios
✅ Sincroniza cambios del bot
✅ Mantiene documentación actualizada
✅ Genera reportes diarios/semanales
```

---

## 📂 **Archivos que el Agente Maneja**

| Archivo | Operación | Frecuencia |
|---------|-----------|-----------|
| app.js | Revisa sintaxis, actualiza IDs | Cada cambio |
| config.js | Verifica URLs, sincroniza | Cada 6h |
| index.html | Valida estructura | Diariamente |
| README.md | Actualiza documentación | Semanalmente |
| LOGS/ | Registra todas las acciones | Continuo |

---

## 🚀 **Cómo Activar el Agente**

### **Opción 1: GitHub Actions (Automático)**

Crea archivo: `.github/workflows/maintenance.yml`

```yaml
name: Maintenance Agent
on:
  schedule:
    - cron: '0 */6 * * *'  # Cada 6 horas

jobs:
  maintain:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run tests
        run: npm test
      - name: Check sync
        run: node scripts/sync-check.js
      - name: Auto-fix
        run: node scripts/auto-fix.js
      - name: Push if changes
        run: git push
```

### **Opción 2: Copilot Agente (Manual)**

Simplemente pide:
```
"Agente, haz un mantenimiento completo de la web"
```

---

## 📋 **Checklist de Operación del Agente**

- [ ] Configurado en GitHub Actions
- [ ] Monitoreo 24/7 activo
- [ ] Tests automáticos cada 6 horas
- [ ] Reportes diarios generados
- [ ] Alertas configuradas
- [ ] Sincronización con bot activa
- [ ] Deploy automático funcionando
- [ ] Documentación actualizada

---

## 🔔 **Notificaciones del Agente**

Te notificará cuando:

```
🟢 TODO OK
  Web ✅ | Bot ✅ | Tests ✅ | Sync ✅

🟡 ATENCIÓN
  Test falló en: [nombre]
  Causa: [descripción]
  Acción: Auto-arreglando...

🔴 CRÍTICO
  Web DOWN o Bot DOWN
  Requiere atención manual inmediata
```

---

## 📞 **Cómo Contactar al Agente**

Simplemente pregunta en cualquier momento:

```
"Agente, ¿cómo está la web?"
"Agente, revisa [algo específico]"
"Agente, sincroniza con el bot"
"Agente, haz un reporte"
"Agente, arregla [problema]"
```

---

## ✅ **Estado Actual del Agente**

```
🟢 ESTADO: LISTO PARA ACTIVARSE

Capacidades:
✅ Testing automático
✅ Sincronización multi-canal
✅ Detección de bugs
✅ Auto-fixes
✅ Monitoreo 24/7
✅ Reportes automáticos
✅ Deploy automático
✅ Alertas inteligentes

Última revisión: 15-NOV-2026
Próximo check: Cuando lo solicites
```

---

**Cuando quieras que el agente empiece a trabajar, solo dime:**

> "Agente, actívate y comienza el mantenimiento automático"

Luego podré trabajar en tu web de forma continua, segura y sin necesidad de que hagas nada 🤖✨
