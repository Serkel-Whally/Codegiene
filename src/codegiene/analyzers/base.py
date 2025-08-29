"""
Base Analyzer Class

Defines the interface that all code analyzers must implement.
"""

from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pathlib import Path


class BaseAnalyzer(ABC):
    """Base class for all code analyzers."""
    
    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
    
    @abstractmethod
    def can_analyze(self, file_path: Path) -> bool:
        """Check if this analyzer can analyze the given file."""
        pass
    
    @abstractmethod
    def analyze(self, file_path: Path) -> List[Dict[str, Any]]:
        """Analyze the given file and return a list of issues."""
        pass
    
    @abstractmethod
    def is_available(self) -> bool:
        """Check if this analyzer is available on the system."""
        pass
    
    def get_name(self) -> str:
        """Get the analyzer name."""
        return self.name
    
    def get_description(self) -> str:
        """Get the analyzer description."""
        return self.description
