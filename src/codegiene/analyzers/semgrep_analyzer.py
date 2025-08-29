"""
Semgrep Analyzer

Integrates with Semgrep to analyze code for security vulnerabilities,
bugs, and code patterns using rule-based detection.
"""

import subprocess
import json
import sys
from pathlib import Path
from typing import List
from .base import BaseAnalyzer
from ..models import Issue, IssueType, Severity


class SemgrepAnalyzer(BaseAnalyzer):
    """Semgrep-based code pattern analyzer."""
    
    def __init__(self):
        super().__init__(
            name="semgrep",
            description="Advanced pattern-based code analysis using Semgrep"
        )
    
    def can_analyze(self, file_path: Path) -> bool:
        """Check if this analyzer can analyze the given file."""
        # Semgrep supports many languages
        supported_extensions = {
            '.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp', '.c', '.h',
            '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala',
            '.yaml', '.yml', '.json', '.xml', '.html', '.css', '.scss'
        }
        return file_path.suffix.lower() in supported_extensions
    
    def is_available(self) -> bool:
        """Check if Semgrep is available on the system."""
        try:
            # Try to find semgrep in the Poetry environment
            import sys
            import os
            from pathlib import Path
            
            # Look for semgrep in common Poetry script locations
            poetry_scripts = [
                Path(sys.executable).parent / "semgrep",  # Executable is already in Scripts
                Path(sys.executable).parent.parent / "Scripts" / "semgrep",
                Path(os.environ.get("VIRTUAL_ENV", "")) / "Scripts" / "semgrep"
            ]
            
            # Try direct semgrep command first
            try:
                result = subprocess.run(
                    ["semgrep", "--version"],
                    capture_output=True,
                    text=True,
                    timeout=10
                )
                if result.returncode == 0:
                    return True
            except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
                pass
            
            # Try Poetry environment paths
            for script_path in poetry_scripts:
                if script_path.exists():
                    try:
                        # On Windows, Python scripts need to be run with python
                        if script_path.suffix == '' or script_path.suffix == '.py':
                            result = subprocess.run(
                                ["python", str(script_path), "--version"],
                                capture_output=True,
                                text=True,
                                timeout=10
                            )
                        else:
                            result = subprocess.run(
                                [str(script_path), "--version"],
                                capture_output=True,
                                text=True,
                                timeout=10
                            )
                        if result.returncode == 0:
                            return True
                    except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
                        continue
            
            return False
            
        except Exception:
            return False
    
    def analyze(self, file_path: Path) -> List[Issue]:
        """Analyze the given file using Semgrep."""
        if not self.is_available():
            return []
        
        if not self.can_analyze(file_path):
            return []
        
        try:
            # Run Semgrep with JSON output format
            # Try to find semgrep in the Poetry environment
            import sys
            import os
            from pathlib import Path
            
            # Look for semgrep in common Poetry script locations
            poetry_scripts = [
                Path(sys.executable).parent / "semgrep",  # Executable is already in Scripts
                Path(sys.executable).parent.parent / "Scripts" / "semgrep",
                Path(os.environ.get("VIRTUAL_ENV", "")) / "Scripts" / "semgrep"
            ]
            
            semgrep_cmd = ["semgrep"]  # Default command
            
            # Try Poetry environment paths
            for script_path in poetry_scripts:
                if script_path.exists():
                    # On Windows, Python scripts need to be run with python
                    if script_path.suffix == '' or script_path.suffix == '.py':
                        semgrep_cmd = ["python", str(script_path)]
                    else:
                        semgrep_cmd = [str(script_path)]
                    break
            
            result = subprocess.run(
                [
                    *semgrep_cmd,
                    "--json",
                    "--no-git-ignore",
                    "--no-ignore",
                    str(file_path)
                ],
                capture_output=True,
                text=True,
                timeout=120,
                cwd=file_path.parent
            )
            
            if result.returncode == 0 and not result.stdout.strip():
                # Semgrep succeeded with no issues
                return []
            
            # Parse JSON output
            try:
                semgrep_output = json.loads(result.stdout)
                return self._parse_semgrep_output(semgrep_output, file_path)
            except json.JSONDecodeError:
                # Fallback to parsing text output if JSON fails
                return self._parse_semgrep_text_output(result.stdout, file_path)
                
        except subprocess.TimeoutExpired:
            return [Issue(
                message="Semgrep analysis timed out",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="TIMEOUT",
                analyzer="semgrep"
            )]
        except Exception as e:
            return [Issue(
                message=f"Semgrep analysis failed: {str(e)}",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="ERROR",
                analyzer="semgrep"
            )]
    
    def _parse_semgrep_output(self, semgrep_output: dict, file_path: Path) -> List[Issue]:
        """Parse Semgrep JSON output into standardized format."""
        parsed_issues = []
        
        # Semgrep output structure: {"results": [{"check_id": "X", "message": "Y", ...}]}
        results = semgrep_output.get("results", [])
        
        for result in results:
            # Map Semgrep severity to our format
            severity_map = {
                "ERROR": Severity.HIGH,
                "WARNING": Severity.MEDIUM,
                "INFO": Severity.LOW
            }
            
            # Map Semgrep check IDs to our issue types
            type_map = {
                "security": IssueType.SECURITY,
                "performance": IssueType.PERFORMANCE,
                "maintainability": IssueType.MAINTAINABILITY,
                "style": IssueType.STYLE,
                "quality": IssueType.QUALITY
            }
            
            # Determine issue type from check_id
            check_id = result.get("check_id", "")
            issue_type = IssueType.UNKNOWN
            if "security" in check_id.lower():
                issue_type = IssueType.SECURITY
            elif "performance" in check_id.lower():
                issue_type = IssueType.PERFORMANCE
            elif "style" in check_id.lower():
                issue_type = IssueType.STYLE
            else:
                issue_type = IssueType.QUALITY
            
            parsed_issues.append(Issue(
                message=result.get("message", "Unknown issue"),
                file_path=str(file_path),
                line=result.get("start", {}).get("line", 0),
                column=result.get("start", {}).get("col", 0),
                issue_type=issue_type,
                severity=severity_map.get(result.get("extra", {}).get("severity", "WARNING"), Severity.MEDIUM),
                code=check_id,
                category=result.get("extra", {}).get("category", "unknown"),
                analyzer="semgrep",
                suggestion=result.get("extra", {}).get("fix", None),
                rule_id=check_id,
                end_line=result.get("end", {}).get("line", None),
                end_column=result.get("end", {}).get("col", None)
            ))
        
        return parsed_issues
    
    def _parse_semgrep_text_output(self, output: str, file_path: Path) -> List[Issue]:
        """Fallback parser for Semgrep text output."""
        # This is a basic fallback - in production, we'd want more robust parsing
        issues = []
        lines = output.strip().split('\n')
        
        for line in lines:
            if file_path.name in line and ":" in line:
                # Basic parsing of semgrep text output
                # Format: filename:line:message
                parts = line.split(':', 2)
                if len(parts) >= 3:
                    try:
                        line_num = int(parts[1])
                        message = parts[2].strip()
                        
                        issues.append(Issue(
                            message=message,
                            file_path=str(file_path),
                            line=line_num,
                            column=0,
                            issue_type=IssueType.UNKNOWN,
                            severity=Severity.MEDIUM,  # Default severity
                            code="UNKNOWN",
                            category="unknown",
                            analyzer="semgrep"
                        ))
                    except (ValueError, IndexError):
                        continue
        
        return issues
