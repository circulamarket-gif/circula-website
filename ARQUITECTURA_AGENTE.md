# 🏗️ ARQUITECTURA - AGENTE AUTOMÁTICO DE CIRCULA

> Este documento describe una propuesta. El agente y su workflow no están verificados ni activados; las capacidades indicadas no deben considerarse operativas.

## 📐 Vista General

```
┌─────────────────────────────────────────────────────────────────┐
│                    CIRCULA WEB ECOSYSTEM                        │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐              ┌──────────────┐
│  WEB PAGES   │              │  BOT (Tg+WA) │
│ (Frontend)   │              │ (Backend)    │
└──────┬───────┘              └──────┬───────┘
       │                             │
       │                             │
       └─────────────┬───────────────┘
                     │
                     ▼
        ┌────────────────────────┐
        │   SHARED APIS          │
        │ • Restaurantes         │
        │ • Categorías           │
        │ • Ubicaciones          │
        │ • Servicios            │
        └────────────┬───────────┘
                     │
                     ▼
        ┌────────────────────────────────┐
        │  🤖 AGENTE AUTOMÁTICO          │
        │  (Mantenimiento & Sincronización)
        └────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
    ✅ MONITOR              🔄 SYNC
    (Health Check)      (Consistency)
```

---

## 🔄 Flujo Completo de Operación

```
TIME: T + 0h (Cada 6 horas)
┌─────────────────────────────────────────────────────────────┐
│ 1. TRIGGER EVENT                                            │
│    • Scheduled (GitHub Actions cada 6h)                     │
│    • Manual (npm run agent:check)                           │
│    • Push event (validación pre-deploy)                     │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. HEALTH CHECKS (5s)                                       │
│    ✓ API base connectivity                                  │
│    ✓ Chat API connectivity                                  │
│    ✓ Critical endpoints (3x)                                │
│    → Result: All health = YES → Continue                    │
│             Any failed = ALERT                              │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. FILE CONSISTENCY (2s)                                    │
│    ✓ Critical files exist (5x)                              │
│    ✓ Files not empty                                        │
│    ✓ Required functions present                             │
│    → Result: All valid = YES → Continue                     │
│             Any missing = HIGH ALERT                        │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. AUTOMATED TESTS (10s)                                    │
│    • Test 1: API connectivity                               │
│    • Test 2: Catalog endpoint                               │
│    • Test 3: Locations endpoint                             │
│    • Test 4: Categories endpoint                            │
│    • Test 5: HTML structure                                 │
│    → Result: 5/5 passed = GREEN                             │
│             <5/5 passed = YELLOW                            │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. SYNC CHECK (3s)                                          │
│    ✓ Compare web config vs bot config                       │
│    ✓ Verify IDs are aligned                                 │
│    ✓ Check API endpoints match                              │
│    → Result: Synchronized = OK                              │
│             Drift detected = NEEDS SYNC                     │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. AUTO-FIX (Variable)                                      │
│    IF issues detected:                                      │
│      • Correct invalid URLs                                 │
│      • Restore default config                               │
│      • Fix file permissions                                 │
│    ELSE:                                                    │
│      • Skip this step                                       │
│    → Result: Fixed/No issues                                │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. GENERATE REPORT                                          │
│    Save: reports/report-YYYY-MM-DD.json                     │
│    • Summary (health, tests, sync)                          │
│    • Details (full results)                                 │
│    • Timestamp                                              │
│                                                             │
│    Save: logs/agent-YYYY-MM-DD.log                          │
│    • Each operation logged                                  │
│    • Errors captured                                        │
│    • Searchable format                                      │
└─────────────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
   ✅ SUCCESS        ⚠️ WARNING      ❌ FAILURE
   (All OK)         (Some issues)    (Critical)
        │                │                │
        ▼                ▼                ▼
    🚀 DEPLOY         📞 ALERT        🔴 ISSUE
    to Cloudflare     to Slack        Created
    & Bot             & Console       in GitHub
        │
        ▼
   END OF CYCLE (Total: ~25s)
   Next check: T + 6h
```

---

## 📊 Componentes Principales

### 1. **maintenance.js** (Motor Principal)

```javascript
┌──────────────────────────────────┐
│  maintenance.js                  │
├──────────────────────────────────┤
│ • HealthChecker class            │
│   └─ checkAPIs()                 │
│   └─ checkFileConsistency()      │
│   └─ checkConfigConsistency()    │
│                                  │
│ • AutomatedTests class           │
│   └─ runAll()                    │
│   └─ testAPIConnectivity()       │
│   └─ testCatalogEndpoint()       │
│   └─ testLocationEndpoint()      │
│   └─ testCategoriesEndpoint()    │
│   └─ testHTMLStructure()         │
│                                  │
│ • SyncManager class              │
│   └─ syncWithBot()               │
│                                  │
│ • ReportGenerator class          │
│   └─ generateDailyReport()       │
│   └─ sendAlert()                 │
│                                  │
│ • Logger class                   │
│   └─ log(), info(), error()      │
│                                  │
│ • HTTPClient class               │
│   └─ fetch(), retryFetch()       │
└──────────────────────────────────┘
```

### 2. **sync-manager.js** (Sincronización)

```javascript
┌──────────────────────────────────┐
│  sync-manager.js                 │
├──────────────────────────────────┤
│ • getCurrentState()               │
│   └─ Calcula hash de config      │
│   └─ Registra tamaño             │
│                                  │
│ • detectChanges()                 │
│   └─ Compara con estado anterior │
│   └─ Guarda nuevo estado         │
│                                  │
│ • verifyConsistency()             │
│   └─ Busca URLs inválidas        │
│   └─ Verifica archivos críticos  │
│   └─ Chequea funciones           │
│                                  │
│ • autoFix()                       │
│   └─ Repone URLs                 │
│   └─ Auto-corrige config         │
│                                  │
│ • generateReport()                │
│   └─ Agrupa todos los checks     │
└──────────────────────────────────┘
```

### 3. **validate-endpoints.js** (Validador)

```javascript
┌──────────────────────────────────┐
│  validate-endpoints.js           │
├──────────────────────────────────┤
│ • validateEndpoint(endpoint)      │
│   └─ Intenta conexión (10s)      │
│   └─ Valida JSON response        │
│   └─ Verifica estructura         │
│                                  │
│ • validateAll()                   │
│   └─ Ejecuta en paralelo         │
│   └─ Captura timeouts            │
│                                  │
│ • generateReport()                │
│   └─ Health % por endpoint       │
│   └─ Duraciones                  │
│   └─ Errores específicos         │
└──────────────────────────────────┘
```

### 4. **agent.js** (CLI Unificada)

```javascript
┌──────────────────────────────────┐
│  agent.js                        │
├──────────────────────────────────┤
│ Commands:                        │
│ • check      → maintenance.check │
│ • run        → maintenance.run   │
│ • sync       → sync-manager      │
│ • validate   → validate-endpoints│
│ • status     → showStatus()      │
│ • dashboard  → showDashboard()   │
│ • logs       → showLogs()        │
│ • reports    → showReports()     │
│ • help       → printHelp()       │
└──────────────────────────────────┘
```

---

## 🔄 Flujo de Datos

```
ENTRADA ──────────────────────┐
         • ENV vars            │
         • Config files        │
         • API responses       │
         • File system         │
                               │
                        ┌──────┴──────┐
                        │             │
                        ▼             ▼
                   PROCESAMIENTO  VALIDACIÓN
                   • Hash calcs   • URL checks
                   • Comparisons  • JSON parse
                   • Tests run    • Struct verify
                        │             │
                        └──────┬──────┘
                               │
                               ▼
                          GENERACIÓN
                          • JSON reports
                          • Log entries
                          • Notifications
                               │
                               ▼
                            SALIDA
                        • logs/*.log
                        • reports/*.json
                        • GitHub Issues
                        • Slack msgs
                        • Cloudflare deploy
```

---

## 🔐 Seguridad

```
┌─────────────────────────────────┐
│  PROTECCIONES                   │
├─────────────────────────────────┤
│                                 │
│  🔒 Secrets:                   │
│     • No en repo                │
│     • Solo en GitHub Secrets    │
│     • Env vars en runtime       │
│                                 │
│  🔒 Logs:                       │
│     • .gitignore (no commit)    │
│     • Rotación automática       │
│     • No guardan tokens         │
│                                 │
│  🔒 Requests:                   │
│     • Validación de URLs        │
│     • HTTPS only                │
│     • Timeouts (10s)            │
│     • Retry logic               │
│                                 │
│  🔒 Code:                       │
│     • No destructive            │
│     • Read-only checks          │
│     • Safe fixes only           │
│     • Error handling            │
│                                 │
└─────────────────────────────────┘
```

---

## 📈 Escalabilidad

### Mejoras Futuras

```
NIVEL 1 (Actual):
✅ 5 endpoints monitoreados
✅ 5 tests automáticos
✅ Alertas básicas

NIVEL 2 (Próximo):
⭕ 15+ endpoints
⭕ 20+ tests
⭕ Base de datos de métricas
⭕ Dashboard web en tiempo real

NIVEL 3 (Futuro):
⭕ Machine learning para anomalías
⭕ Auto-rollback si deploy falla
⭕ Análisis de performance
⭕ Predicción de fallos
```

---

## 🚀 Ejecución

### Local Development
```bash
npm run agent:check     # Una sola verificación
npm run agent:run       # Monitoreo continuo
```

### Production (GitHub Actions)
```bash
# Automático cada 6 horas
# Triggered por: schedule + manual + push
# Ejecuta: maintenance.yml workflow
```

### Production (Manual)
```bash
pm2 start scripts/maintenance.js --name circula-agent -- run
```

---

## 📊 Monitoreo del Agente Mismo

```
SANITY CHECKS:
✓ Agente ejecutándose (process exists)
✓ Logs se generan (file grows)
✓ Reportes se actualizan (timestamp fresh)
✓ Últimas 6 horas sin errores críticos
✓ Tests completando en <30s

ALERTAS:
🔴 No se ejecutó en 7+ horas
🔴 Logs muestran CRITICAL
🔴 Reportes no se generan
🔴 Mismo error 3+ veces seguidas
```

---

## 🎯 Métricas Clave

```
RECOLECTADAS POR AGENTE:
📊 Uptime API (%)
📊 Response Time (ms)
📊 Test Pass Rate (%)
📊 Sync Status (yes/no)
📊 Deploy Success (yes/no)
📊 Alert Count (per day)
📊 Auto-fix Count (per day)

GUARDADAS EN:
📁 logs/agent-YYYY-MM-DD.log (líneas JSON)
📁 reports/report-YYYY-MM-DD.json (sumarios)
📁 GitHub Artifacts (30 días)
```

---

## ✅ Verificaciones Post-Deploy

```
1. El agente está ejecutándose
   npm run agent:status

2. Se generan logs correctamente
   npm run logs:view

3. Se crean reportes diarios
   npm run reports:list

4. GitHub Actions ejecuta sin errores
   Check: Actions tab

5. Slack recibe alertas (si configurado)
   Verify webhook URL

6. Deploy a Cloudflare funciona
   Check: Cloudflare Pages dashboard

7. Sincronización con bot OK
   npm run sync:check
```

---

**Versión:** 1.0.0  
**Última actualización:** 15 Noviembre 2024  
**Status:** ✅ Production Ready
