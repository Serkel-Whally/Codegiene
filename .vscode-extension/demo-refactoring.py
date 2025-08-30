# Sample Python file for AI refactoring demonstration
# This file contains various code patterns that can be refactored

class ComplexCalculator:
    """A calculator class with complex methods that need refactoring."""
    
    def __init__(self):
        self.history = []
        self.current_value = 0
        self.operations_count = 0
        self.last_operation = None
        self.error_count = 0
        self.max_history_size = 100
        self.debug_mode = False
        self.cache_enabled = True
        self.cache = {}
        self.cache_hits = 0
        self.cache_misses = 0
    
    def calculate_complex_expression(self, expression):
        """A very complex method that does too many things."""
        # This method violates the single responsibility principle
        if not expression:
            self.error_count += 1
            return None
        
        # Parse expression
        tokens = expression.split()
        if len(tokens) == 0:
            self.error_count += 1
            return None
        
        # Validate tokens
        for token in tokens:
            if not self._is_valid_token(token):
                self.error_count += 1
                return None
        
        # Calculate result
        result = 0
        current_operator = '+'
        
        for token in tokens:
            if token in ['+', '-', '*', '/']:
                current_operator = token
            else:
                try:
                    value = float(token)
                    if current_operator == '+':
                        result += value
                    elif current_operator == '-':
                        result -= value
                    elif current_operator == '*':
                        result *= value
                    elif current_operator == '/':
                        if value == 0:
                            self.error_count += 1
                            return None
                        result /= value
                except ValueError:
                    self.error_count += 1
                    return None
        
        # Update history
        self.history.append({
            'expression': expression,
            'result': result,
            'timestamp': self._get_timestamp()
        })
        
        # Limit history size
        if len(self.history) > self.max_history_size:
            self.history.pop(0)
        
        # Update statistics
        self.operations_count += 1
        self.current_value = result
        self.last_operation = expression
        
        # Cache result if enabled
        if self.cache_enabled:
            self.cache[expression] = result
        
        # Debug logging
        if self.debug_mode:
            print(f"Calculated: {expression} = {result}")
        
        return result
    
    def _is_valid_token(self, token):
        """Check if a token is valid."""
        if token in ['+', '-', '*', '/']:
            return True
        try:
            float(token)
            return True
        except ValueError:
            return False
    
    def _get_timestamp(self):
        """Get current timestamp."""
        import time
        return time.time()
    
    def get_statistics(self):
        """Get calculator statistics."""
        return {
            'operations_count': self.operations_count,
            'error_count': self.error_count,
            'cache_hits': self.cache_hits,
            'cache_misses': self.cache_misses,
            'history_size': len(self.history),
            'current_value': self.current_value
        }
    
    def clear_history(self):
        """Clear calculation history."""
        self.history.clear()
    
    def get_last_result(self):
        """Get the last calculation result."""
        if self.history:
            return self.history[-1]['result']
        return None

# Global variables that could be refactored
global_calculator = ComplexCalculator()
global_settings = {
    'debug_mode': False,
    'cache_enabled': True,
    'max_history_size': 100
}

def process_calculations(expressions):
    """Process multiple calculations."""
    results = []
    for expr in expressions:
        result = global_calculator.calculate_complex_expression(expr)
        results.append(result)
    return results

def main():
    """Main function with complex logic."""
    # This function has too many responsibilities
    print("Calculator Demo")
    
    # Initialize calculator
    calc = ComplexCalculator()
    
    # Test expressions
    test_expressions = [
        "5 + 3",
        "10 - 4",
        "6 * 7",
        "20 / 4",
        "2 + 3 * 4"
    ]
    
    # Process expressions
    for expr in test_expressions:
        result = calc.calculate_complex_expression(expr)
        print(f"{expr} = {result}")
    
    # Show statistics
    stats = calc.get_statistics()
    print(f"Statistics: {stats}")
    
    # Process multiple expressions
    batch_results = process_calculations(test_expressions)
    print(f"Batch results: {batch_results}")

if __name__ == "__main__":
    main()
