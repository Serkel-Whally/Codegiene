#!/usr/bin/env python3
"""
Demo Python file for testing Codegiene VS Code extension.
This file contains intentional issues to demonstrate the analyzer capabilities.
"""

import os
import sys
from typing import List, Dict, Any

# Intentional style issues
def bad_function_name():  # pylint: disable=C0103
    """Function with bad naming convention."""
    x = 1  # pylint: disable=C0103
    y = 2  # pylint: disable=C0103
    return x + y

# Intentional complexity issue
def complex_function(param1: int, param2: int, param3: int, param4: int, param5: int) -> int:
    """Function with too many parameters."""
    result = 0
    if param1 > 0:
        if param2 > 0:
            if param3 > 0:
                if param4 > 0:
                    if param5 > 0:
                        result = param1 + param2 + param3 + param4 + param5
                    else:
                        result = param1 + param2 + param3 + param4
                else:
                    result = param1 + param2 + param3
            else:
                result = param1 + param2
        else:
            result = param1
    return result

# Intentional security issue
def insecure_function():
    """Function with potential security issues."""
    user_input = input("Enter password: ")  # bandit: B322
    eval(user_input)  # bandit: B307
    os.system(f"echo {user_input}")  # bandit: B605

# Intentional unused imports
import json  # pylint: disable=W0611
import re   # pylint: disable=W0611

# Main execution
if __name__ == "__main__":
    print("Running demo...")
    bad_function_name()
    complex_function(1, 2, 3, 4, 5)
    # insecure_function()  # Commented out for safety
