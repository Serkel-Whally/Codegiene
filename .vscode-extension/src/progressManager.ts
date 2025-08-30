import * as vscode from 'vscode';

export interface ProgressOptions {
    title: string;
    message?: string;
    cancellable?: boolean;
    location?: vscode.ProgressLocation;
}

export class ProgressManager {
    private currentProgress: vscode.Progress<{ message?: string; increment?: number }> | undefined;
    private currentProgressResolve: (() => void) | undefined;
    private currentProgressReject: ((reason?: any) => void) | undefined;

    async withProgress<T>(
        options: ProgressOptions,
        task: (progress: vscode.Progress<{ message?: string; increment?: number }>) => Promise<T>
    ): Promise<T> {
        const location = options.location || vscode.ProgressLocation.Notification;
        
        return new Promise<T>((resolve, reject) => {
            vscode.window.withProgress(
                {
                    location,
                    title: options.title,
                    cancellable: options.cancellable || false
                },
                async (progress) => {
                    try {
                        this.currentProgress = progress;
                        this.currentProgressResolve = resolve;
                        this.currentProgressReject = reject;
                        
                        if (options.message) {
                            progress.report({ message: options.message });
                        }
                        
                        const result = await task(progress);
                        resolve(result);
                    } catch (error) {
                        reject(error);
                    } finally {
                        this.currentProgress = undefined;
                        this.currentProgressResolve = undefined;
                        this.currentProgressReject = undefined;
                    }
                }
            );
        });
    }

    report(message: string, increment?: number): void {
        if (this.currentProgress) {
            this.currentProgress.report({ message, increment });
        }
    }

    updateMessage(message: string): void {
        if (this.currentProgress) {
            this.currentProgress.report({ message });
        }
    }

    updateIncrement(increment: number): void {
        if (this.currentProgress) {
            this.currentProgress.report({ increment });
        }
    }

    isActive(): boolean {
        return this.currentProgress !== undefined;
    }

    cancel(): void {
        if (this.currentProgressReject) {
            this.currentProgressReject(new Error('Operation cancelled by user'));
        }
    }
}

export class AnalysisProgress {
    private progressManager: ProgressManager;
    private totalSteps: number;
    private currentStep: number;

    constructor(progressManager: ProgressManager, totalSteps: number = 1) {
        this.progressManager = progressManager;
        this.totalSteps = totalSteps;
        this.currentStep = 0;
    }

    startAnalysis(title: string): void {
        this.currentStep = 0;
        this.progressManager.report(`Starting analysis: ${title}`);
    }

    stepAnalysis(stepName: string, increment: number = 1): void {
        this.currentStep += increment;
        const progress = (this.currentStep / this.totalSteps) * 100;
        this.progressManager.report(
            `Step ${this.currentStep}/${this.totalSteps}: ${stepName}`,
            progress
        );
    }

    updateMessage(message: string): void {
        this.progressManager.updateMessage(message);
    }

    completeAnalysis(): void {
        this.progressManager.report('Analysis complete', 100);
    }

    setTotalSteps(steps: number): void {
        this.totalSteps = steps;
    }
}
