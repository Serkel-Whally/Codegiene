"""
Pylint Analyzer

Integrates with Pylint to analyze Python code for style and quality issues.
"""

import subprocess
import json
import sys
from pathlib import Path
from typing import List, Dict, Any
from .base import BaseAnalyzer
from ..models import Issue, IssueType, Severity


class PylintAnalyzer(BaseAnalyzer):
    """Pylint-based Python code analyzer."""
    
    def __init__(self):
        super().__init__(
            name="pylint",
            description="Python code analysis using Pylint"
        )
    
    def can_analyze(self, file_path: Path) -> bool:
        """Check if this analyzer can analyze the given file."""
        return file_path.suffix.lower() == '.py'
    
    def is_available(self) -> bool:
        """Check if Pylint is available on the system."""
        try:
            result = subprocess.run(
                ["python", "-m", "pylint", "--version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
            return False
    
    def analyze(self, file_path: Path) -> List[Issue]:
        """Analyze the given Python file using Pylint."""
        if not self.is_available():
            return []
        
        if not self.can_analyze(file_path):
            return []
        
        try:
            # Run Pylint with JSON output format
            result = subprocess.run(
                [
                    "python", "-m", "pylint",
                    "--output-format=json",
                    "--score=no",
                    str(file_path)
                ],
                capture_output=True,
                text=True,
                timeout=60,
                cwd=file_path.parent
            )
            
            if result.returncode == 0:
                # Pylint succeeded with no issues
                return []
            
            # Parse JSON output
            try:
                issues = json.loads(result.stdout)
                return self._parse_pylint_output(issues, file_path)
            except json.JSONDecodeError:
                # Fallback to parsing text output if JSON fails
                return self._parse_pylint_text_output(result.stdout, file_path)
                
        except subprocess.TimeoutExpired:
            return [Issue(
                message="Pylint analysis timed out",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="TIMEOUT",
                analyzer="pylint"
            )]
        except Exception as e:
            return [Issue(
                message=f"Pylint analysis failed: {str(e)}",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="ERROR",
                analyzer="pylint"
            )]
    
    def _parse_pylint_output(self, issues: List[Dict], file_path: Path) -> List[Issue]:
        """Parse Pylint JSON output into standardized format."""
        parsed_issues = []
        
        for issue in issues:
            # Map Pylint severity to our format
            severity_map = {
                "convention": Severity.LOW,
                "refactor": Severity.MEDIUM,
                "warning": Severity.MEDIUM,
                "error": Severity.HIGH,
                "fatal": Severity.CRITICAL
            }
            
            # Map Pylint categories to our issue types
            type_map = {
                "convention": IssueType.STYLE,
                "refactor": IssueType.MAINTAINABILITY,
                "warning": IssueType.QUALITY,
                "error": IssueType.ERROR,
                "fatal": IssueType.ERROR
            }
            
            parsed_issues.append(Issue(
                message=issue.get("message", "Unknown issue"),
                file_path=str(file_path),
                line=issue.get("line", 0),
                column=issue.get("column", 0),
                issue_type=type_map.get(issue.get("type", "warning"), IssueType.UNKNOWN),
                severity=severity_map.get(issue.get("type", "warning"), Severity.UNKNOWN),
                code=issue.get("symbol", "UNKNOWN"),
                category=issue.get("category", "unknown"),
                analyzer="pylint"
            ))
        
        return parsed_issues
    
    def _parse_pylint_text_output(self, output: str, file_path: Path) -> List[Issue]:
        """Fallback parser for Pylint text output."""
        # This is a basic fallback - in production, we'd want more robust parsing
        issues = []
        lines = output.strip().split('\n')
        
        for line in lines:
            if ':' in line and file_path.name in line:
                # Basic parsing of pylint text output
                # Format: filename:line:column:message
                parts = line.split(':', 3)
                if len(parts) >= 4:
                    try:
                        line_num = int(parts[1])
                        column_num = int(parts[2])
                        message = parts[3].strip()
                        
                        issues.append(Issue(
                            message=message,
                            file_path=str(file_path),
                            line=line_num,
                            column=column_num,
                            issue_type=IssueType.UNKNOWN,
                            severity=Severity.MEDIUM,  # Default severity
                            code="UNKNOWN",
                            category="unknown",
                            analyzer="pylint"
                        ))
                    except (ValueError, IndexError):
                        continue
        
        return issues
