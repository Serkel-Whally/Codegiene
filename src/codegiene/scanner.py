"""
Codegiene Scanner

Main scanning engine that orchestrates multiple analyzers and provides
a unified interface for code analysis.
"""

import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from .analyzers import PylintAnalyzer


class CodegieneScanner:
    """Main scanning engine for Codegiene AI."""
    
    def __init__(self):
        self.analyzers = [PylintAnalyzer()]
    
    def scan_path(self, path: str) -> List[Dict[str, Any]]:
        """Scan a file or directory for code hygiene issues."""
        path_obj = Path(path)
        
        if not path_obj.exists():
            return [{
                "type": "error",
                "severity": "high",
                "message": f"Path does not exist: {path}",
                "file": path,
                "line": 0,
                "column": 0,
                "code": "PATH_NOT_FOUND"
            }]
        
        if path_obj.is_file():
            return self._scan_file(path_obj)
        elif path_obj.is_dir():
            return self._scan_directory(path_obj)
        else:
            return [{
                "type": "error",
                "severity": "high",
                "message": f"Path is neither a file nor directory: {path}",
                "file": path,
                "line": 0,
                "column": 0,
                "code": "INVALID_PATH"
            }]
    
    def _scan_file(self, file_path: Path) -> List[Dict[str, Any]]:
        """Scan a single file using appropriate analyzers."""
        all_issues = []
        
        for analyzer in self.analyzers:
            if analyzer.can_analyze(file_path):
                try:
                    issues = analyzer.analyze(file_path)
                    all_issues.extend(issues)
                except Exception as e:
                    all_issues.append({
                        "type": "error",
                        "severity": "high",
                        "message": f"Analyzer {analyzer.get_name()} failed: {str(e)}",
                        "file": str(file_path),
                        "line": 0,
                        "column": 0,
                        "code": "ANALYZER_ERROR"
                    })
        
        return all_issues
    
    def _scan_directory(self, dir_path: Path) -> List[Dict[str, Any]]:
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
                    all_issues.append({
                        "type": "error",
                        "severity": "high",
                        "message": f"Failed to scan file {file_path}: {str(e)}",
                        "file": str(file_path),
                        "line": 0,
                        "column": 0,
                        "code": "SCAN_ERROR"
                    })
        
        return all_issues
    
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
