"""
Repository model for managing code repositories.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .base import Base


class Repository(Base):
    """Repository model for managing code repositories."""
    
    __tablename__ = "repositories"
    
    # Repository identification
    name = Column(String(255), nullable=False)
    full_name = Column(String(500), nullable=False)  # e.g., "owner/repo-name"
    description = Column(Text, nullable=True)
    
    # Repository URLs
    clone_url = Column(String(500), nullable=False)
    html_url = Column(String(500), nullable=False)
    api_url = Column(String(500), nullable=False)
    
    # Repository metadata
    language = Column(String(100), nullable=True)
    default_branch = Column(String(100), default="main", nullable=False)
    is_private = Column(Boolean, default=False, nullable=False)
    is_fork = Column(Boolean, default=False, nullable=False)
    
    # GitHub-specific fields
    github_id = Column(Integer, unique=True, nullable=False)
    github_owner_id = Column(Integer, nullable=False)
    github_owner_login = Column(String(100), nullable=False)
    
    # Connection status
    is_connected = Column(Boolean, default=True, nullable=False)
    webhook_id = Column(Integer, nullable=True)
    webhook_url = Column(String(500), nullable=True)
    
    # Analysis settings
    auto_scan_enabled = Column(Boolean, default=True, nullable=False)
    scan_on_push = Column(Boolean, default=True, nullable=False)
    scan_on_pr = Column(Boolean, default=True, nullable=False)
    
    # Timestamps
    last_scan_at = Column(DateTime, nullable=True)
    last_commit_at = Column(DateTime, nullable=True)
    
    # Foreign keys
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    
    # Relationships
    owner = relationship("User", back_populates="repositories")
    project = relationship("Project", back_populates="repositories")
    scans = relationship("Scan", back_populates="repository")
    issues = relationship("Issue", back_populates="repository")
    
    def __repr__(self) -> str:
        return f"<Repository(id={self.id}, full_name='{self.full_name}')>"
    
    @property
    def owner_name(self) -> str:
        """Get repository owner name."""
        return self.full_name.split("/")[0]
    
    @property
    def repo_name(self) -> str:
        """Get repository name without owner."""
        return self.full_name.split("/")[1]
    
    def update_last_scan(self) -> None:
        """Update last scan timestamp."""
        self.last_scan_at = datetime.utcnow()
    
    def update_last_commit(self, commit_date: datetime) -> None:
        """Update last commit timestamp."""
        self.last_commit_at = commit_date
    
    def get_health_score(self) -> Optional[float]:
        """Get the latest health score from scans."""
        if not self.scans:
            return None
        
        latest_scan = max(self.scans, key=lambda s: s.created_at)
        return latest_scan.health_score
    
    def get_scan_count(self) -> int:
        """Get total number of scans for this repository."""
        return len(self.scans)
    
    def get_issue_count(self, severity: Optional[str] = None) -> int:
        """Get issue count, optionally filtered by severity."""
        if severity:
            return len([i for i in self.issues if i.severity == severity])
        return len(self.issues)
