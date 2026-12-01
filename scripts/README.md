# 🤖 Agente Automático de Mantenimiento - CIRCULA Web

> Atención: estos scripts y el workflow no están verificados ni activados. Las capacidades descritas a continuación no deben considerarse operativas; revisarlos y probarlos antes de usarlos.

## 📋 Descripción

El Agente Automático de Mantenimiento es un sistema de monitoreo y sincronización 24/7 que:

- ✅ Verifica la salud de APIs cada 6 horas
- 🧪 Ejecuta tests automáticos en endpoints críticos
- 🔄 Sincroniza configuración entre web y bot
- 📊 Genera reportes diarios automáticos
- 🔔 Envía alertas en caso de problemas
- 🚀 Despliega automáticamente cambios verificados
- 🛠️ Auto-corrige errores comunes

---

## 🚀 Cómo Usar

### Instalación

```bash
# Instalar dependencias
npm install

# Dar permisos de ejecución (en Linux/macOS)
chmod +x scripts/maintenance.js
chmod +x scripts/sync-manager.js
chmod +x scripts/validate-endpoints.js
```

### Ejecución Local

#### 1. **Verificación Inmediata** (Un solo chequeo)
```bash
node scripts/maintenance.js check
```

Resultado: Realiza un chequeo completo y muestra el reporte en consola.

#### 2. **Iniciar Scheduler** (Monitoreo continuo)
```bash
node scripts/maintenance.js run
```

Resultado: El agente se queda corriendo, ejecutando chequeos cada 6 horas.

Para ejecutar en background (recomendado para producción):
```bash
# Con pm2 (recomendado)
npm install -g pm2
pm2 start scripts/maintenance.js --name "circula-agent" -- run
pm2 logs circula-agent

# Con nohup (Linux/macOS)
nohup node scripts/maintenance.js run > maintenance.log 2>&1 &
```

### Herramientas Disponibles

#### **Sync Manager** - Sincroniza configuración
```bash
# Chequeo rápido de sincronización
node scripts/sync-manager.js check

# Detectar cambios en config
node scripts/sync-manager.js sync

# Verificar consistencia
node scripts/sync-manager.js verify

# Auto-corregir errores comunes
node scripts/sync-manager.js autofix
```

#### **Endpoint Validator** - Valida APIs
```bash
# Validar endpoints (JSON output)
node scripts/validate-endpoints.js https://api.circulamarket.com/api/v1 --json

# Validar endpoints (formato legible)
node scripts/validate-endpoints.js https://api.circulamarket.com/api/v1
```

---

## 📊 Flujo de Trabajo Automático

```
┌─────────────────────────────────────────────────────────┐
│     CADA 6 HORAS / PUSH A MAIN                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. 🔍 Health Checks                                  │
│     ├─ API base connectivity                          │
│     ├─ Chat API connectivity                          │
│     └─ Critical endpoints status                      │
│                                                       │
│  2. 📦 File Consistency                               │
│     ├─ Validar archivos críticos existen              │
│     ├─ Verificar contenido mínimo                     │
│     └─ Detectar cambios inesperados                   │
│                                                       │
│  3. 🧪 Automated Tests                                │
│     ├─ API connectivity tests                         │
│     ├─ Endpoint response validation                   │
│     ├─ HTML structure verification                    │
│     └─ Configuration consistency                      │
│                                                       │
│  4. 🔄 Sync Check                                     │
│     ├─ Comparar web vs bot config                     │
│     ├─ Verificar IDs alineados                        │
│     └─ Detectar desfases                              │
│                                                       │
│  5. 🛠️ Auto-Fix (si hay issues)                       │
│     ├─ Corregir URLs inválidas                        │
│     ├─ Reponer configuración base                     │
│     └─ Crear issue en GitHub si falla                 │
│                                                       │
│  6. 📊 Generar Reporte                                │
│     ├─ Guardar en logs/report-YYYY-MM-DD.json        │
│     ├─ Subir como artifact a GitHub                   │
│     └─ Notificar en Slack si hay errores              │
│                                                       │
│  7. 🚀 Deploy (si todo OK)                            │
│     ├─ Desplegar a Cloudflare Pages                   │
│     └─ Notificar éxito                                │
│                                                       │
└─────────────────────────────────────────────────────────┘
```

---

## 🔧 Configuración

### Variables de Entorno

```bash
# APIs
API_BASE=https://api.circulamarket.com/api/v1
CHAT_API_BASE=https://api.circulamarket.com/api/v1

# Cloudflare (para GitHub Actions)
CLOUDFLARE_API_TOKEN=xxxx
CLOUDFLARE_ACCOUNT_ID=xxxx
CLOUDFLARE_PROJECT_NAME=circula-web

# Bot API (para sincronización)
BOT_API_URL=<host-del-bot-por-confirmar>
BOT_API_KEY=xxxx

# Slack (para alertas)
SLACK_WEBHOOK=https://hooks.slack.com/services/...

# Logs
NODE_ENV=production
VERBOSE=true
CHECK_INTERVAL=360000  # ms (6 horas)
```

### Configurar en GitHub

Ir a **Settings > Secrets and variables > Actions** y agregar:

```
API_BASE
CHAT_API_BASE
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_PROJECT_NAME
BOT_API_URL
BOT_API_KEY
SLACK_WEBHOOK
```

---

## 📊 Interpretación de Reportes

### Ubicación de Reportes

- **Logs diarios**: `logs/agent-YYYY-MM-DD.log`
- **Reportes JSON**: `reports/report-YYYY-MM-DD.json`
- **GitHub Artifacts**: Actions → Run → Artifacts

### Estructura de Reporte

```json
{
  "date": "2024-11-15T10:30:00.000Z",
  "summary": {
    "api_health": true,
    "tests_passed": true,
    "synced_with_bot": true
  },
  "details": {
    "health_checks": {
      "api_base": true,
      "chat_api": true,
      "endpoints": {
        "https://api.circulamarket.com/api/v1/restaurantes": {
          "status": 200,
          "healthy": true
        }
      }
    },
    "automated_tests": {
      "total": 5,
      "passed": 5,
      "failed": 0,
      "tests": [...]
    },
    "sync_status": {
      "status": "synchronized",
      "web_state": {...},
      "bot_state": {...}
    }
  }
}
```

### Niveles de Alerta

| Nivel | Acción |
|-------|--------|
| **INFO** | Log normal, sin notificación |
| **ERROR** | Log + notificación en Slack |
| **CRITICAL** | Log + Slack + Create GitHub Issue |

---

## 🎯 Checklist de Setup (Paso a Paso)

- [ ] 1. Clonar repo y verificar estructura
- [ ] 2. Instalar dependencias: `npm install`
- [ ] 3. Crear carpetas de logs: `mkdir -p logs reports`
- [ ] 4. Probar localmente: `node scripts/maintenance.js check`
- [ ] 5. Configurar GitHub Secrets
- [ ] 6. Activar workflow: Push a main branch
- [ ] 7. Monitorear primera ejecución en Actions tab
- [ ] 8. Configurar notificaciones (Slack, email)
- [ ] 9. Documentar en equipo
- [ ] 10. Monitorear 24/7

---

## 🚨 Solución de Problemas

### ❌ El agente no se ejecuta

```bash
# Verificar Node.js
node --version  # Debe ser >= 14

# Verificar permisos
ls -la scripts/maintenance.js

# Ejecutar con verbose
VERBOSE=true node scripts/maintenance.js check
```

### ❌ No se conecta a las APIs

```bash
# Verificar conectividad
curl https://api.circulamarket.com/api/v1/health

# Verificar config
cat config.js | grep -i api

# Probar con endpoint validator
node scripts/validate-endpoints.js
```

### ❌ Tests fallan pero no sé por qué

```bash
# Ver detalles del error
VERBOSE=true node scripts/maintenance.js check 2>&1

# Ver último reporte
cat reports/report-$(date +%Y-%m-%d).json
```

### ❌ No envía alertas a Slack

```bash
# Verificar webhook está configurado
echo $SLACK_WEBHOOK

# Probar webhook manualmente
curl -X POST $SLACK_WEBHOOK \
  -H 'Content-type: application/json' \
  -d '{"text":"Test alert"}'
```

---

## 📈 Métricas y Monitoreo

El agente rastrea:

- ✅ Disponibilidad de APIs (uptime)
- ✅ Tiempo de respuesta (latency)
- ✅ Tasa de éxito de tests (reliability)
- ✅ Cambios en configuración (drift detection)
- ✅ Errores de sincronización (consistency)

Acceder a métricas en:
- GitHub Actions → Workflow runs
- Archivo de logs diario
- Reporte JSON diario
- Slack (si configurado)

---

## 🔐 Seguridad

- 🔒 Nunca commit secrets en git
- 🔒 Usar GitHub Secrets para todas las credenciales
- 🔒 Logs contienen datos sensibles → git ignore activado
- 🔒 Validar URLs antes de ejecutar requests
- 🔒 No guardar tokens en archivos de configuración

---

## 📝 Notas

- El agente es **no-destructivo**: no borra ni modifica archivos sin permiso
- Los cambios son **automáticos**: verifica primero, luego corrige
- El monitoreo es **continuo**: 24/7, cada 6 horas, o en cada push
- Los reportes son **persistentes**: se guardan por 30 días en GitHub

---

## 🤝 Soporte

Para reportar problemas:

1. Revisar logs: `logs/agent-YYYY-MM-DD.log`
2. Ejecutar manualmente: `node scripts/maintenance.js check`
3. Crear issue en GitHub con output del agente

---

**Última actualización**: 15 de Noviembre, 2024
**Versión**: 1.0.0
**Estado**: ✅ Activo
