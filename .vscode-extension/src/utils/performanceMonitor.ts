import * as vscode from 'vscode';

export interface PerformanceMetric {
    operation: string;
    duration: number;
    memoryUsage: number;
    timestamp: number;
    context?: string;
}

export interface PerformanceReport {
    operation: string;
    totalCalls: number;
    averageDuration: number;
    minDuration: number;
    maxDuration: number;
    totalDuration: number;
    averageMemoryUsage: number;
    memoryPeak: number;
    lastCall: number;
    successRate: number;
    errorCount: number;
}

export class PerformanceMonitor {
    private static instance: PerformanceMonitor;
    private metrics: Map<string, PerformanceMetric[]> = new Map();
    private operationCounts: Map<string, number> = new Map();
    private errorCounts: Map<string, number> = new Map();
    private enabled: boolean = true;
    private maxMetricsPerOperation: number = 1000;
    private reportInterval: NodeJS.Timeout | null = null;
    private listeners: vscode.EventEmitter<PerformanceReport[]> = new vscode.EventEmitter();

    private constructor() {
        this.startPeriodicReporting();
    }

    static getInstance(): PerformanceMonitor {
        if (!PerformanceMonitor.instance) {
            PerformanceMonitor.instance = new PerformanceMonitor();
        }
        return PerformanceMonitor.instance;
    }

    get onPerformanceReport(): vscode.Event<PerformanceReport[]> {
        return this.listeners.event;
    }

    /**
     * Measure performance of an operation
     */
    async measurePerformance<T>(
        operation: string,
        fn: () => T | Promise<T>,
        context?: string
    ): Promise<T> {
        if (!this.enabled) {
            return await fn();
        }

        const startTime = performance.now();
        const startMemory = process.memoryUsage();
        let success = true;
        let result: T;

        try {
            result = await fn();
        } catch (error) {
            success = false;
            this.recordError(operation);
            throw error;
        } finally {
            const endTime = performance.now();
            const endMemory = process.memoryUsage();
            
            const metric: PerformanceMetric = {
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
    measurePerformanceSync<T>(
        operation: string,
        fn: () => T,
        context?: string
    ): T {
        if (!this.enabled) {
            return fn();
        }

        const startTime = performance.now();
        const startMemory = process.memoryUsage();
        let success = true;
        let result: T;

        try {
            result = fn();
        } catch (error) {
            success = false;
            this.recordError(operation);
            throw error;
        } finally {
            const endTime = performance.now();
            const endMemory = process.memoryUsage();
            
            const metric: PerformanceMetric = {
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
    recordMetric(metric: PerformanceMetric): void {
        if (!this.enabled) return;

        const operation = metric.operation;
        if (!this.metrics.has(operation)) {
            this.metrics.set(operation, []);
        }

        const operationMetrics = this.metrics.get(operation)!;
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
    private recordError(operation: string): void {
        const currentCount = this.errorCounts.get(operation) || 0;
        this.errorCounts.set(operation, currentCount + 1);
    }

    /**
     * Get performance report for a specific operation
     */
    getOperationReport(operation: string): PerformanceReport | null {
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
    getAllReports(): PerformanceReport[] {
        const reports: PerformanceReport[] = [];
        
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
    getSummary(): {
        totalOperations: number;
        totalCalls: number;
        averageDuration: number;
        totalMemoryUsage: number;
        successRate: number;
    } {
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
    clearData(): void {
        this.metrics.clear();
        this.operationCounts.clear();
        this.errorCounts.clear();
    }

    /**
     * Enable or disable performance monitoring
     */
    setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    /**
     * Check if performance monitoring is enabled
     */
    isEnabled(): boolean {
        return this.enabled;
    }

    /**
     * Set maximum metrics per operation
     */
    setMaxMetricsPerOperation(max: number): void {
        this.maxMetricsPerOperation = max;
    }

    /**
     * Start periodic performance reporting
     */
    private startPeriodicReporting(): void {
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
    stopPeriodicReporting(): void {
        if (this.reportInterval) {
            clearInterval(this.reportInterval);
            this.reportInterval = null;
        }
    }

    /**
     * Export performance data as JSON
     */
    exportData(): string {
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
    importData(jsonData: string): void {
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
                    this.metrics.set(operation, metrics as PerformanceMetric[]);
                }
            }
        } catch (error) {
            console.error('Failed to import performance data:', error);
        }
    }

    /**
     * Get performance alerts for operations that exceed thresholds
     */
    getPerformanceAlerts(): Array<{
        operation: string;
        type: 'duration' | 'memory' | 'error_rate';
        message: string;
        severity: 'warning' | 'critical';
    }> {
        const alerts: Array<{
            operation: string;
            type: 'duration' | 'memory' | 'error_rate';
            message: string;
            severity: 'warning' | 'critical';
        }> = [];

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
    dispose(): void {
        this.stopPeriodicReporting();
        this.listeners.dispose();
        this.clearData();
    }
}

/**
 * Performance decorator for methods
 */
export function measurePerformance(operation?: string) {
    return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
        const method = descriptor.value;
        const monitor = PerformanceMonitor.getInstance();

        descriptor.value = async function (...args: any[]) {
            const opName = operation || `${target.constructor.name}.${propertyName}`;
            return await monitor.measurePerformance(opName, () => method.apply(this, args));
        };
    };
}

/**
 * Performance decorator for synchronous methods
 */
export function measurePerformanceSync(operation?: string) {
    return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
        const method = descriptor.value;
        const monitor = PerformanceMonitor.getInstance();

        descriptor.value = function (...args: any[]) {
            const opName = operation || `${target.constructor.name}.${propertyName}`;
            return monitor.measurePerformanceSync(opName, () => method.apply(this, args));
        };
    };
}
