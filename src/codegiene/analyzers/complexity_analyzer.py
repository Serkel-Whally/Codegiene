"""
Complexity Analyzer

Uses Radon to analyze code complexity and maintainability metrics.
"""

import subprocess
import json
import sys
from pathlib import Path
from typing import List
from .base import BaseAnalyzer
from ..models import Issue, IssueType, Severity


class ComplexityAnalyzer(BaseAnalyzer):
    """Radon-based code complexity analyzer."""
    
    def __init__(self):
        super().__init__(
            name="complexity",
            description="Code complexity analysis using Radon"
        )
    
    def can_analyze(self, file_path: Path) -> bool:
        """Check if this analyzer can analyze the given file."""
        # Radon supports Python files
        return file_path.suffix.lower() == '.py'
    
    def is_available(self) -> bool:
        """Check if Radon is available on the system."""
        try:
            result = subprocess.run(
                ["python", "-m", "radon", "--version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
            return False
    
    def analyze(self, file_path: Path) -> List[Issue]:
        """Analyze the given Python file using Radon."""
        if not self.is_available():
            return []
        
        if not self.can_analyze(file_path):
            return []
        
        try:
            # Run Radon with JSON output format for complexity
            result = subprocess.run(
                [
                    "python", "-m", "radon",
                    "cc",  # cyclomatic complexity
                    "-j",  # JSON output
                    str(file_path)
                ],
                capture_output=True,
                text=True,
                timeout=60,
                cwd=file_path.parent
            )
            
            if result.returncode != 0:
                return []
            
            # Parse JSON output
            try:
                radon_output = json.loads(result.stdout)
                return self._parse_radon_output(radon_output, file_path)
            except json.JSONDecodeError:
                return []
                
        except subprocess.TimeoutExpired:
            return [Issue(
                message="Complexity analysis timed out",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="TIMEOUT",
                analyzer="complexity"
            )]
        except Exception as e:
            return [Issue(
                message=f"Complexity analysis failed: {str(e)}",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="ERROR",
                analyzer="complexity"
            )]
    
    def _parse_radon_output(self, radon_output: dict, file_path: Path) -> List[Issue]:
        """Parse Radon JSON output into standardized format."""
        parsed_issues = []
        
        # Radon output structure: {"filename": {"function_name": [complexity, line_number]}}
        file_data = radon_output.get(str(file_path), {})
        
        for function_name, complexity_data in file_data.items():
            if isinstance(complexity_data, list) and len(complexity_data) >= 2:
                complexity = complexity_data[0]
                line_number = complexity_data[1]
                
                # Determine severity based on complexity thresholds
                if complexity >= 10:
                    severity = Severity.CRITICAL
                    message = f"Function '{function_name}' has very high complexity ({complexity})"
                elif complexity >= 7:
                    severity = Severity.HIGH
                    message = f"Function '{function_name}' has high complexity ({complexity})"
                elif complexity >= 5:
                    severity = Severity.MEDIUM
                    message = f"Function '{function_name}' has moderate complexity ({complexity})"
                else:
                    continue  # Skip low complexity functions
                
                parsed_issues.append(Issue(
                    message=message,
                    file_path=str(file_path),
                    line=line_number,
                    column=0,
                    issue_type=IssueType.MAINTAINABILITY,
                    severity=severity,
                    code=f"CC-{complexity}",
                    category="complexity",
                    analyzer="complexity",
                    suggestion=f"Consider breaking down function '{function_name}' into smaller, simpler functions"
                ))
        
        return parsed_issues
    
    def get_complexity_score(self, file_path: Path) -> float:
        """Get a complexity score for the file (0-100, lower is better)."""
        if not self.is_available() or not self.can_analyze(file_path):
            return 0.0
        
        try:
            # Run Radon to get complexity metrics
            result = subprocess.run(
                [
                    "python", "-m", "radon",
                    "cc",  # cyclomatic complexity
                    "-j",  # JSON output
                    str(file_path)
                ],
                capture_output=True,
                text=True,
                timeout=60,
                cwd=file_path.parent
            )
            
            if result.returncode != 0:
                return 0.0
            
            try:
                radon_output = json.loads(result.stdout)
                file_data = radon_output.get(str(file_path), {})
                
                if not file_data:
                    return 100.0  # No complexity issues
                
                # Calculate average complexity
                total_complexity = 0
                function_count = 0
                
                for function_name, complexity_data in file_data.items():
                    if isinstance(complexity_data, list) and len(complexity_data) >= 2:
                        complexity = complexity_data[0]
                        total_complexity += complexity
                        function_count += 1
                
                if function_count == 0:
                    return 100.0
                
                avg_complexity = total_complexity / function_count
                
                # Convert to 0-100 scale (lower is better)
                # Complexity of 1-3 is ideal (100), 10+ is very bad (0)
                if avg_complexity <= 3:
                    return 100.0
                elif avg_complexity >= 10:
                    return 0.0
                else:
                    # Linear interpolation between 3 (100) and 10 (0)
                    return max(0, 100 - ((avg_complexity - 3) * (100 / 7)))
                    
            except json.JSONDecodeError:
                return 0.0
                
        except Exception:
            return 0.0
