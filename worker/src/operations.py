"""
Text processing operations for AI Task Platform.
Each function takes a string input and returns the processed result.
"""

import logging

logger = logging.getLogger("worker.operations")


def uppercase(text: str) -> str:
    """Convert text to uppercase."""
    logger.info("Executing uppercase operation")
    return text.upper()


def lowercase(text: str) -> str:
    """Convert text to lowercase."""
    logger.info("Executing lowercase operation")
    return text.lower()


def reverse(text: str) -> str:
    """Reverse the input text."""
    logger.info("Executing reverse operation")
    return text[::-1]


def wordcount(text: str) -> str:
    """Count the number of words in the text."""
    logger.info("Executing word count operation")
    words = text.split()
    count = len(words)

    # Build a detailed result
    unique_words = len(set(w.lower() for w in words))
    char_count = len(text)
    char_no_spaces = len(text.replace(" ", ""))

    result = (
        f"Word Count: {count}\n"
        f"Unique Words: {unique_words}\n"
        f"Character Count: {char_count}\n"
        f"Characters (no spaces): {char_no_spaces}"
    )
    return result


# Operation registry
OPERATIONS = {
    "uppercase": uppercase,
    "lowercase": lowercase,
    "reverse": reverse,
    "wordcount": wordcount,
}


def execute_operation(operation: str, text: str) -> str:
    """
    Execute a text operation by name.

    Args:
        operation: Name of the operation to execute
        text: Input text to process

    Returns:
        Processed result string

    Raises:
        ValueError: If operation is not supported
    """
    if operation not in OPERATIONS:
        raise ValueError(
            f"Unsupported operation: {operation}. "
            f"Supported: {', '.join(OPERATIONS.keys())}"
        )

    return OPERATIONS[operation](text)
