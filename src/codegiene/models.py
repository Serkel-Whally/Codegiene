"""
Codegiene Models

Standardized data structures for code analysis results and issues.
"""

from dataclasses import dataclass, asdict
from typing import List, Optional, Dict, Any
from enum import Enum
from pathlib import Path


class Severity(Enum):
    """Issue severity levels."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"
    UNKNOWN = "unknown"


class IssueType(Enum):
    """Types of code issues."""
    STYLE = "style"
    QUALITY = "quality"
    SECURITY = "security"
    PERFORMANCE = "performance"
    MAINTAINABILITY = "maintainability"
    ERROR = "error"
    UNKNOWN = "unknown"


@dataclass
class Issue:
    """Standardized representation of a code issue."""
    
    # Core issue information
    message: str
    file_path: str
    line: int
    column: int
    
    # Issue classification
    issue_type: IssueType = IssueType.UNKNOWN
    severity: Severity = Severity.UNKNOWN
    code: str = "UNKNOWN"
    
    # Additional metadata
    analyzer: str = "unknown"
    category: str = "unknown"
    suggestion: Optional[str] = None
    rule_id: Optional[str] = None
    
    # Location context
    end_line: Optional[int] = None
    end_column: Optional[int] = None
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation."""
        data = asdict(self)
        data["issue_type"] = self.issue_type.value
        data["severity"] = self.severity.value
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Issue":
        """Create Issue from dictionary."""
        # Handle enum conversions
        if "issue_type" in data and isinstance(data["issue_type"], str):
            try:
                data["issue_type"] = IssueType(data["issue_type"])
            except ValueError:
                data["issue_type"] = IssueType.UNKNOWN
        
        if "severity" in data and isinstance(data["severity"], str):
            try:
                data["severity"] = Severity(data["severity"])
            except ValueError:
                data["severity"] = Severity.UNKNOWN
        
        return cls(**data)


@dataclass
class AnalysisResult:
    """Result of a code analysis run."""
    
    # Analysis metadata
    path: str
    total_issues: int
    issues: List[Issue]
    
    # Analyzer information
    analyzers_used: List[str]
    analyzers_available: List[str]
    
    # Timing and performance
    duration_seconds: Optional[float] = None
    files_analyzed: int = 0
    
    # Summary statistics
    issues_by_severity: Optional[Dict[str, int]] = None
    issues_by_type: Optional[Dict[str, int]] = None
    
    def __post_init__(self):
        """Calculate summary statistics after initialization."""
        if self.issues_by_severity is None:
            self.issues_by_severity = {}
            for issue in self.issues:
                severity = issue.severity.value
                self.issues_by_severity[severity] = self.issues_by_severity.get(severity, 0) + 1
        
        if self.issues_by_type is None:
            self.issues_by_type = {}
            for issue in self.issues:
                issue_type = issue.issue_type.value
                self.issues_by_type[issue_type] = self.issues_by_type.get(issue_type, 0) + 1
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation."""
        data = asdict(self)
        data["issues"] = [issue.to_dict() for issue in self.issues]
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AnalysisResult":
        """Create AnalysisResult from dictionary."""
        # Convert issues back to Issue objects
        if "issues" in data:
            data["issues"] = [Issue.from_dict(issue_data) for issue_data in data["issues"]]
        
        return cls(**data)
    
    def get_health_score(self) -> float:
        """Calculate a health score from 0-100 based on issues and complexity."""
        if self.total_issues == 0:
            return 100.0
        
        # Weight issues by severity
        severity_weights = {
            Severity.LOW: 1,
            Severity.MEDIUM: 3,
            Severity.HIGH: 7,
            Severity.CRITICAL: 15,
            Severity.UNKNOWN: 5
        }
        
        weighted_score = sum(
            severity_weights.get(issue.severity, 5)
            for issue in self.issues
        )
        
        # Calculate base score from issues
        max_possible_score = 100
        base_score = max(0, max_possible_score - min(weighted_score * 2, max_possible_score))
        
        # Apply complexity penalty if complexity analyzer was used
        complexity_penalty = 0
        complexity_issues = [issue for issue in self.issues if issue.analyzer == "complexity"]
        if complexity_issues:
            # Complexity issues are weighted more heavily
            complexity_score = sum(
                severity_weights.get(issue.severity, 5) * 1.5  # 1.5x penalty for complexity
                for issue in complexity_issues
            )
            complexity_penalty = min(complexity_score * 3, 30)  # Max 30 point penalty
        
        final_score = max(0, base_score - complexity_penalty)
        return round(final_score, 1)
