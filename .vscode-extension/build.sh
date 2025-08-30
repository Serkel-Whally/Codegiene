#!/bin/bash

# Codegiene Extension Build Script
# This script builds, tests, and packages the VS Code extension

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check Node.js version
check_node_version() {
    if ! command_exists node; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    local node_version=$(node --version | cut -d'v' -f2)
    local major_version=$(echo $node_version | cut -d'.' -f1)
    
    if [ "$major_version" -lt 16 ]; then
        print_error "Node.js version 16 or higher is required. Current version: $node_version"
        exit 1
    fi
    
    print_success "Node.js version $node_version is compatible"
}

# Function to check npm version
check_npm_version() {
    if ! command_exists npm; then
        print_error "npm is not installed"
        exit 1
    fi
    
    local npm_version=$(npm --version)
    print_success "npm version $npm_version"
}

# Function to clean build artifacts
clean_build() {
    print_status "Cleaning build artifacts..."
    
    if [ -d "out" ]; then
        rm -rf out
        print_success "Cleaned out directory"
    fi
    
    if [ -d "coverage" ]; then
        rm -rf coverage
        print_success "Cleaned coverage directory"
    fi
    
    if [ -d ".nyc_output" ]; then
        rm -rf .nyc_output
        print_success "Cleaned NYC output directory"
    fi
    
    if [ -f "*.vsix" ]; then
        rm -f *.vsix
        print_success "Cleaned VSIX packages"
    fi
}

# Function to install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_success "Dependencies installed"
}

# Function to run linting
run_lint() {
    print_status "Running ESLint..."
    
    if npm run lint; then
        print_success "Linting passed"
    else
        print_error "Linting failed"
        exit 1
    fi
}

# Function to run type checking
run_type_check() {
    print_status "Running TypeScript compilation..."
    
    if npm run compile; then
        print_success "TypeScript compilation successful"
    else
        print_error "TypeScript compilation failed"
        exit 1
    fi
}

# Function to run tests
run_tests() {
    local test_suite=${1:-"all"}
    
    print_status "Running tests (suite: $test_suite)..."
    
    case $test_suite in
        "unit")
            if npm run test:unit; then
                print_success "Unit tests passed"
            else
                print_error "Unit tests failed"
                exit 1
            fi
            ;;
        "integration")
            if npm run test:integration; then
                print_success "Integration tests passed"
            else
                print_error "Integration tests failed"
                exit 1
            fi
            ;;
        "ui")
            if npm run test:ui; then
                print_success "UI tests passed"
            else
                print_error "UI tests failed"
                exit 1
            fi
            ;;
        "performance")
            if npm run test:performance; then
                print_success "Performance tests passed"
            else
                print_error "Performance tests failed"
                exit 1
            fi
            ;;
        "all")
            if npm run test; then
                print_success "All tests passed"
            else
                print_error "Tests failed"
                exit 1
            fi
            ;;
        *)
            print_error "Unknown test suite: $test_suite"
            exit 1
            ;;
    esac
}

# Function to run tests with coverage
run_tests_with_coverage() {
    print_status "Running tests with coverage..."
    
    if npm run test:coverage; then
        print_success "Tests with coverage completed"
        
        # Check coverage thresholds
        if [ -f "coverage/lcov.info" ]; then
            local coverage=$(grep -o 'lines\.\.\.: [0-9.]*%' coverage/lcov.info | head -1 | cut -d' ' -f2 | cut -d'%' -f1)
            print_status "Code coverage: ${coverage}%"
            
            if (( $(echo "$coverage >= 80" | bc -l) )); then
                print_success "Coverage threshold met (>= 80%)"
            else
                print_warning "Coverage threshold not met (>= 80%)"
            fi
        fi
    else
        print_error "Tests with coverage failed"
        exit 1
    fi
}

# Function to package extension
package_extension() {
    print_status "Packaging extension..."
    
    if npm run package; then
        print_success "Extension packaged successfully"
        
        # List generated packages
        if ls *.vsix 1> /dev/null 2>&1; then
            print_status "Generated packages:"
            ls -la *.vsix
        fi
    else
        print_error "Extension packaging failed"
        exit 1
    fi
}

# Function to run security audit
run_security_audit() {
    print_status "Running security audit..."
    
    if npm audit --audit-level moderate; then
        print_success "Security audit passed"
    else
        print_warning "Security audit found issues"
        # Don't exit on security warnings, just warn
    fi
}

# Function to check bundle size
check_bundle_size() {
    print_status "Checking bundle size..."
    
    if npm run bundle-size; then
        print_success "Bundle size analysis completed"
    else
        print_warning "Bundle size analysis failed"
        # Don't exit on bundle size analysis failure
    fi
}

# Function to show help
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -h, --help              Show this help message"
    echo "  -c, --clean             Clean build artifacts before building"
    echo "  -t, --test-suite SUITE  Run specific test suite (unit, integration, ui, performance, all)"
    echo "  -C, --coverage          Run tests with coverage"
    echo "  -s, --security          Run security audit"
    echo "  -b, --bundle-size       Check bundle size"
    echo "  -p, --package           Package extension after successful build"
    echo "  -a, --all               Run all checks (lint, test, coverage, security, package)"
    echo ""
    echo "Examples:"
    echo "  $0                      # Basic build and test"
    echo "  $0 -c                   # Clean and build"
    echo "  $0 -t unit              # Run unit tests only"
    echo "  $0 -C                   # Run tests with coverage"
    echo "  $0 -a                   # Run all checks"
    echo ""
    echo "Test Suites:"
    echo "  unit         - Service layer and utility tests"
    echo "  integration  - Extension integration tests"
    echo "  ui           - User interface component tests"
    echo "  performance  - Performance and load tests"
    echo "  all          - All test suites (default)"
}

# Main build function
main() {
    local clean=false
    local test_suite="all"
    local coverage=false
    local security=false
    local bundle_size=false
    local package=false
    local all_checks=false
    
    # Parse command line arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -c|--clean)
                clean=true
                shift
                ;;
            -t|--test-suite)
                test_suite="$2"
                shift 2
                ;;
            -C|--coverage)
                coverage=true
                shift
                ;;
            -s|--security)
                security=true
                shift
                ;;
            -b|--bundle-size)
                bundle_size=true
                shift
                ;;
            -p|--package)
                package=true
                shift
                ;;
            -a|--all)
                all_checks=true
                shift
                ;;
            *)
                print_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
    
    print_status "Starting Codegiene Extension build..."
    print_status "Build options: clean=$clean, test_suite=$test_suite, coverage=$coverage, security=$security, bundle_size=$bundle_size, package=$package, all_checks=$all_checks"
    
    # Check prerequisites
    check_node_version
    check_npm_version
    
    # Clean if requested
    if [ "$clean" = true ]; then
        clean_build
    fi
    
    # Install dependencies
    install_dependencies
    
    # Run linting
    run_lint
    
    # Run type checking
    run_type_check
    
    # Run tests
    if [ "$coverage" = true ] || [ "$all_checks" = true ]; then
        run_tests_with_coverage
    else
        run_tests "$test_suite"
    fi
    
    # Run security audit if requested
    if [ "$security" = true ] || [ "$all_checks" = true ]; then
        run_security_audit
    fi
    
    # Check bundle size if requested
    if [ "$bundle_size" = true ] || [ "$all_checks" = true ]; then
        check_bundle_size
    fi
    
    # Package extension if requested
    if [ "$package" = true ] || [ "$all_checks" = true ]; then
        package_extension
    fi
    
    print_success "Build completed successfully!"
}

# Run main function with all arguments
main "$@"
