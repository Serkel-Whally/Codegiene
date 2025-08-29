"""
Bandit Security Analyzer

Integrates with Bandit to analyze Python code for security vulnerabilities.
"""

import subprocess
import json
import sys
from pathlib import Path
from typing import List
from .base import BaseAnalyzer
from ..models import Issue, IssueType, Severity


class BanditAnalyzer(BaseAnalyzer):
    """Bandit-based Python security analyzer."""
    
    def __init__(self):
        super().__init__(
            name="bandit",
            description="Python security analysis using Bandit"
        )
    
    def can_analyze(self, file_path: Path) -> bool:
        """Check if this analyzer can analyze the given file."""
        return file_path.suffix.lower() == '.py'
    
    def is_available(self) -> bool:
        """Check if Bandit is available on the system."""
        try:
            result = subprocess.run(
                ["python", "-m", "bandit", "--version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
            return False
    
    def analyze(self, file_path: Path) -> List[Issue]:
        """Analyze the given Python file using Bandit."""
        if not self.is_available():
            return []
        
        if not self.can_analyze(file_path):
            return []
        
        try:
            # Run Bandit with JSON output format
            result = subprocess.run(
                [
                    "python", "-m", "bandit",
                    "-f", "json",
                    str(file_path)
                ],
                capture_output=True,
                text=True,
                timeout=60,
                cwd=file_path.parent
            )
            
            if result.returncode == 0 and not result.stdout.strip():
                # Bandit succeeded with no issues
                return []
            
            # Parse JSON output
            try:
                bandit_output = json.loads(result.stdout)
                return self._parse_bandit_output(bandit_output, file_path)
            except json.JSONDecodeError:
                # Fallback to parsing text output if JSON fails
                return self._parse_bandit_text_output(result.stdout, file_path)
                
        except subprocess.TimeoutExpired:
            return [Issue(
                message="Bandit analysis timed out",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="TIMEOUT",
                analyzer="bandit"
            )]
        except Exception as e:
            return [Issue(
                message=f"Bandit analysis failed: {str(e)}",
                file_path=str(file_path),
                line=0,
                column=0,
                issue_type=IssueType.ERROR,
                severity=Severity.HIGH,
                code="ERROR",
                analyzer="bandit"
            )]
    
    def _parse_bandit_output(self, bandit_output: dict, file_path: Path) -> List[Issue]:
        """Parse Bandit JSON output into standardized format."""
        parsed_issues = []
        
        # Bandit output structure: {"results": [{"line_number": X, "issue_text": "Y", ...}]}
        results = bandit_output.get("results", [])
        
        for result in results:
            # Map Bandit severity to our format
            severity_map = {
                "LOW": Severity.LOW,
                "MEDIUM": Severity.MEDIUM,
                "HIGH": Severity.HIGH
            }
            
            # Map Bandit issue types to our format
            type_map = {
                "B101": IssueType.SECURITY,  # assert_used
                "B102": IssueType.SECURITY,  # exec_used
                "B103": IssueType.SECURITY,  # set_bad_file_permissions
                "B104": IssueType.SECURITY,  # hardcoded_bind_all_interfaces
                "B105": IssueType.SECURITY,  # hardcoded_password_string
                "B106": IssueType.SECURITY,  # hardcoded_password_funcarg
                "B107": IssueType.SECURITY,  # hardcoded_password_default
                "B110": IssueType.SECURITY,  # try_except_pass
                "B112": IssueType.SECURITY,  # try_except_continue
                "B601": IssueType.SECURITY,  # paramiko_calls
                "B602": IssueType.SECURITY,  # subprocess_popen_with_shell_equals_true
                "B603": IssueType.SECURITY,  # subprocess_without_shell_equals_true
                "B604": IssueType.SECURITY,  # any_other_function_with_shell_equals_true
                "B605": IssueType.SECURITY,  # start_process_with_a_shell
                "B606": IssueType.SECURITY,  # start_process_with_no_shell
                "B607": IssueType.SECURITY,  # start_process_with_partial_path
                "B608": IssueType.SECURITY,  # hardcoded_sql_expressions
                "B609": IssueType.SECURITY,  # linux_commands_wildcard_injection
                "B601": IssueType.SECURITY,  # paramiko_calls
                "B602": IssueType.SECURITY,  # subprocess_popen_with_shell_equals_true
                "B603": IssueType.SECURITY,  # subprocess_without_shell_equals_true
                "B604": IssueType.SECURITY,  # any_other_function_with_shell_equals_true
                "B605": IssueType.SECURITY,  # start_process_with_a_shell
                "B606": IssueType.SECURITY,  # start_process_with_no_shell
                "B607": IssueType.SECURITY,  # start_process_with_partial_path
                "B608": IssueType.SECURITY,  # hardcoded_sql_expressions
                "B609": IssueType.SECURITY,  # linux_commands_wildcard_injection
            }
            
            parsed_issues.append(Issue(
                message=result.get("issue_text", "Unknown security issue"),
                file_path=str(file_path),
                line=result.get("line_number", 0),
                column=0,  # Bandit doesn't provide column info
                issue_type=type_map.get(result.get("test_id", "B000"), IssueType.SECURITY),
                severity=severity_map.get(result.get("issue_severity", "MEDIUM"), Severity.MEDIUM),
                code=result.get("test_id", "UNKNOWN"),
                category="security",
                analyzer="bandit",
                suggestion=result.get("more_info", None)
            ))
        
        return parsed_issues
    
    def _parse_bandit_text_output(self, output: str, file_path: Path) -> List[Issue]:
        """Fallback parser for Bandit text output."""
        # This is a basic fallback - in production, we'd want more robust parsing
        issues = []
        lines = output.strip().split('\n')
        
        for line in lines:
            if file_path.name in line and ":" in line:
                # Basic parsing of bandit text output
                # Format: filename:line:severity:issue_text
                parts = line.split(':', 3)
                if len(parts) >= 4:
                    try:
                        line_num = int(parts[1])
                        severity = parts[2].strip()
                        message = parts[3].strip()
                        
                        severity_map = {
                            "LOW": Severity.LOW,
                            "MEDIUM": Severity.MEDIUM,
                            "HIGH": Severity.HIGH
                        }
                        
                        issues.append(Issue(
                            message=message,
                            file_path=str(file_path),
                            line=line_num,
                            column=0,
                            issue_type=IssueType.SECURITY,
                            severity=severity_map.get(severity, Severity.MEDIUM),
                            code="UNKNOWN",
                            category="security",
                            analyzer="bandit"
                        ))
                    except (ValueError, IndexError):
                        continue
        
        return issues
