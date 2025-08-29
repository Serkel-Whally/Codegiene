"""
Codegiene Configuration Management

Handles configuration file loading, validation, and management.
"""

import os
import yaml
from pathlib import Path
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, field


@dataclass
class AnalyzerConfig:
    """Configuration for a specific analyzer."""
    
    enabled: bool = True
    timeout: int = 60
    args: List[str] = field(default_factory=list)
    rules: List[str] = field(default_factory=list)
    exclude_patterns: List[str] = field(default_factory=list)


@dataclass
class CodegieneConfig:
    """Main configuration for Codegiene AI."""
    
    # General settings
    project_name: str = "codegiene-project"
    version: str = "1.0.0"
    
    # Analysis settings
    max_file_size_mb: int = 10
    timeout_seconds: int = 300
    parallel_analysis: bool = False
    max_workers: int = 4
    
    # File filtering
    include_extensions: List[str] = field(default_factory=lambda: [
        '.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp', '.c', '.h',
        '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala'
    ])
    exclude_patterns: List[str] = field(default_factory=lambda: [
        '__pycache__', '.git', 'node_modules', 'venv', 'env',
        '*.pyc', '*.pyo', '*.pyd', '*.so', '*.dll', '*.exe'
    ])
    exclude_paths: List[str] = field(default_factory=lambda: [
        'tests', 'test', 'docs', 'documentation', 'examples'
    ])
    
    # Analyzer configurations
    analyzers: Dict[str, AnalyzerConfig] = field(default_factory=lambda: {
        "pylint": AnalyzerConfig(
            enabled=True,
            timeout=60,
            args=["--output-format=json", "--score=no"],
            rules=["C0111", "C0103", "C0303"],  # Common style rules
            exclude_patterns=["*_test.py", "test_*.py"]
        ),
        "bandit": AnalyzerConfig(
            enabled=True,
            timeout=60,
            args=["-f", "json"],
            rules=["B101", "B102", "B105"],  # Common security rules
            exclude_patterns=["*_test.py", "test_*.py"]
        )
    })
    
    # Output settings
    output_format: str = "table"  # table, json, csv
    show_progress: bool = True
    verbose: bool = False
    
    # Health score settings
    health_score_weights: Dict[str, float] = field(default_factory=lambda: {
        "critical": 15.0,
        "high": 7.0,
        "medium": 3.0,
        "low": 1.0
    })
    
    @classmethod
    def load_from_file(cls, config_path: str) -> "CodegieneConfig":
        """Load configuration from a YAML file."""
        config_path = Path(config_path)
        
        if not config_path.exists():
            return cls()
        
        try:
            with open(config_path, 'r', encoding='utf-8') as f:
                config_data = yaml.safe_load(f)
            
            if not config_data:
                return cls()
            
            # Create base config
            config = cls()
            
            # Update with file values
            for key, value in config_data.items():
                if hasattr(config, key):
                    if key == "analyzers" and isinstance(value, dict):
                        # Handle analyzer configs
                        for analyzer_name, analyzer_data in value.items():
                            if analyzer_name in config.analyzers:
                                # Update existing analyzer
                                analyzer_config = config.analyzers[analyzer_name]
                                for analyzer_key, analyzer_value in analyzer_data.items():
                                    if hasattr(analyzer_config, analyzer_key):
                                        setattr(analyzer_config, analyzer_key, analyzer_value)
                            else:
                                # Create new analyzer config
                                new_analyzer = AnalyzerConfig()
                                for analyzer_key, analyzer_value in analyzer_data.items():
                                    if hasattr(new_analyzer, analyzer_key):
                                        setattr(new_analyzer, analyzer_key, analyzer_value)
                                config.analyzers[analyzer_name] = new_analyzer
                    else:
                        setattr(config, key, value)
            
            return config
            
        except (yaml.YAMLError, IOError) as e:
            print(f"Warning: Could not load config file {config_path}: {e}")
            return cls()
    
    def save_to_file(self, config_path: str) -> bool:
        """Save configuration to a YAML file."""
        try:
            config_path = Path(config_path)
            config_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Convert to dict for YAML serialization
            config_dict = {
                "project_name": self.project_name,
                "version": self.version,
                "max_file_size_mb": self.max_file_size_mb,
                "timeout_seconds": self.timeout_seconds,
                "parallel_analysis": self.parallel_analysis,
                "max_workers": self.max_workers,
                "include_extensions": self.include_extensions,
                "exclude_patterns": self.exclude_patterns,
                "exclude_paths": self.exclude_paths,
                "output_format": self.output_format,
                "show_progress": self.show_progress,
                "verbose": self.verbose,
                "health_score_weights": self.health_score_weights,
                "analyzers": {}
            }
            
            # Add analyzer configs
            for name, analyzer in self.analyzers.items():
                config_dict["analyzers"][name] = {
                    "enabled": analyzer.enabled,
                    "timeout": analyzer.timeout,
                    "args": analyzer.args,
                    "rules": analyzer.rules,
                    "exclude_patterns": analyzer.exclude_patterns
                }
            
            with open(config_path, 'w', encoding='utf-8') as f:
                yaml.dump(config_dict, f, default_flow_style=False, indent=2)
            
            return True
            
        except (yaml.YAMLError, IOError) as e:
            print(f"Error: Could not save config file {config_path}: {e}")
            return False
    
    def should_analyze_file(self, file_path: Path) -> bool:
        """Check if a file should be analyzed based on configuration."""
        file_path = Path(file_path)
        
        # Check file extension
        if file_path.suffix.lower() not in self.include_extensions:
            return False
        
        # Check file size
        try:
            file_size_mb = file_path.stat().st_size / (1024 * 1024)
            if file_size_mb > self.max_file_size_mb:
                return False
        except (OSError, IOError):
            return False
        
        # Check exclude patterns
        for pattern in self.exclude_patterns:
            if pattern in file_path.name or pattern in str(file_path):
                return False
        
        # Check exclude paths
        for exclude_path in self.exclude_paths:
            if exclude_path in file_path.parts:
                return False
        
        return True
    
    def get_analyzer_config(self, analyzer_name: str) -> Optional[AnalyzerConfig]:
        """Get configuration for a specific analyzer."""
        return self.analyzers.get(analyzer_name)
    
    def is_analyzer_enabled(self, analyzer_name: str) -> bool:
        """Check if an analyzer is enabled."""
        analyzer_config = self.get_analyzer_config(analyzer_name)
        return analyzer_config is not None and analyzer_config.enabled
