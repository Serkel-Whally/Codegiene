"""
Codegiene Scanner

Main scanning engine that orchestrates multiple analyzers and provides
a unified interface for code analysis.
"""

import os
import time
from pathlib import Path
from typing import List, Dict, Any, Optional
from .analyzers import PylintAnalyzer, BanditAnalyzer, SemgrepAnalyzer, ComplexityAnalyzer
from .models import Issue, AnalysisResult
from .config import CodegieneConfig


class CodegieneScanner:
    """Main scanning engine for Codegiene AI."""
    
    def __init__(self, config: Optional[CodegieneConfig] = None):
        self.config = config or CodegieneConfig()
        self.analyzers = [PylintAnalyzer(), BanditAnalyzer(), SemgrepAnalyzer(), ComplexityAnalyzer()]
        
        # Filter analyzers based on configuration
        if self.config:
            self.analyzers = [
                analyzer for analyzer in self.analyzers
                if self.config.is_analyzer_enabled(analyzer.get_name())
            ]
    
    def scan_path(self, path: str) -> AnalysisResult:
        """Scan a file or directory for code hygiene issues."""
        start_time = time.time()
        path_obj = Path(path)
        
        if not path_obj.exists():
            error_issue = Issue(
                message=f"Path does not exist: {path}",
                file_path=path,
                line=0,
                column=0,
                code="PATH_NOT_FOUND",
                analyzer="scanner"
            )
            return AnalysisResult(
                path=path,
                total_issues=1,
                issues=[error_issue],
                analyzers_used=[],
                analyzers_available=self.get_available_analyzers(),
                duration_seconds=time.time() - start_time,
                files_analyzed=0
            )
        
        if path_obj.is_file():
            issues = self._scan_file(path_obj)
            files_analyzed = 1
        elif path_obj.is_dir():
            issues = self._scan_directory(path_obj)
            files_analyzed = self._count_code_files(path_obj)
        else:
            error_issue = Issue(
                message=f"Path is neither a file nor directory: {path}",
                file_path=path,
                line=0,
                column=0,
                code="INVALID_PATH",
                analyzer="scanner"
            )
            return AnalysisResult(
                path=path,
                total_issues=1,
                issues=[error_issue],
                analyzers_used=[],
                analyzers_available=self.get_available_analyzers(),
                duration_seconds=time.time() - start_time,
                files_analyzed=0
            )
        
        duration = time.time() - start_time
        
        return AnalysisResult(
            path=path,
            total_issues=len(issues),
            issues=issues,
            analyzers_used=self.get_available_analyzers(),
            analyzers_available=self.get_available_analyzers(),
            duration_seconds=duration,
            files_analyzed=files_analyzed
        )
    
    def _scan_file(self, file_path: Path) -> List[Issue]:
        """Scan a single file using appropriate analyzers."""
        all_issues = []
        
        for analyzer in self.analyzers:
            if analyzer.can_analyze(file_path):
                try:
                    issues = analyzer.analyze(file_path)
                    all_issues.extend(issues)
                except Exception as e:
                    all_issues.append(Issue(
                        message=f"Analyzer {analyzer.get_name()} failed: {str(e)}",
                        file_path=str(file_path),
                        line=0,
                        column=0,
                        code="ANALYZER_ERROR",
                        analyzer="scanner"
                    ))
        
        return all_issues
    
    def _scan_directory(self, dir_path: Path) -> List[Issue]:
        """Scan a directory recursively for code files."""
        all_issues = []
        
        # Common code file extensions
        code_extensions = {
            '.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp', '.c', '.h',
            '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala'
        }
        
        for file_path in dir_path.rglob('*'):
            if file_path.is_file() and file_path.suffix.lower() in code_extensions:
                # Skip common directories that shouldn't be analyzed
                if any(part.startswith('.') for part in file_path.parts):
                    continue
                if any(part in {'node_modules', '__pycache__', '.git', 'venv', 'env'} for part in file_path.parts):
                    continue
                
                try:
                    issues = self._scan_file(file_path)
                    all_issues.extend(issues)
                except Exception as e:
                    all_issues.append(Issue(
                        message=f"Failed to scan file {file_path}: {str(e)}",
                        file_path=str(file_path),
                        line=0,
                        column=0,
                        code="SCAN_ERROR",
                        analyzer="scanner"
                    ))
        
        return all_issues
    
    def _count_code_files(self, dir_path: Path) -> int:
        """Count the number of code files in a directory."""
        count = 0
        
        for file_path in dir_path.rglob('*'):
            if file_path.is_file() and self._should_analyze_file(file_path):
                count += 1
        
        return count
    
    def _should_analyze_file(self, file_path: Path) -> bool:
        """Check if a file should be analyzed based on configuration."""
        if self.config:
            return self.config.should_analyze_file(file_path)
        
        # Fallback to default filtering
        code_extensions = {
            '.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp', '.c', '.h',
            '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala'
        }
        
        if file_path.suffix.lower() not in code_extensions:
            return False
        
        # Skip common directories that shouldn't be analyzed
        if any(part.startswith('.') for part in file_path.parts):
            return False
        if any(part in {'node_modules', '__pycache__', '.git', 'venv', 'env'} for part in file_path.parts):
            return False
        
        return True
    
    def get_available_analyzers(self) -> List[str]:
        """Get list of available analyzer names."""
        return [analyzer.get_name() for analyzer in self.analyzers if analyzer.is_available()]
    
    def get_analyzer_info(self) -> List[Dict[str, str]]:
        """Get information about all analyzers."""
        return [
            {
                "name": analyzer.get_name(),
                "description": analyzer.get_description(),
                "available": analyzer.is_available()
            }
            for analyzer in self.analyzers
        ]
