"""
User model for authentication and user management.
"""

from datetime import datetime
from typing import List

from sqlalchemy import Boolean, Column, DateTime, String, Text
from sqlalchemy.orm import relationship

from .base import Base


class User(Base):
    """User model for authentication and profile management."""
    
    __tablename__ = "users"
    
    # Authentication fields
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=True)  # Nullable for OAuth users
    
    # Profile fields
    full_name = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    
    # OAuth fields
    github_id = Column(String(100), unique=True, nullable=True)
    github_username = Column(String(100), nullable=True)
    github_access_token = Column(String(500), nullable=True)
    
    # Status fields
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    email_verified_at = Column(DateTime, nullable=True)
    
    # Timestamps
    last_login_at = Column(DateTime, nullable=True)
    
    # Relationships
    repositories = relationship("Repository", back_populates="owner")
    teams = relationship("TeamMember", back_populates="user")
    scans = relationship("Scan", back_populates="initiated_by")
    projects = relationship("Project", back_populates="owner")
    
    def __repr__(self) -> str:
        return f"<User(id={self.id}, email='{self.email}', username='{self.username}')>"
    
    @property
    def is_oauth_user(self) -> bool:
        """Check if user is OAuth-based (GitHub)."""
        return self.github_id is not None
    
    @property
    def display_name(self) -> str:
        """Get display name (full name or username)."""
        return self.full_name or self.username
    
    def update_last_login(self) -> None:
        """Update last login timestamp."""
        self.last_login_at = datetime.utcnow()
    
    def verify_email(self) -> None:
        """Mark email as verified."""
        self.is_verified = True
        self.email_verified_at = datetime.utcnow()
