#!/usr/bin/env node

/**
 * 📦 SYNC MANAGER - Sincroniza web con bot automáticamente
 * 
 * Propósito:
 * - Detectar cambios en config.js
 * - Sincronizar IDs de restaurantes/categorías
 * - Detectar inconsistencias
 * - Auto-corregir configuración
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SyncManager {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.configFile = path.join(this.projectRoot, 'config.js');
    this.stateFile = path.join(this.projectRoot, '.sync-state.json');
  }

  /**
   * 📋 Obtiene el estado actual de la configuración
   */
  getCurrentState() {
    try {
      const config = fs.readFileSync(this.configFile, 'utf-8');
      
      return {
        timestamp: new Date().toISOString(),
        configHash: this.hash(config),
        configSize: config.length,
        hasApiBaseUrl: config.includes('apiBaseUrl'),
        hasChatApiBaseUrl: config.includes('chatApiBaseUrl'),
      };
    } catch (error) {
      console.error('Error reading config:', error.message);
      return null;
    }
  }

  /**
   * 🔄 Detecta cambios comparando con estado anterior
   */
  detectChanges() {
    const currentState = this.getCurrentState();
    
    if (!currentState) {
      return { changed: false, reason: 'Could not read current state' };
    }

    let previousState = {};
    if (fs.existsSync(this.stateFile)) {
      try {
        previousState = JSON.parse(fs.readFileSync(this.stateFile, 'utf-8'));
      } catch (error) {
        console.warn('Could not read previous state:', error.message);
      }
    }

    const changed = currentState.configHash !== previousState.configHash;
    
    const changes = {
      changed,
      previous: previousState,
      current: currentState,
      timestamp: new Date().toISOString(),
    };

    if (changed) {
      fs.writeFileSync(this.stateFile, JSON.stringify(currentState, null, 2));
    }

    return changes;
  }

  /**
   * 🔗 Verifica consistencia entre archivos
   */
  verifyConsistency() {
    const issues = [];

    try {
      // Leer config.js
      const configContent = fs.readFileSync(this.configFile, 'utf-8');

      // Buscar URLs de API
      const apiBaseMatch = configContent.match(/apiBaseUrl\s*[:=]\s*['"]([^'"]+)['"]/);
      const chatApiMatch = configContent.match(/chatApiBaseUrl\s*[:=]\s*['"]([^'"]+)['"]/);

      if (!apiBaseMatch) {
        issues.push({
          type: 'MISSING',
          file: 'config.js',
          field: 'apiBaseUrl',
          severity: 'HIGH',
        });
      }

      if (!chatApiMatch) {
        issues.push({
          type: 'MISSING',
          file: 'config.js',
          field: 'chatApiBaseUrl',
          severity: 'HIGH',
        });
      }

      // Validar URLs
      if (apiBaseMatch && !this.isValidUrl(apiBaseMatch[1])) {
        issues.push({
          type: 'INVALID_URL',
          file: 'config.js',
          field: 'apiBaseUrl',
          value: apiBaseMatch[1],
          severity: 'HIGH',
        });
      }

      // Verificar archivos HTML críticos
      const criticalFiles = ['index.html', 'app.js', 'config.js'];
      for (const file of criticalFiles) {
        const filePath = path.join(this.projectRoot, file);
        if (!fs.existsSync(filePath)) {
          issues.push({
            type: 'MISSING_FILE',
            file,
            severity: 'CRITICAL',
          });
        }
      }

      // Verificar que funciones críticas existen en app.js
      const appContent = fs.readFileSync(
        path.join(this.projectRoot, 'app.js'),
        'utf-8'
      );
      const requiredFunctions = ['loadCatalog', 'renderRestaurants'];
      for (const func of requiredFunctions) {
        if (!appContent.includes(`${func}(`)) {
          issues.push({
            type: 'MISSING_FUNCTION',
            file: 'app.js',
            function: func,
            severity: 'HIGH',
          });
        }
      }
    } catch (error) {
      issues.push({
        type: 'ERROR',
        message: error.message,
        severity: 'HIGH',
      });
    }

    return {
      consistent: issues.length === 0,
      issues,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 🔧 Auto-corrige configuración
   */
  autoFix() {
    const report = {
      fixes_applied: [],
      fixes_failed: [],
      timestamp: new Date().toISOString(),
    };

    const consistency = this.verifyConsistency();

    // Una URL inválida requiere confirmar manualmente el servidor correcto.
    for (const issue of consistency.issues) {
      if (issue.type === 'INVALID_URL') {
        report.fixes_failed.push({
          type: 'INVALID_URL_REQUIRES_MANUAL_REVIEW',
          file: 'config.js',
          field: issue.field,
        });
      }
    }

    return report;
  }

  /**
   * 📊 Genera reporte de sincronización
   */
  generateReport() {
    return {
      timestamp: new Date().toISOString(),
      state: this.getCurrentState(),
      changes: this.detectChanges(),
      consistency: this.verifyConsistency(),
      autoFix: this.autoFix(),
    };
  }

  /**
   * 🔐 Calcula hash de contenido
   */
  hash(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * ✅ Valida URL
   */
  isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch (error) {
      return false;
    }
  }
}

// ==================== CLI ====================
if (require.main === module) {
  const command = process.argv[2];
  const manager = new SyncManager();

  switch (command) {
    case 'check':
      const report = manager.generateReport();
      console.log(JSON.stringify(report, null, 2));
      process.exit(report.consistency.consistent ? 0 : 1);
      break;

    case 'sync':
      const changes = manager.detectChanges();
      console.log('Sync Status:', changes);
      break;

    case 'verify':
      const consistency = manager.verifyConsistency();
      console.log('Verification Results:', consistency);
      process.exit(consistency.consistent ? 0 : 1);
      break;

    case 'autofix':
      const fixes = manager.autoFix();
      console.log('Auto-fix Results:', JSON.stringify(fixes, null, 2));
      if (fixes.fixes_failed.length > 0) process.exitCode = 1;
      break;

    default:
      console.log(`
Usage: node sync-manager.js [command]

Commands:
  check    - Check current sync state
  sync     - Detect changes
  verify   - Verify consistency
  autofix  - Apply automatic fixes
      `);
  }
}

module.exports = SyncManager;
