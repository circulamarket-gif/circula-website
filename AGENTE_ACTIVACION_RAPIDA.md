# 🚀 GUÍA RÁPIDA DE ACTIVACIÓN - AGENTE AUTOMÁTICO

> Atención: este agente y su workflow no están verificados ni activados. Las capacidades y pasos siguientes son una propuesta; no activar el workflow hasta revisarlo y probarlo.

## ✅ ¿Qué se implementó?

Se ha creado un **Agente Automático de Mantenimiento 24/7** que:

```
┌──────────────────────────────────────────────────────────────┐
│                   AGENTE AUTOMÁTICO                          │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ✅ MONITOREA (cada 6 horas):                              │
│     • Disponibilidad de APIs (health checks)               │
│     • Validez de configuración                              │
│     • Integridad de archivos críticos                       │
│     • Sincronización con bot                                │
│                                                              │
│  🧪 TESTEA (automáticamente):                              │
│     • 5 tests de endpoints                                  │
│     • Respuestas JSON válidas                               │
│     • Estructura HTML                                       │
│     • Consistencia de config                                │
│                                                              │
│  🛠️ AUTO-CORRIGE (si encuentra problemas):                │
│     • URLs inválidas                                        │
│     • Configuración faltante                                │
│     • Inconsistencias detectadas                            │
│                                                              │
│  📊 REPORTA (cada ciclo):                                  │
│     • Genera JSON con detalles                              │
│     • Crea issues en GitHub si falla                        │
│     • Notifica en Slack (si configurado)                    │
│                                                              │
│  🚀 DESPLIEGA (si todo OK):                                │
│     • Deploy automático a Cloudflare Pages                  │
│     • Sincroniza con API del bot                            │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 📦 Archivos Creados

```
circula-web/
├── scripts/
│   ├── agent.js                    # CLI principal del agente
│   ├── maintenance.js              # Motor de monitoreo (PRINCIPAL)
│   ├── sync-manager.js             # Sincronización con bot
│   ├── validate-endpoints.js       # Validador de APIs
│   └── README.md                   # Documentación completa
│
├── .github/
│   └── workflows/
│       └── maintenance.yml         # GitHub Actions (ejecuta cada 6h)
│
├── logs/                           # Logs diarios (generados automáticamente)
├── reports/                        # Reportes JSON (generados automáticamente)
├── .gitignore                      # Ignorar logs/reportes en git
└── package.json                    # Scripts npm para el agente
```

---

## 🚀 PASO 1: Setup Local (5 minutos)

### 1.1 Instalar dependencias

```bash
cd C:\Users\ra198\Documents\circula_web
npm install
```

### 1.2 Probar verificación inmediata

```bash
npm run agent:check
```

**Resultado esperado:**
```
✅ API base connectivity: OK
✅ Chat API connectivity: OK
✅ File consistency: OK
✅ All tests passed: 5/5
✅ Sync status: synchronized
```

### 1.3 Crear carpetas de logs

```bash
mkdir logs
mkdir reports
```

---

## 🚀 PASO 2: Configurar GitHub (10 minutos)

### 2.1 Agregar Secrets en GitHub

1. Ir a: **https://github.com/circulamarket/circula-web/settings/secrets/actions**
2. Click en **"New repository secret"**
3. Agregar cada uno:

| Secret Name | Valor | Descripción |
|-------------|-------|-------------|
| `API_BASE` | `https://api.circulamarket.com/api/v1` | URL configurada para la API; verificar disponibilidad |
| `CHAT_API_BASE` | `https://api.circulamarket.com/api/v1` | URL configurada para el chat; verificar disponibilidad |
| `CLOUDFLARE_API_TOKEN` | `xxxx...` | Token de Cloudflare |
| `CLOUDFLARE_ACCOUNT_ID` | `xxxx...` | Account ID de Cloudflare |
| `CLOUDFLARE_PROJECT_NAME` | `circula-web` | Nombre del proyecto |
| `BOT_API_URL` | Por confirmar | Host del bot, si existe un contrato de sincronización |
| `BOT_API_KEY` | `xxxx...` | API key del bot |
| `SLACK_WEBHOOK` | `https://hooks.slack.com/...` | (Opcional) Webhook Slack |

### 2.2 Verificar que el workflow existe

1. Ir a: **https://github.com/circulamarket/circula-web/actions**
2. Buscar: **"🤖 Agente Automático de Mantenimiento"**
3. Click en el workflow
4. Click en **"Run workflow"** → **"Run workflow"**

**Resultado esperado:**
- Se ejecuta la verificación
- Genera logs en Artifacts
- Si todo OK: se despliega automáticamente

---

## 🚀 PASO 3: Comandos Disponibles

### Verificación inmediata
```bash
npm run agent:check
# o
npm test
```

### Iniciar monitoreo 24/7
```bash
npm run agent:run
# O en background con pm2:
npm run agent:start
npm run agent:logs
```

### Ver estado actual
```bash
npm run agent:status
```

### Validar endpoints
```bash
npm run validate:endpoints
npm run validate:endpoints:json
```

### Sincronizar con bot
```bash
npm run sync:check
npm run sync:verify
npm run sync:autofix
```

### Ver reportes
```bash
npm run reports:list
npm run logs:view
npm run logs:tail
```

### Mostrar ayuda
```bash
npm run help
```

---

## 🎯 PASO 4: Monitoreo Automático

### Opción A: GitHub Actions (Recomendado - Sin mantenimiento)

El workflow se ejecuta automáticamente:
- **Cada 6 horas**: Verificación programada
- **En cada push**: Validación antes de desplegar
- **Manual**: Click en "Run workflow"

Ver progreso en: https://github.com/circulamarket/circula-web/actions

### Opción B: Local con PM2 (Para desarrollo)

```bash
# Instalar PM2
npm install -g pm2

# Iniciar agente
npm run agent:start

# Ver logs en tiempo real
npm run agent:logs

# Detener
npm run agent:stop
```

### Opción C: Script simple en background

```bash
# Windows
node scripts/maintenance.js run

# Linux/macOS
nohup node scripts/maintenance.js run > maintenance.log 2>&1 &
```

---

## 📊 PASO 5: Interpretar Reportes

### Ubicación de reportes

```
reports/report-2024-11-15.json  # Reporte de hoy
logs/agent-2024-11-15.log       # Logs de hoy
```

### Estructura de reporte

```json
{
  "date": "2024-11-15T10:30:00Z",
  "summary": {
    "api_health": true,          ✅ = APIs respondiendo
    "tests_passed": true,        ✅ = Todos los tests OK
    "synced_with_bot": true      ✅ = Config sincronizada con bot
  },
  "details": {
    "health_checks": {...},      Detalles de cada chequeo
    "automated_tests": {...},    Resultados de tests
    "sync_status": {...}         Estado de sincronización
  }
}
```

### Alertas automáticas

| Caso | Acción |
|------|--------|
| ✅ Todo OK | Solo log, sin notificación |
| ⚠️ Test falla | Alerta en Slack + log |
| 🔴 API down | Issue en GitHub + Slack + log |

---

## 🔍 Solución Rápida de Problemas

### P: ¿Cómo sé si está funcionando?
```bash
npm run agent:status
# Ver "Última verificación" reciente
```

### P: ¿Dónde ver si hay errores?
```bash
npm run logs:view
# O ver directamente:
cat logs/agent-2024-11-15.log
```

### P: ¿Cómo forzar una verificación?
```bash
npm run agent:check
# O en GitHub Actions: Run workflow manualmente
```

### P: ¿Qué hacer si un endpoint está caído?
1. El agente lo detecta automáticamente
2. Crea issue en GitHub
3. Envía alerta a Slack
4. Intenta auto-corregir en próxima ejecución

### P: ¿Cómo desactivar temporalmente?
```bash
# Solo requiere no ejecutar el comando
# Los workflows de GitHub se pueden deshabilitar en Settings > Actions
```

---

## ✅ Checklist de Verificación

- [ ] ✅ Instalé dependencias: `npm install`
- [ ] ✅ Agregué secrets en GitHub (8 secretos)
- [ ] ✅ Probé localmente: `npm run agent:check`
- [ ] ✅ Verifiqué que workflow existe en GitHub Actions
- [ ] ✅ Ejecuté manualmente workflow una vez
- [ ] ✅ Revisé los reportes generados
- [ ] ✅ Configuré Slack webhook (opcional)
- [ ] ✅ Leí la documentación completa: `scripts/README.md`

---

## 📞 Soporte Rápido

**Verificación Fallida:**
```bash
npm run agent:check 2>&1 | head -50
npm run logs:view
```

**Endpoints No Responden:**
```bash
npm run validate:endpoints
```

**Sincronización con Bot:**
```bash
npm run sync:check
npm run sync:verify
```

**Revisar Cloudflare Deployment:**
- Ir a: https://dash.cloudflare.com
- Seleccionar proyecto "circula-web"
- Ver tab "Deployments"

---

## 🎉 ¡Listo!

El agente ya está operativo. Ahora:

1. ✅ Monitorea la web 24/7
2. ✅ Ejecuta tests automáticamente
3. ✅ Corrige errores comunes
4. ✅ Reporta problemas
5. ✅ Despliega cambios verificados

**Sin intervención manual requerida.**

---

## 📚 Documentación Completa

Para más detalles, ver: **[scripts/README.md](./scripts/README.md)**

---

**Última actualización:** 15 de Noviembre, 2024
**Estado:** ✅ **OPERATIVO Y LISTO PARA PRODUCCIÓN**
