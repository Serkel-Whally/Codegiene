"""
Codegiene CLI - Command line interface for code analysis
"""

import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from .scanner import CodegieneScanner
from .models import Issue, AnalysisResult, Severity, IssueType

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
    
    # Initialize scanner and perform analysis
    scanner = CodegieneScanner()
    
    # Show available analyzers
    analyzer_info = scanner.get_analyzer_info()
    console.print(f"📊 Available analyzers: {', '.join([info['name'] for info in analyzer_info if info['available']])}")
    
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
    scanner = CodegieneScanner()
    analyzer_info = scanner.get_analyzer_info()
    
    table = Table(title="Available Analyzers")
    table.add_column("Name", style="cyan")
    table.add_column("Description", style="green")
    table.add_column("Status", style="yellow")
    
    for info in analyzer_info:
        status = "✅ Available" if info["available"] else "❌ Not Available"
        table.add_row(info["name"], info["description"], status)
    
    console.print(table)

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
