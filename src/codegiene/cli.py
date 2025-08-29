"""
Codegiene CLI - Command line interface for code analysis
"""

import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from pathlib import Path
from .scanner import CodegieneScanner
from .models import Issue, AnalysisResult, Severity, IssueType
from .config import CodegieneConfig

console = Console()
app = typer.Typer(
    name="codegiene",
    help="AI-powered code hygiene platform",
    add_completion=False
)

@app.command()
def scan(
    path: str = typer.Argument(..., help="Path to scan (file or directory)"),
    json: bool = typer.Option(False, "--json", "-j", help="Output results in JSON format")
):
    """Scan code for hygiene issues"""
    console.print(Panel.fit(
        f"🔍 Scanning: {path}",
        title="Codegiene AI",
        border_style="blue"
    ))
    
    # Load configuration
    config_path = Path(path) / ".codegiene.yaml"
    if not config_path.exists():
        config_path = Path.cwd() / ".codegiene.yaml"
    
    config = CodegieneConfig.load_from_file(str(config_path))
    
    # Initialize scanner with configuration
    scanner = CodegieneScanner(config)
    
    # Show available analyzers
    analyzer_info = scanner.get_analyzer_info()
    console.print(f"📊 Available analyzers: {', '.join([info['name'] for info in analyzer_info if info['available']])}")
    
    # Show configuration info
    if config_path.exists():
        console.print(f"⚙️  Using configuration: {config_path}")
        console.print(f"📁 Project: {config.project_name}")
    
    # Perform the scan
    console.print("🔄 Analyzing code...")
    result = scanner.scan_path(path)
    
    if json:
        import json as json_module
        console.print(json_module.dumps(result.to_dict(), indent=2))
    else:
        _display_results(result)

@app.command()
def version():
    """Show version information"""
    from codegiene import __version__
    console.print(f"Codegiene AI v{__version__}")

@app.command()
def analyzers():
    """Show information about available analyzers"""
    # Load configuration
    config_path = Path.cwd() / ".codegiene.yaml"
    config = CodegieneConfig.load_from_file(str(config_path))
    
    scanner = CodegieneScanner(config)
    analyzer_info = scanner.get_analyzer_info()
    
    table = Table(title="Available Analyzers")
    table.add_column("Name", style="cyan")
    table.add_column("Description", style="green")
    table.add_column("Status", style="yellow")
    table.add_column("Enabled", style="blue")
    
    for info in analyzer_info:
        status = "✅ Available" if info["available"] else "❌ Not Available"
        enabled = "✅ Yes" if config.is_analyzer_enabled(info["name"]) else "❌ No"
        table.add_row(info["name"], info["description"], status, enabled)
    
    console.print(table)
    
    if config_path.exists():
        console.print(f"\n⚙️  Configuration loaded from: {config_path}")
    else:
        console.print("\n⚠️  No configuration file found. Using default settings.")

@app.command()
def init(
    path: str = typer.Option(".", "--path", "-p", help="Path to initialize configuration")
):
    """Initialize a new Codegiene configuration file"""
    from .config import CodegieneConfig
    
    config_path = Path(path) / ".codegiene.yaml"
    
    if config_path.exists():
        overwrite = typer.confirm(f"Configuration file {config_path} already exists. Overwrite?")
        if not overwrite:
            console.print("Configuration initialization cancelled.")
            return
    
    # Create default configuration
    config = CodegieneConfig()
    config.project_name = Path(path).name if Path(path).name != "." else "codegiene-project"
    
    # Save configuration
    if config.save_to_file(str(config_path)):
        console.print(f"✅ Configuration file created: {config_path}")
        console.print("📝 Edit the file to customize your analysis settings.")
        
        # Show a preview of the config
        console.print("\n📋 Configuration preview:")
        console.print(f"  Project: {config.project_name}")
        console.print(f"  Enabled analyzers: {', '.join([name for name, analyzer in config.analyzers.items() if analyzer.enabled])}")
        console.print(f"  File extensions: {', '.join(config.include_extensions[:5])}{'...' if len(config.include_extensions) > 5 else ''}")
        console.print(f"  Exclude patterns: {', '.join(config.exclude_patterns[:3])}{'...' if len(config.exclude_patterns) > 3 else ''}")
    else:
        console.print(f"❌ Failed to create configuration file: {config_path}")

@app.command()
def health(
    path: str = typer.Argument(".", help="Path to analyze for health metrics")
):
    """Show detailed health metrics for code"""
    from .config import CodegieneConfig
    
    # Load configuration
    config_path = Path(path) / ".codegiene.yaml"
    if not config_path.exists():
        config_path = Path.cwd() / ".codegiene.yaml"
    
    config = CodegieneConfig.load_from_file(str(config_path))
    scanner = CodegieneScanner(config)
    
    console.print(Panel.fit(
        f"🏥 Health Analysis: {path}",
        title="Codegiene AI Health Check",
        border_style="green"
    ))
    
    # Perform the scan
    console.print("🔄 Analyzing code health...")
    result = scanner.scan_path(path)
    
    # Display health metrics
    health_score = result.get_health_score()
    health_color = "green" if health_score >= 80 else "yellow" if health_score >= 60 else "red"
    
    console.print(f"\n🏥 Overall Health Score: [{health_color}]{health_score}/100[/{health_color}]")
    
    # Breakdown by analyzer
    console.print("\n📊 Analysis Breakdown:")
    analyzer_breakdown = {}
    for issue in result.issues:
        analyzer = issue.analyzer
        if analyzer not in analyzer_breakdown:
            analyzer_breakdown[analyzer] = {"total": 0, "by_severity": {}}
        analyzer_breakdown[analyzer]["total"] += 1
        
        severity = issue.severity.value
        if severity not in analyzer_breakdown[analyzer]["by_severity"]:
            analyzer_breakdown[analyzer]["by_severity"][severity] = 0
        analyzer_breakdown[analyzer]["by_severity"][severity] += 1
    
    for analyzer, data in analyzer_breakdown.items():
        console.print(f"  🔍 {analyzer.title()}: {data['total']} issues")
        for severity, count in data["by_severity"].items():
            severity_icon = _get_severity_icon(severity)
            console.print(f"    {severity_icon} {severity.title()}: {count}")
    
    # Recommendations
    console.print("\n💡 Recommendations:")
    if health_score < 50:
        console.print("  🚨 Critical: Immediate attention required")
    elif health_score < 70:
        console.print("  ⚠️  Warning: Code quality needs improvement")
    elif health_score < 90:
        console.print("  ✅ Good: Minor improvements possible")
    else:
        console.print("  🎉 Excellent: Code is in great shape!")
    
    if result.issues:
        critical_issues = [i for i in result.issues if i.severity == Severity.CRITICAL]
        if critical_issues:
            console.print(f"  🔴 Focus on fixing {len(critical_issues)} critical issues first")
        
        complexity_issues = [i for i in result.issues if i.analyzer == "complexity"]
        if complexity_issues:
            console.print(f"  🧠 Consider refactoring {len(complexity_issues)} complex functions")

def _display_results(result: AnalysisResult):
    """Display scan results in a formatted table."""
    # Display summary
    console.print(f"\n📋 Scan Results for: {result.path}")
    console.print(f"Total issues found: {result.total_issues}")
    console.print(f"Files analyzed: {result.files_analyzed}")
    if result.duration_seconds:
        console.print(f"Analysis time: {result.duration_seconds:.2f}s")
    
    # Show health score
    health_score = result.get_health_score()
    health_color = "green" if health_score >= 80 else "yellow" if health_score >= 60 else "red"
    console.print(f"🏥 Health Score: [{health_color}]{health_score}/100[/{health_color}]")
    
    if not result.issues:
        console.print("🎉 No issues found! Your code looks clean.")
        return
    
    # Group issues by severity
    severity_groups = {}
    for issue in result.issues:
        severity = issue.severity.value
        if severity not in severity_groups:
            severity_groups[severity] = []
        severity_groups[severity].append(issue)
    
    # Display issues by severity
    for severity in ["critical", "high", "medium", "low"]:
        if severity in severity_groups:
            severity_issues = severity_groups[severity]
            console.print(f"\n{_get_severity_icon(severity)} {severity.title()} Issues ({len(severity_issues)})")
            
            table = Table(show_header=True, header_style="bold magenta")
            table.add_column("File", style="cyan")
            table.add_column("Line", style="green")
            table.add_column("Code", style="yellow")
            table.add_column("Type", style="blue")
            table.add_column("Message", style="white")
            
            for issue in severity_issues:
                file_path = issue.file_path
                line = issue.line
                code = issue.code
                issue_type = issue.issue_type.value
                message = issue.message
                
                # Truncate long file paths
                if len(file_path) > 40:
                    file_path = "..." + file_path[-37:]
                
                table.add_row(
                    file_path,
                    str(line) if line > 0 else "-",
                    code,
                    issue_type,
                    message[:60] + "..." if len(message) > 60 else message
                )
            
            console.print(table)

def _get_severity_icon(severity: str) -> str:
    """Get emoji icon for severity level."""
    icons = {
        "critical": "🚨",
        "high": "🔴",
        "medium": "🟡",
        "low": "🟢",
        "unknown": "❓"
    }
    return icons.get(severity, "❓")

if __name__ == "__main__":
    app()
