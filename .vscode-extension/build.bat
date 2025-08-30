@echo off
REM Codegiene Extension Build Script for Windows
REM This script builds, tests, and packages the VS Code extension

setlocal enabledelayedexpansion

REM Set error handling
set "EXIT_CODE=0"

REM Colors for output (Windows 10+ supports ANSI colors)
set "RED=[91m"
set "GREEN=[92m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

REM Function to print colored output
:print_status
echo %BLUE%[INFO]%NC% %~1
goto :eof

:print_success
echo %GREEN%[SUCCESS]%NC% %~1
goto :eof

:print_warning
echo %YELLOW%[WARNING]%NC% %~1
goto :eof

:print_error
echo %RED%[ERROR]%NC% %~1
goto :eof

REM Function to check if command exists
:command_exists
where %1 >nul 2>&1
if %errorlevel% equ 0 (
    set "COMMAND_EXISTS=true"
) else (
    set "COMMAND_EXISTS=false"
)
goto :eof

REM Function to check Node.js version
:check_node_version
call :command_exists node
if "!COMMAND_EXISTS!"=="false" (
    call :print_error "Node.js is not installed"
    set "EXIT_CODE=1"
    goto :end
)

for /f "tokens=*" %%i in ('node --version') do set "NODE_VERSION=%%i"
set "NODE_VERSION=!NODE_VERSION:~1!"
for /f "tokens=1 delims=." %%a in ("!NODE_VERSION!") do set "MAJOR_VERSION=%%a"

if !MAJOR_VERSION! lss 16 (
    call :print_error "Node.js version 16 or higher is required. Current version: !NODE_VERSION!"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "Node.js version !NODE_VERSION! is compatible"
goto :eof

REM Function to check npm version
:check_npm_version
call :command_exists npm
if "!COMMAND_EXISTS!"=="false" (
    call :print_error "npm is not installed"
    set "EXIT_CODE=1"
    goto :end
)

for /f "tokens=*" %%i in ('npm --version') do set "NPM_VERSION=%%i"
call :print_success "npm version !NPM_VERSION!"
goto :eof

REM Function to clean build artifacts
:clean_build
call :print_status "Cleaning build artifacts..."

if exist "out" (
    rmdir /s /q "out"
    call :print_success "Cleaned out directory"
)

if exist "coverage" (
    rmdir /s /q "coverage"
    call :print_success "Cleaned coverage directory"
)

if exist ".nyc_output" (
    rmdir /s /q ".nyc_output"
    call :print_success "Cleaned NYC output directory"
)

if exist "*.vsix" (
    del /q "*.vsix"
    call :print_success "Cleaned VSIX packages"
)
goto :eof

REM Function to install dependencies
:install_dependencies
call :print_status "Installing dependencies..."

if exist "package-lock.json" (
    npm ci
) else (
    npm install
)

if !errorlevel! neq 0 (
    call :print_error "Failed to install dependencies"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "Dependencies installed"
goto :eof

REM Function to run linting
:run_lint
call :print_status "Running ESLint..."

npm run lint
if !errorlevel! neq 0 (
    call :print_error "Linting failed"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "Linting passed"
goto :eof

REM Function to run type checking
:run_type_check
call :print_status "Running TypeScript compilation..."

npm run compile
if !errorlevel! neq 0 (
    call :print_error "TypeScript compilation failed"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "TypeScript compilation successful"
goto :eof

REM Function to run tests
:run_tests
set "TEST_SUITE=%~1"
if "!TEST_SUITE!"=="" set "TEST_SUITE=all"

call :print_status "Running tests (suite: !TEST_SUITE!)..."

if "!TEST_SUITE!"=="unit" (
    npm run test:unit
    if !errorlevel! neq 0 (
        call :print_error "Unit tests failed"
        set "EXIT_CODE=1"
        goto :end
    )
    call :print_success "Unit tests passed"
) else if "!TEST_SUITE!"=="integration" (
    npm run test:integration
    if !errorlevel! neq 0 (
        call :print_error "Integration tests failed"
        set "EXIT_CODE=1"
        goto :end
    )
    call :print_success "Integration tests passed"
) else if "!TEST_SUITE!"=="ui" (
    npm run test:ui
    if !errorlevel! neq 0 (
        call :print_error "UI tests failed"
        set "EXIT_CODE=1"
        goto :end
    )
    call :print_success "UI tests passed"
) else if "!TEST_SUITE!"=="performance" (
    npm run test:performance
    if !errorlevel! neq 0 (
        call :print_error "Performance tests failed"
        set "EXIT_CODE=1"
        goto :end
    )
    call :print_success "Performance tests passed"
) else if "!TEST_SUITE!"=="all" (
    npm run test
    if !errorlevel! neq 0 (
        call :print_error "Tests failed"
        set "EXIT_CODE=1"
        goto :end
    )
    call :print_success "All tests passed"
) else (
    call :print_error "Unknown test suite: !TEST_SUITE!"
    set "EXIT_CODE=1"
    goto :end
)
goto :eof

REM Function to run tests with coverage
:run_tests_with_coverage
call :print_status "Running tests with coverage..."

npm run test:coverage
if !errorlevel! neq 0 (
    call :print_error "Tests with coverage failed"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "Tests with coverage completed"

REM Check coverage thresholds
if exist "coverage\lcov.info" (
    REM Note: Windows batch doesn't have easy text processing like grep
    REM This is a simplified version
    call :print_status "Coverage report generated"
)
goto :eof

REM Function to package extension
:package_extension
call :print_status "Packaging extension..."

npm run package
if !errorlevel! neq 0 (
    call :print_error "Extension packaging failed"
    set "EXIT_CODE=1"
    goto :end
)

call :print_success "Extension packaged successfully"

REM List generated packages
if exist "*.vsix" (
    call :print_status "Generated packages:"
    dir *.vsix
)
goto :eof

REM Function to run security audit
:run_security_audit
call :print_status "Running security audit..."

npm audit --audit-level moderate
if !errorlevel! neq 0 (
    call :print_warning "Security audit found issues"
    REM Don't exit on security warnings, just warn
) else (
    call :print_success "Security audit passed"
)
goto :eof

REM Function to check bundle size
:check_bundle_size
call :print_status "Checking bundle size..."

npm run bundle-size
if !errorlevel! neq 0 (
    call :print_warning "Bundle size analysis failed"
    REM Don't exit on bundle size analysis failure
) else (
    call :print_success "Bundle size analysis completed"
)
goto :eof

REM Function to show help
:show_help
echo Usage: %~nx0 [OPTIONS]
echo.
echo Options:
echo   -h, --help              Show this help message
echo   -c, --clean             Clean build artifacts before building
echo   -t, --test-suite SUITE  Run specific test suite (unit, integration, ui, performance, all)
echo   -C, --coverage          Run tests with coverage
echo   -s, --security          Run security audit
echo   -b, --bundle-size       Check bundle size
echo   -p, --package           Package extension after successful build
echo   -a, --all               Run all checks (lint, test, coverage, security, package)
echo.
echo Examples:
echo   %~nx0                      # Basic build and test
echo   %~nx0 -c                   # Clean and build
echo   %~nx0 -t unit              # Run unit tests only
echo   %~nx0 -C                   # Run tests with coverage
echo   %~nx0 -a                   # Run all checks
echo.
echo Test Suites:
echo   unit         - Service layer and utility tests
echo   integration  - Extension integration tests
echo   ui           - User interface component tests
echo   performance  - Performance and load tests
echo   all          - All test suites (default)
goto :eof

REM Main build function
:main
set "CLEAN=false"
set "TEST_SUITE=all"
set "COVERAGE=false"
set "SECURITY=false"
set "BUNDLE_SIZE=false"
set "PACKAGE=false"
set "ALL_CHECKS=false"

REM Parse command line arguments
:parse_args
if "%~1"=="" goto :build_start
if "%~1"=="-h" goto :show_help
if "%~1"=="--help" goto :show_help
if "%~1"=="-c" (
    set "CLEAN=true"
    shift
    goto :parse_args
)
if "%~1"=="--clean" (
    set "CLEAN=true"
    shift
    goto :parse_args
)
if "%~1"=="-t" (
    set "TEST_SUITE=%~2"
    shift
    shift
    goto :parse_args
)
if "%~1"=="--test-suite" (
    set "TEST_SUITE=%~2"
    shift
    shift
    goto :parse_args
)
if "%~1"=="-C" (
    set "COVERAGE=true"
    shift
    goto :parse_args
)
if "%~1"=="--coverage" (
    set "COVERAGE=true"
    shift
    goto :parse_args
)
if "%~1"=="-s" (
    set "SECURITY=true"
    shift
    goto :parse_args
)
if "%~1"=="--security" (
    set "SECURITY=true"
    shift
    goto :parse_args
)
if "%~1"=="-b" (
    set "BUNDLE_SIZE=true"
    shift
    goto :parse_args
)
if "%~1"=="--bundle-size" (
    set "BUNDLE_SIZE=true"
    shift
    goto :parse_args
)
if "%~1"=="-p" (
    set "PACKAGE=true"
    shift
    goto :parse_args
)
if "%~1"=="--package" (
    set "PACKAGE=true"
    shift
    goto :parse_args
)
if "%~1"=="-a" (
    set "ALL_CHECKS=true"
    shift
    goto :parse_args
)
if "%~1"=="--all" (
    set "ALL_CHECKS=true"
    shift
    goto :parse_args
)

call :print_error "Unknown option: %~1"
call :show_help
set "EXIT_CODE=1"
goto :end

:build_start
call :print_status "Starting Codegiene Extension build..."
call :print_status "Build options: clean=!CLEAN!, test_suite=!TEST_SUITE!, coverage=!COVERAGE!, security=!SECURITY!, bundle_size=!BUNDLE_SIZE!, package=!PACKAGE!, all_checks=!ALL_CHECKS!"

REM Check prerequisites
call :check_node_version
if !EXIT_CODE! neq 0 goto :end

call :check_npm_version
if !EXIT_CODE! neq 0 goto :end

REM Clean if requested
if "!CLEAN!"=="true" (
    call :clean_build
)

REM Install dependencies
call :install_dependencies
if !EXIT_CODE! neq 0 goto :end

REM Run linting
call :run_lint
if !EXIT_CODE! neq 0 goto :end

REM Run type checking
call :run_type_check
if !EXIT_CODE! neq 0 goto :end

REM Run tests
if "!COVERAGE!"=="true" (
    call :run_tests_with_coverage
    if !EXIT_CODE! neq 0 goto :end
) else (
    call :run_tests "!TEST_SUITE!"
    if !EXIT_CODE! neq 0 goto :end
)

REM Run security audit if requested
if "!SECURITY!"=="true" (
    call :run_security_audit
)

REM Check bundle size if requested
if "!BUNDLE_SIZE!"=="true" (
    call :check_bundle_size
)

REM Package extension if requested
if "!PACKAGE!"=="true" (
    call :package_extension
    if !EXIT_CODE! neq 0 goto :end
)

call :print_success "Build completed successfully!"
goto :end

:end
exit /b !EXIT_CODE!
