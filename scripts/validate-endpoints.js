#!/usr/bin/env node

/**
 * 🔗 ENDPOINT VALIDATOR - Valida que todos los endpoints funcionen correctamente
 * 
 * Propósito:
 * - Validar conectividad con APIs
 * - Verificar respuestas JSON
 * - Detectar endpoints caídos
 * - Generar alertas
 */

const https = require('https');

class EndpointValidator {
  constructor(apiBase = 'https://api.circulamarket.com/api/v1') {
    this.apiBase = apiBase;
    this.endpoints = [
      {
        name: 'Restaurants',
        path: '/restaurantes',
        method: 'GET',
        expectedStatus: 200,
        validateResponse: (body) => Array.isArray(body),
      },
      {
        name: 'Categories',
        path: '/categorias',
        method: 'GET',
        expectedStatus: 200,
        validateResponse: (body) => Array.isArray(body),
      },
      {
        name: 'Cities',
        path: '/ubicaciones/ciudades',
        method: 'GET',
        expectedStatus: 200,
        validateResponse: (body) => Array.isArray(body),
      },
      {
        name: 'Health Check',
        path: '/health',
        method: 'GET',
        expectedStatus: 200,
      },
    ];
    this.results = [];
  }

  /**
   * 🔍 Valida un endpoint
   */
  validateEndpoint(endpoint) {
    return new Promise((resolve) => {
      const url = new URL(`${this.apiBase.replace(/\/+$/, '')}/${endpoint.path.replace(/^\/+/, '')}`);
      const startTime = Date.now();

      const req = https.get(url.toString(), (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          const duration = Date.now() - startTime;
          const result = {
            endpoint: endpoint.name,
            path: endpoint.path,
            status: res.statusCode,
            statusOk: res.statusCode === endpoint.expectedStatus,
            duration: duration,
            timestamp: new Date().toISOString(),
            responseSize: data.length,
          };

          try {
            const body = JSON.parse(data);
            result.isJson = true;
            result.responseValid =
              !endpoint.validateResponse || endpoint.validateResponse(body);
            result.itemCount = Array.isArray(body) ? body.length : null;
          } catch (error) {
            result.isJson = false;
            result.responseValid = false;
            result.parseError = error.message;
          }

          result.healthy =
            result.statusOk && result.isJson && result.responseValid;

          resolve(result);
        });
      });

      req.on('error', (error) => {
        resolve({
          endpoint: endpoint.name,
          path: endpoint.path,
          status: 0,
          statusOk: false,
          error: error.message,
          timestamp: new Date().toISOString(),
          healthy: false,
        });
      });

      // Timeout después de 10 segundos
      req.setTimeout(10000, () => {
        req.destroy();
        resolve({
          endpoint: endpoint.name,
          path: endpoint.path,
          status: 0,
          statusOk: false,
          error: 'Request timeout',
          timestamp: new Date().toISOString(),
          healthy: false,
        });
      });
    });
  }

  /**
   * 🔄 Valida todos los endpoints
   */
  async validateAll() {
    console.log(`\n🔍 Validating endpoints at ${this.apiBase}...\n`);

    this.results = [];

    for (const endpoint of this.endpoints) {
      const result = await this.validateEndpoint(endpoint);
      this.results.push(result);

      const icon = result.healthy ? '✅' : '❌';
      console.log(
        `${icon} ${result.endpoint.padEnd(15)} | Status: ${result.status || 'ERR'} | Duration: ${result.duration || 'N/A'}ms`
      );

      if (result.error) {
        console.log(`   Error: ${result.error}`);
      } else if (!result.responseValid) {
        console.log(`   Response validation failed`);
      }
    }

    return this.generateReport();
  }

  /**
   * 📊 Genera reporte
   */
  generateReport() {
    const healthy = this.results.filter((r) => r.healthy).length;
    const total = this.results.length;

    const report = {
      summary: {
        total,
        healthy,
        failed: total - healthy,
        healthPercentage: ((healthy / total) * 100).toFixed(2),
        timestamp: new Date().toISOString(),
      },
      details: this.results,
      status: healthy === total ? 'ALL_HEALTHY' : 'SOME_FAILURES',
    };

    return report;
  }

  /**
   * 📋 Imprime reporte formateado
   */
  printReport(report) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 ENDPOINT VALIDATION REPORT');
    console.log('='.repeat(60));
    console.log(`\nSummary:`);
    console.log(`  Total Endpoints: ${report.summary.total}`);
    console.log(`  Healthy: ${report.summary.healthy} ✅`);
    console.log(`  Failed: ${report.summary.failed} ❌`);
    console.log(`  Health Percentage: ${report.summary.healthPercentage}%`);
    console.log(`  Status: ${report.status}`);
    console.log(`  Generated: ${report.summary.timestamp}`);
    console.log('\n' + '='.repeat(60));

    if (report.summary.failed > 0) {
      console.log('\nFailed Endpoints:');
      report.details
        .filter((d) => !d.healthy)
        .forEach((d) => {
          console.log(`  ❌ ${d.endpoint} (${d.path})`);
          if (d.error) console.log(`     Error: ${d.error}`);
        });
    }

    console.log('\n');
  }
}

// ==================== CLI ====================
if (require.main === module) {
  const apiBase =
    process.argv[2] || 'https://api.circulamarket.com/api/v1';

  const validator = new EndpointValidator(apiBase);
  validator.validateAll().then((report) => {
    validator.printReport(report);

    if (process.argv.includes('--json')) {
      console.log(JSON.stringify(report, null, 2));
    }

    process.exit(report.summary.failed === 0 ? 0 : 1);
  });
}

module.exports = EndpointValidator;
