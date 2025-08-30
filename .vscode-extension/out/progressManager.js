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
exports.AnalysisProgress = exports.ProgressManager = void 0;
const vscode = __importStar(require("vscode"));
class ProgressManager {
    async withProgress(options, task) {
        const location = options.location || vscode.ProgressLocation.Notification;
        return new Promise((resolve, reject) => {
            vscode.window.withProgress({
                location,
                title: options.title,
                cancellable: options.cancellable || false
            }, async (progress) => {
                try {
                    this.currentProgress = progress;
                    this.currentProgressResolve = resolve;
                    this.currentProgressReject = reject;
                    if (options.message) {
                        progress.report({ message: options.message });
                    }
                    const result = await task(progress);
                    resolve(result);
                }
                catch (error) {
                    reject(error);
                }
                finally {
                    this.currentProgress = undefined;
                    this.currentProgressResolve = undefined;
                    this.currentProgressReject = undefined;
                }
            });
        });
    }
    report(message, increment) {
        if (this.currentProgress) {
            this.currentProgress.report({ message, increment });
        }
    }
    updateMessage(message) {
        if (this.currentProgress) {
            this.currentProgress.report({ message });
        }
    }
    updateIncrement(increment) {
        if (this.currentProgress) {
            this.currentProgress.report({ increment });
        }
    }
    isActive() {
        return this.currentProgress !== undefined;
    }
    cancel() {
        if (this.currentProgressReject) {
            this.currentProgressReject(new Error('Operation cancelled by user'));
        }
    }
}
exports.ProgressManager = ProgressManager;
class AnalysisProgress {
    constructor(progressManager, totalSteps = 1) {
        this.progressManager = progressManager;
        this.totalSteps = totalSteps;
        this.currentStep = 0;
    }
    startAnalysis(title) {
        this.currentStep = 0;
        this.progressManager.report(`Starting analysis: ${title}`);
    }
    stepAnalysis(stepName, increment = 1) {
        this.currentStep += increment;
        const progress = (this.currentStep / this.totalSteps) * 100;
        this.progressManager.report(`Step ${this.currentStep}/${this.totalSteps}: ${stepName}`, progress);
    }
    updateMessage(message) {
        this.progressManager.updateMessage(message);
    }
    completeAnalysis() {
        this.progressManager.report('Analysis complete', 100);
    }
    setTotalSteps(steps) {
        this.totalSteps = steps;
    }
}
exports.AnalysisProgress = AnalysisProgress;
//# sourceMappingURL=progressManager.js.map