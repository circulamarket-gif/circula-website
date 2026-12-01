#!/usr/bin/env node

/**
 * 🎯 AGENT CLI - Interfaz principal del agente automático
 * 
 * Propósito: Proporcionar un comando único para todas las operaciones
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class AgentCLI {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
  }

  /**
   * 🎬 Ejecuta un comando
   */
  exec(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
      const proc = spawn('node', [path.join(__dirname, command), ...args], {
        cwd: this.projectRoot,
        stdio: 'inherit',
        ...options,
      });

      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Process exited with code ${code}`));
        }
      });

      proc.on('error', reject);
    });
  }

  /**
   * 📊 Muestra el dashboard de estado
   */
  async showDashboard() {
    console.clear();
    console.log('\n' + '='.repeat(70));
    console.log('🤖  CIRCULA WEB - AGENTE AUTOMÁTICO DE MANTENIMIENTO');
    console.log('='.repeat(70));

    const status = this.getStatus();

    console.log('\n📊 ESTADO ACTUAL:');
    console.log(`  Última verificación: ${status.lastCheck || 'Nunca'}`);
    console.log(`  Estado general: ${status.healthy ? '✅ Saludable' : '⚠️ Problemas detectados'}`);
    console.log(`  API principal: ${status.apiHealth ? '✅ Online' : '❌ Offline'}`);
    console.log(`  Bot API: ${status.botHealth ? '✅ Online' : '⚠️ Desconocido'}`);

    console.log('\n📝 OPCIONES DISPONIBLES:');
    console.log('  1. ✅ Ejecutar chequeo inmediato');
    console.log('  2. 🚀 Iniciar monitoreo 24/7');
    console.log('  3. 📊 Ver reportes generados');
    console.log('  4. 🔄 Sincronizar configuración');
    console.log('  5. 🔗 Validar endpoints');
    console.log('  6. 📈 Ver logs');
    console.log('  7. ℹ️  Mostrar ayuda');
    console.log('  8. ❌ Salir');

    console.log('\n' + '='.repeat(70) + '\n');
  }

  /**
   * 📋 Obtiene el estado actual
   */
  getStatus() {
    const logsDir = path.join(this.projectRoot, 'logs');
    const reportsDir = path.join(this.projectRoot, 'reports');

    let lastCheck = 'Nunca';
    let healthy = true;
    let apiHealth = false;
    let botHealth = false;

    // Buscar último reporte
    if (fs.existsSync(reportsDir)) {
      const reports = fs.readdirSync(reportsDir).sort().reverse();
      if (reports.length > 0) {
        const lastReport = path.join(reportsDir, reports[0]);
        try {
          const data = JSON.parse(fs.readFileSync(lastReport, 'utf-8'));
          lastCheck = data.date;
          healthy = data.summary?.api_health && data.summary?.tests_passed;
          apiHealth = data.summary?.api_health;
          botHealth = data.details?.sync_status?.status === 'synchronized';
        } catch (error) {
          // Ignorar errores de lectura
        }
      }
    }

    return { lastCheck, healthy, apiHealth, botHealth };
  }

  /**
   * 📄 Imprime la ayuda
   */
  printHelp() {
    console.log(`
🤖 CIRCULA WEB - AGENTE AUTOMÁTICO

Uso: node agent.js [comando] [opciones]

COMANDOS:

  check          Ejecutar verificación inmediata
                 Ejemplo: node agent.js check

  run            Iniciar monitoreo continuo (cada 6 horas)
                 Ejemplo: node agent.js run

  sync           Sincronizar configuración
                 Ejemplo: node agent.js sync

  validate       Validar todos los endpoints
                 Ejemplo: node agent.js validate

  status         Mostrar estado actual
                 Ejemplo: node agent.js status

  dashboard      Mostrar dashboard interactivo
                 Ejemplo: node agent.js dashboard

  logs           Mostrar logs recientes
                 Ejemplo: node agent.js logs
                 Opciones:
                   --lines=50     Número de líneas a mostrar (default: 20)
                   --tail         Ver logs en tiempo real

  reports        Listar reportes generados
                 Ejemplo: node agent.js reports

  help           Mostrar esta ayuda

EJEMPLOS DE USO:

  # Chequeo rápido
  node agent.js check

  # Iniciar monitoreo en background
  npm run agent:start

  # Ver último reporte
  node agent.js reports

  # Ver logs detallados
  node agent.js logs --lines=100

  # Validar endpoints
  node agent.js validate

VARIABLES DE ENTORNO:

  API_BASE          URL base de la API principal
  CHAT_API_BASE     URL base del API del bot
  NODE_ENV          Ambiente (production/development)
  VERBOSE           Mostrar logs detallados (true/false)
  CHECK_INTERVAL    Intervalo de chequeo en ms (default: 360000 = 6h)

SALIDA DE COMANDOS:

  ✅ El comando se ejecutó correctamente (exit code: 0)
  ❌ El comando falló (exit code: 1)
  ⚠️  Advertencias (mostradas en consola)

Para más información, ver: scripts/README.md
    `);
  }

  /**
   * 📋 Muestra reportes
   */
  showReports() {
    const reportsDir = path.join(this.projectRoot, 'reports');

    if (!fs.existsSync(reportsDir)) {
      console.log('No reports found yet.');
      return;
    }

    const reports = fs.readdirSync(reportsDir).sort().reverse();

    console.log('\n📊 REPORTES GENERADOS:\n');

    reports.forEach((report, index) => {
      const filePath = path.join(reportsDir, report);
      const stats = fs.statSync(filePath);
      const date = new Date(stats.mtime).toLocaleString();

      try {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const status = data.summary.api_health ? '✅' : '⚠️';
        console.log(
          `${index + 1}. ${status} ${report} (${date})`
        );
      } catch (error) {
        console.log(`${index + 1}. ❌ ${report} (${date}) - Error reading file`);
      }
    });

    console.log('');
  }

  /**
   * 📄 Muestra logs
   */
  showLogs(options = {}) {
    const logsDir = path.join(this.projectRoot, 'logs');
    const lines = options.lines || 20;

    if (!fs.existsSync(logsDir)) {
      console.log('No logs found yet.');
      return;
    }

    const logs = fs.readdirSync(logsDir).sort().reverse();

    if (logs.length === 0) {
      console.log('No logs found.');
      return;
    }

    const latestLog = path.join(logsDir, logs[0]);
    const content = fs.readFileSync(latestLog, 'utf-8');
    const logLines = content.trim().split('\n');

    console.log(`\n📋 ÚLTIMAS ${lines} LÍNEAS DE LOGS (${logs[0]}):\n`);

    logLines.slice(-lines).forEach((line) => {
      try {
        const entry = JSON.parse(line);
        const icon =
          entry.level === 'ERROR' ? '❌' :
          entry.level === 'CRITICAL' ? '🔴' :
          entry.level === 'INFO' ? 'ℹ️' :
          '📝';
        console.log(`${icon} [${entry.timestamp}] ${entry.message}`);
      } catch (error) {
        console.log(line);
      }
    });

    console.log('');
  }
}

// ==================== MAIN ====================
async function main() {
  const cli = new AgentCLI();
  const command = process.argv[2];

  try {
    switch (command) {
      case 'check':
        await cli.exec('maintenance.js', ['check']);
        break;

      case 'run':
        await cli.exec('maintenance.js', ['run']);
        break;

      case 'sync':
        await cli.exec('sync-manager.js', ['check']);
        break;

      case 'validate':
        await cli.exec('validate-endpoints.js');
        break;

      case 'status':
        const status = cli.getStatus();
        console.log('\n📊 ESTADO ACTUAL:\n');
        console.log(`  Última verificación: ${status.lastCheck}`);
        console.log(
          `  Estado general: ${status.healthy ? '✅ Saludable' : '⚠️ Con problemas'}`
        );
        console.log(`  API principal: ${status.apiHealth ? '✅ Online' : '❌ Offline'}`);
        console.log(`  Bot API: ${status.botHealth ? '✅ Sincronizado' : '⚠️ Desfasado'}`);
        console.log('');
        break;

      case 'logs':
        const logsArg = process.argv.slice(3);
        const logsOptions = {};
        logsArg.forEach((arg) => {
          if (arg.startsWith('--lines=')) {
            logsOptions.lines = parseInt(arg.split('=')[1]);
          }
        });
        cli.showLogs(logsOptions);
        break;

      case 'reports':
        cli.showReports();
        break;

      case 'dashboard':
        cli.showDashboard();
        break;

      case 'help':
      default:
        cli.printHelp();
        break;
    }
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = AgentCLI;
