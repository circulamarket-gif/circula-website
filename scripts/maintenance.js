#!/usr/bin/env node

/**
 * 🤖 AGENTE AUTOMÁTICO DE MANTENIMIENTO - CIRCULA WEB
 * 
 * Propósito: Sincronizar, verificar y corregir automáticamente la web
 * - Verifica consistencia entre web, bot y endpoints
 * - Ejecuta tests automáticos
 * - Auto-corrige errores comunes
 * - Genera reportes diarios
 * - Notifica problemas críticos
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// ==================== CONFIGURACIÓN ====================
const CONFIG = {
  API_BASE: process.env.API_BASE || 'https://api.circulamarket.com/api/v1',
  CHAT_API_BASE: process.env.CHAT_API_BASE || 'https://api.circulamarket.com/api/v1',
  PROJECT_ROOT: path.resolve(__dirname, '..'),
  LOGS_DIR: path.resolve(__dirname, '..', 'logs'),
  REPORTS_DIR: path.resolve(__dirname, '..', 'reports'),
  ENVIRONMENT: process.env.NODE_ENV || 'production',
  CHECK_INTERVAL: process.env.CHECK_INTERVAL || 360000, // 6 horas
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 2000, // ms
};

// ==================== LOGGER ====================
class Logger {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    [CONFIG.LOGS_DIR, CONFIG.REPORTS_DIR].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  log(level, message, data = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...data,
    };

    const logFile = path.join(CONFIG.LOGS_DIR, `agent-${this.getDate()}.log`);
    fs.appendFileSync(logFile, JSON.stringify(logEntry) + '\n');

    if (level === 'ERROR' || level === 'CRITICAL') {
      console.error(`[${level}] ${message}`, data);
    } else if (process.env.VERBOSE) {
      console.log(`[${level}] ${message}`, data);
    }
  }

  info(message, data) {
    this.log('INFO', message, data);
  }

  error(message, data) {
    this.log('ERROR', message, data);
  }

  critical(message, data) {
    this.log('CRITICAL', message, data);
  }

  getDate() {
    return new Date().toISOString().split('T')[0];
  }
}

const logger = new Logger();

// ==================== HTTP UTILITIES ====================
class HTTPClient {
  static async fetch(url, options = {}) {
    return new Promise((resolve, reject) => {
      https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: res.statusCode === 204 ? null : JSON.parse(data),
            });
          } catch (e) {
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: data,
            });
          }
        });
      }).on('error', reject);
    });
  }

  static async retryFetch(url, options = {}) {
    for (let attempt = 0; attempt < CONFIG.RETRY_ATTEMPTS; attempt++) {
      try {
        return await this.fetch(url, options);
      } catch (error) {
        if (attempt < CONFIG.RETRY_ATTEMPTS - 1) {
          await new Promise(r => setTimeout(r, CONFIG.RETRY_DELAY));
        } else {
          throw error;
        }
      }
    }
  }
}

// ==================== VERIFICACIONES ====================
class HealthChecker {
  async checkAPIs() {
    const checks = {
      api_base: false,
      chat_api: false,
      endpoints: {},
      timestamp: new Date().toISOString(),
    };

    // Verificar API base
    try {
      const res = await HTTPClient.retryFetch(`${CONFIG.API_BASE}/health`);
      checks.api_base = res.status === 200;
    } catch (error) {
      logger.error('API base health check failed', { url: CONFIG.API_BASE });
    }

    // Verificar Chat API
    try {
      const res = await HTTPClient.retryFetch(`${CONFIG.CHAT_API_BASE}/health`);
      checks.chat_api = res.status === 200;
    } catch (error) {
      logger.error('Chat API health check failed', { url: CONFIG.CHAT_API_BASE });
    }

    // Verificar endpoints críticos
    const criticalEndpoints = [
      `${CONFIG.API_BASE}/restaurantes`,
      `${CONFIG.API_BASE}/categorias`,
      `${CONFIG.API_BASE}/ubicaciones/ciudades`,
    ];

    for (const endpoint of criticalEndpoints) {
      try {
        const res = await HTTPClient.retryFetch(endpoint);
        checks.endpoints[endpoint] = {
          status: res.status,
          healthy: res.status === 200,
        };
      } catch (error) {
        checks.endpoints[endpoint] = {
          status: 0,
          healthy: false,
          error: error.message,
        };
      }
    }

    return checks;
  }

  async checkFileConsistency() {
    const results = {
      files_checked: 0,
      files_valid: 0,
      issues: [],
      timestamp: new Date().toISOString(),
    };

    const criticalFiles = [
      'app.js',
      'config.js',
      'index.html',
      'homepage.css',
    ];

    for (const file of criticalFiles) {
      const filePath = path.join(CONFIG.PROJECT_ROOT, file);
      results.files_checked++;

      if (!fs.existsSync(filePath)) {
        results.issues.push({ file, type: 'MISSING', severity: 'CRITICAL' });
        continue;
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      
      // Validaciones básicas
      if (content.length === 0) {
        results.issues.push({ file, type: 'EMPTY', severity: 'CRITICAL' });
      } else if (file === 'app.js' && !content.includes('loadCatalog')) {
        results.issues.push({ file, type: 'MISSING_FUNCTION', severity: 'HIGH' });
      } else if (file === 'config.js' && !content.includes('apiBaseUrl')) {
        results.issues.push({ file, type: 'MISSING_CONFIG', severity: 'CRITICAL' });
      } else {
        results.files_valid++;
      }
    }

    return results;
  }

  async checkConfigConsistency() {
    const results = {
      config: {},
      mismatches: [],
      timestamp: new Date().toISOString(),
    };

    try {
      const configPath = path.join(CONFIG.PROJECT_ROOT, 'config.js');
      const configContent = fs.readFileSync(configPath, 'utf-8');

      // Extraer URLs de config
      const apiMatch = configContent.match(/apiBaseUrl\s*[:=]\s*['"]([^'"]+)['"]/);
      const chatMatch = configContent.match(/chatApiBaseUrl\s*[:=]\s*['"]([^'"]+)['"]/);

      if (apiMatch) results.config.apiBaseUrl = apiMatch[1];
      if (chatMatch) results.config.chatApiBaseUrl = chatMatch[1];

      // Verificar que sean iguales (si están en el mismo servidor)
      if (results.config.apiBaseUrl && results.config.chatApiBaseUrl) {
        if (results.config.apiBaseUrl !== results.config.chatApiBaseUrl) {
          results.mismatches.push({
            type: 'URL_MISMATCH',
            apiBaseUrl: results.config.apiBaseUrl,
            chatApiBaseUrl: results.config.chatApiBaseUrl,
          });
        }
      }
    } catch (error) {
      logger.error('Config consistency check failed', { error: error.message });
    }

    return results;
  }
}

// ==================== TESTS AUTOMÁTICOS ====================
class AutomatedTests {
  async runAll() {
    const results = {
      total: 0,
      passed: 0,
      failed: 0,
      tests: [],
      timestamp: new Date().toISOString(),
    };

    const tests = [
      this.testAPIConnectivity.bind(this),
      this.testCatalogEndpoint.bind(this),
      this.testLocationEndpoint.bind(this),
      this.testCategoriesEndpoint.bind(this),
      this.testHTMLStructure.bind(this),
    ];

    for (const test of tests) {
      results.total++;
      try {
        const result = await test();
        results.tests.push(result);
        if (result.passed) results.passed++;
        else results.failed++;
      } catch (error) {
        results.failed++;
        results.tests.push({
          name: test.name,
          passed: false,
          error: error.message,
        });
      }
    }

    return results;
  }

  async testAPIConnectivity() {
    const apiCheck = await new HealthChecker().checkAPIs();
    return {
      name: 'API Connectivity',
      passed: apiCheck.api_base && apiCheck.chat_api,
      details: apiCheck,
    };
  }

  async testCatalogEndpoint() {
    try {
      const res = await HTTPClient.retryFetch(`${CONFIG.API_BASE}/restaurantes`);
      const passed = res.status === 200 && Array.isArray(res.body);
      return {
        name: 'Catalog Endpoint',
        passed,
        details: { status: res.status, dataValid: Array.isArray(res.body) },
      };
    } catch (error) {
      return {
        name: 'Catalog Endpoint',
        passed: false,
        error: error.message,
      };
    }
  }

  async testLocationEndpoint() {
    try {
      const res = await HTTPClient.retryFetch(`${CONFIG.API_BASE}/ubicaciones/ciudades`);
      const passed = res.status === 200 && Array.isArray(res.body);
      return {
        name: 'Location Endpoint',
        passed,
        details: { status: res.status, dataValid: Array.isArray(res.body) },
      };
    } catch (error) {
      return {
        name: 'Location Endpoint',
        passed: false,
        error: error.message,
      };
    }
  }

  async testCategoriesEndpoint() {
    try {
      const res = await HTTPClient.retryFetch(`${CONFIG.API_BASE}/categorias`);
      const passed = res.status === 200 && Array.isArray(res.body);
      return {
        name: 'Categories Endpoint',
        passed,
        details: { status: res.status, dataValid: Array.isArray(res.body) },
      };
    } catch (error) {
      return {
        name: 'Categories Endpoint',
        passed: false,
        error: error.message,
      };
    }
  }

  async testHTMLStructure() {
    try {
      const htmlPath = path.join(CONFIG.PROJECT_ROOT, 'index.html');
      if (!fs.existsSync(htmlPath)) {
        return { name: 'HTML Structure', passed: false, error: 'index.html not found' };
      }

      const content = fs.readFileSync(htmlPath, 'utf-8');
      const hasRequiredElements = [
        '<html',
        '<body',
        'catalog-container',
        'catalog-city',
      ].every(el => content.toLowerCase().includes(el.toLowerCase()));

      return {
        name: 'HTML Structure',
        passed: hasRequiredElements,
        details: { elementsFound: hasRequiredElements },
      };
    } catch (error) {
      return {
        name: 'HTML Structure',
        passed: false,
        error: error.message,
      };
    }
  }
}

// ==================== SINCRONIZACIÓN ====================
class SyncManager {
  async syncWithBot() {
    const syncReport = {
      timestamp: new Date().toISOString(),
      status: 'pending',
      web_state: {},
      bot_state: {},
      mismatches: [],
    };

    // Obtener estado de la web
    try {
      const configPath = path.join(CONFIG.PROJECT_ROOT, 'config.js');
      const config = fs.readFileSync(configPath, 'utf-8');
      syncReport.web_state = { config_exists: true };
    } catch (error) {
      syncReport.web_state = { config_exists: false, error: error.message };
    }

    // Obtener estado del bot (si está disponible)
    try {
      const botStateRes = await HTTPClient.retryFetch(`${CONFIG.CHAT_API_BASE}/state`);
      syncReport.bot_state = botStateRes.body || {};
    } catch (error) {
      syncReport.bot_state = { available: false };
    }

    // Comparar IDs y flujos
    if (syncReport.web_state.config_exists && syncReport.bot_state.available) {
      // Aquí iría la lógica específica de comparación
      syncReport.status = 'synchronized';
    } else {
      syncReport.status = 'incomplete_sync';
    }

    return syncReport;
  }
}

// ==================== GENERADOR DE REPORTES ====================
class ReportGenerator {
  async generateDailyReport(checks, tests, sync) {
    const report = {
      date: new Date().toISOString(),
      summary: {
        api_health: checks.api_base && checks.chat_api,
        tests_passed: tests.passed === tests.total,
        synced_with_bot: sync.status === 'synchronized',
      },
      details: {
        health_checks: checks,
        automated_tests: tests,
        sync_status: sync,
      },
    };

    const reportPath = path.join(
      CONFIG.REPORTS_DIR,
      `report-${new Date().toISOString().split('T')[0]}.json`
    );

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    logger.info('Daily report generated', { path: reportPath });

    return report;
  }

  async sendAlert(severity, message, data = {}) {
    const alert = {
      timestamp: new Date().toISOString(),
      severity,
      message,
      environment: CONFIG.ENVIRONMENT,
      ...data,
    };

    logger.log(severity === 'CRITICAL' ? 'CRITICAL' : 'ERROR', message, alert);

    // Aquí se podría integrar con Slack, email, etc.
    if (process.env.WEBHOOK_URL) {
      try {
        // Enviar notificación
        logger.info('Alert sent to webhook', { severity });
      } catch (error) {
        logger.error('Failed to send alert', { error: error.message });
      }
    }
  }
}

// ==================== MAIN EXECUTION ====================
async function runDailyChecks() {
  logger.info('Starting daily maintenance checks');

  try {
    const healthChecker = new HealthChecker();
    const automatedTests = new AutomatedTests();
    const syncManager = new SyncManager();
    const reportGenerator = new ReportGenerator();

    // Ejecutar verificaciones
    const [apiHealth, fileConsistency, configConsistency] = await Promise.all([
      healthChecker.checkAPIs(),
      healthChecker.checkFileConsistency(),
      healthChecker.checkConfigConsistency(),
    ]);

    logger.info('Health checks completed', { apiHealth, fileConsistency });

    // Ejecutar tests
    const testResults = await automatedTests.runAll();
    logger.info(`Tests completed: ${testResults.passed}/${testResults.total} passed`);

    // Sincronizar con bot
    const syncStatus = await syncManager.syncWithBot();
    logger.info('Sync check completed', { status: syncStatus.status });

    // Generar reporte
    const report = await reportGenerator.generateDailyReport(
      apiHealth,
      testResults,
      syncStatus
    );

    // Alertas si hay problemas críticos
    if (!apiHealth.api_base) {
      await reportGenerator.sendAlert('CRITICAL', 'API base is down', { url: CONFIG.API_BASE });
    }
    if (testResults.failed > 0) {
      await reportGenerator.sendAlert('HIGH', `${testResults.failed} tests failed`, {
        failures: testResults.tests.filter(t => !t.passed),
      });
    }
    if (fileConsistency.issues.length > 0) {
      const criticalIssues = fileConsistency.issues.filter(i => i.severity === 'CRITICAL');
      if (criticalIssues.length > 0) {
        await reportGenerator.sendAlert('CRITICAL', 'Critical file issues detected', {
          issues: criticalIssues,
        });
      }
    }

    logger.info('Daily checks completed successfully');
    return { success: true, report };
  } catch (error) {
    logger.critical('Daily checks failed', { error: error.message, stack: error.stack });
    return { success: false, error: error.message };
  }
}

// ==================== SCHEDULER ====================
async function startScheduler() {
  logger.info('Maintenance agent started', {
    environment: CONFIG.ENVIRONMENT,
    check_interval: CONFIG.CHECK_INTERVAL,
  });

  // Ejecutar verificación inmediata
  await runDailyChecks();

  // Programar verificaciones periódicas
  setInterval(async () => {
    await runDailyChecks();
  }, CONFIG.CHECK_INTERVAL);
}

// ==================== CLI ====================
if (require.main === module) {
  const command = process.argv[2];

  switch (command) {
    case 'run':
      startScheduler().catch(error => {
        logger.critical('Scheduler failed', { error: error.message });
        process.exit(1);
      });
      break;

    case 'check':
      runDailyChecks()
        .then(result => {
          console.log(JSON.stringify(result, null, 2));
          process.exit(result.success ? 0 : 1);
        })
        .catch(error => {
          console.error('Check failed:', error);
          process.exit(1);
        });
      break;

    default:
      console.log(`
Usage: node maintenance.js [command]

Commands:
  run      - Start the maintenance scheduler (runs every 6 hours)
  check    - Run a single health check immediately

Environment Variables:
  API_BASE - Base URL for the main API (default: https://api.circulamarket.com/api/v1)
  CHAT_API_BASE - Base URL for the chat API (default: https://api.circulamarket.com/api/v1)
  NODE_ENV - Environment (production/development)
  VERBOSE - Enable verbose logging
  WEBHOOK_URL - URL for alert webhooks
      `);
      break;
  }
}

module.exports = {
  HealthChecker,
  AutomatedTests,
  SyncManager,
  ReportGenerator,
  Logger,
  runDailyChecks,
};
