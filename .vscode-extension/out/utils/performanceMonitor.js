"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.measurePerformanceSync = exports.measurePerformance = exports.PerformanceMonitor = void 0;
const vscode = __importStar(require("vscode"));
class PerformanceMonitor {
    constructor() {
        this.metrics = new Map();
        this.operationCounts = new Map();
        this.errorCounts = new Map();
        this.enabled = true;
        this.maxMetricsPerOperation = 1000;
        this.reportInterval = null;
        this.listeners = new vscode.EventEmitter();
        this.startPeriodicReporting();
    }
    static getInstance() {
        if (!PerformanceMonitor.instance) {
            PerformanceMonitor.instance = new PerformanceMonitor();
        }
        return PerformanceMonitor.instance;
    }
    get onPerformanceReport() {
        return this.listeners.event;
    }
    /**
     * Measure performance of an operation
     */
    async measurePerformance(operation, fn, context) {
        if (!this.enabled) {
            return await fn();
        }
        const startTime = performance.now();
        const startMemory = process.memoryUsage();
        let success = true;
        let result;
        try {
            result = await fn();
        }
        catch (error) {
            success = false;
            this.recordError(operation);
            throw error;
        }
        finally {
            const endTime = performance.now();
            const endMemory = process.memoryUsage();
            const metric = {
                operation,
                duration: endTime - startTime,
                memoryUsage: endMemory.heapUsed - startMemory.heapUsed,
                timestamp: Date.now(),
                context
            };
            this.recordMetric(metric);
        }
        return result;
    }
    /**
     * Measure performance of a synchronous operation
     */
    measurePerformanceSync(operation, fn, context) {
        if (!this.enabled) {
            return fn();
        }
        const startTime = performance.now();
        const startMemory = process.memoryUsage();
        let success = true;
        let result;
        try {
            result = fn();
        }
        catch (error) {
            success = false;
            this.recordError(operation);
            throw error;
        }
        finally {
            const endTime = performance.now();
            const endMemory = process.memoryUsage();
            const metric = {
                operation,
                duration: endTime - startTime,
                memoryUsage: endMemory.heapUsed - startMemory.heapUsed,
                timestamp: Date.now(),
                context
            };
            this.recordMetric(metric);
        }
        return result;
    }
    /**
     * Record a performance metric manually
     */
    recordMetric(metric) {
        if (!this.enabled)
            return;
        const operation = metric.operation;
        if (!this.metrics.has(operation)) {
            this.metrics.set(operation, []);
        }
        const operationMetrics = this.metrics.get(operation);
        operationMetrics.push(metric);
        // Limit the number of metrics per operation
        if (operationMetrics.length > this.maxMetricsPerOperation) {
            operationMetrics.splice(0, operationMetrics.length - this.maxMetricsPerOperation);
        }
        // Update operation count
        const currentCount = this.operationCounts.get(operation) || 0;
        this.operationCounts.set(operation, currentCount + 1);
    }
    /**
     * Record an error for an operation
     */
    recordError(operation) {
        const currentCount = this.errorCounts.get(operation) || 0;
        this.errorCounts.set(operation, currentCount + 1);
    }
    /**
     * Get performance report for a specific operation
     */
    getOperationReport(operation) {
        const metrics = this.metrics.get(operation);
        if (!metrics || metrics.length === 0) {
            return null;
        }
        const totalCalls = this.operationCounts.get(operation) || 0;
        const errorCount = this.errorCounts.get(operation) || 0;
        const successCount = totalCalls - errorCount;
        const successRate = totalCalls > 0 ? (successCount / totalCalls) * 100 : 100;
        const durations = metrics.map(m => m.duration);
        const memoryUsages = metrics.map(m => m.memoryUsage);
        return {
            operation,
            totalCalls,
            averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
            minDuration: Math.min(...durations),
            maxDuration: Math.max(...durations),
            totalDuration: durations.reduce((a, b) => a + b, 0),
            averageMemoryUsage: memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length,
            memoryPeak: Math.max(...memoryUsages),
            lastCall: metrics[metrics.length - 1].timestamp,
            successRate,
            errorCount
        };
    }
    /**
     * Get performance report for all operations
     */
    getAllReports() {
        const reports = [];
        for (const operation of this.metrics.keys()) {
            const report = this.getOperationReport(operation);
            if (report) {
                reports.push(report);
            }
        }
        return reports.sort((a, b) => b.totalCalls - a.totalCalls);
    }
    /**
     * Get summary statistics
     */
    getSummary() {
        const reports = this.getAllReports();
        if (reports.length === 0) {
            return {
                totalOperations: 0,
                totalCalls: 0,
                averageDuration: 0,
                totalMemoryUsage: 0,
                successRate: 100
            };
        }
        const totalCalls = reports.reduce((sum, r) => sum + r.totalCalls, 0);
        const totalErrors = reports.reduce((sum, r) => sum + r.errorCount, 0);
        const totalDuration = reports.reduce((sum, r) => sum + r.totalDuration, 0);
        const totalMemoryUsage = reports.reduce((sum, r) => sum + (r.averageMemoryUsage * r.totalCalls), 0);
        return {
            totalOperations: reports.length,
            totalCalls,
            averageDuration: totalDuration / totalCalls,
            totalMemoryUsage,
            successRate: totalCalls > 0 ? ((totalCalls - totalErrors) / totalCalls) * 100 : 100
        };
    }
    /**
     * Clear all performance data
     */
    clearData() {
        this.metrics.clear();
        this.operationCounts.clear();
        this.errorCounts.clear();
    }
    /**
     * Enable or disable performance monitoring
     */
    setEnabled(enabled) {
        this.enabled = enabled;
    }
    /**
     * Check if performance monitoring is enabled
     */
    isEnabled() {
        return this.enabled;
    }
    /**
     * Set maximum metrics per operation
     */
    setMaxMetricsPerOperation(max) {
        this.maxMetricsPerOperation = max;
    }
    /**
     * Start periodic performance reporting
     */
    startPeriodicReporting() {
        // Report every 5 minutes
        this.reportInterval = setInterval(() => {
            const reports = this.getAllReports();
            if (reports.length > 0) {
                this.listeners.fire(reports);
            }
        }, 5 * 60 * 1000);
    }
    /**
     * Stop periodic performance reporting
     */
    stopPeriodicReporting() {
        if (this.reportInterval) {
            clearInterval(this.reportInterval);
            this.reportInterval = null;
        }
    }
    /**
     * Export performance data as JSON
     */
    exportData() {
        const data = {
            timestamp: Date.now(),
            summary: this.getSummary(),
            operations: this.getAllReports(),
            rawMetrics: Object.fromEntries(this.metrics)
        };
        return JSON.stringify(data, null, 2);
    }
    /**
     * Import performance data from JSON
     */
    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (data.operations) {
                // Import operation reports
                for (const report of data.operations) {
                    this.operationCounts.set(report.operation, report.totalCalls);
                    this.errorCounts.set(report.operation, report.errorCount);
                }
            }
            if (data.rawMetrics) {
                // Import raw metrics
                for (const [operation, metrics] of Object.entries(data.rawMetrics)) {
                    this.metrics.set(operation, metrics);
                }
            }
        }
        catch (error) {
            console.error('Failed to import performance data:', error);
        }
    }
    /**
     * Get performance alerts for operations that exceed thresholds
     */
    getPerformanceAlerts() {
        const alerts = [];
        const reports = this.getAllReports();
        for (const report of reports) {
            // Duration alerts
            if (report.averageDuration > 1000) {
                alerts.push({
                    operation: report.operation,
                    type: 'duration',
                    message: `Operation ${report.operation} is slow: ${report.averageDuration.toFixed(2)}ms average`,
                    severity: report.averageDuration > 2000 ? 'critical' : 'warning'
                });
            }
            // Memory alerts
            if (report.memoryPeak > 100 * 1024 * 1024) { // 100MB
                alerts.push({
                    operation: report.operation,
                    type: 'memory',
                    message: `Operation ${report.operation} uses high memory: ${(report.memoryPeak / 1024 / 1024).toFixed(2)}MB peak`,
                    severity: report.memoryPeak > 200 * 1024 * 1024 ? 'critical' : 'warning'
                });
            }
            // Error rate alerts
            if (report.successRate < 95) {
                alerts.push({
                    operation: report.operation,
                    type: 'error_rate',
                    message: `Operation ${report.operation} has high error rate: ${(100 - report.successRate).toFixed(1)}% errors`,
                    severity: report.successRate < 90 ? 'critical' : 'warning'
                });
            }
        }
        return alerts;
    }
    /**
     * Dispose of the performance monitor
     */
    dispose() {
        this.stopPeriodicReporting();
        this.listeners.dispose();
        this.clearData();
    }
}
exports.PerformanceMonitor = PerformanceMonitor;
/**
 * Performance decorator for methods
 */
function measurePerformance(operation) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        const monitor = PerformanceMonitor.getInstance();
        descriptor.value = async function (...args) {
            const opName = operation || `${target.constructor.name}.${propertyName}`;
            return await monitor.measurePerformance(opName, () => method.apply(this, args));
        };
    };
}
exports.measurePerformance = measurePerformance;
/**
 * Performance decorator for synchronous methods
 */
function measurePerformanceSync(operation) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        const monitor = PerformanceMonitor.getInstance();
        descriptor.value = function (...args) {
            const opName = operation || `${target.constructor.name}.${propertyName}`;
            return monitor.measurePerformanceSync(opName, () => method.apply(this, args));
        };
    };
}
exports.measurePerformanceSync = measurePerformanceSync;
//# sourceMappingURL=performanceMonitor.js.map