"""Domain errors. Their messages are written for the API caller and are safe to return."""


class DomainError(Exception):
    """Base class: a request the domain refuses, with a human-readable reason."""


class AuthenticationError(DomainError):
    """The caller could not be identified."""


class PermissionDeniedError(DomainError):
    """The caller is identified but not allowed to do this."""


class NotFoundError(DomainError):
    """The requested resource does not exist."""


class ConflictError(DomainError):
    """The request clashes with existing data (for example a duplicate key)."""


class BusinessRuleError(DomainError):
    """The request breaks a business rule (for example booking a past event)."""
