"""Unit tests: individual functions of the business logic layer."""

from datetime import date

import pytest
from library.database import get_connection
from library.repository import Repository
from library.services import (
    LibraryError,
    LibraryService,
    hash_password,
    verify_password,
)


def test_password_hash_verifies_correct_password():
    stored = hash_password("secret123")
    assert verify_password("secret123", stored)


def test_password_hash_rejects_wrong_password():
    assert not verify_password("wrong", hash_password("secret123"))


def test_fine_zero_when_returned_on_due_date():
    assert LibraryService.calculate_fine(date(2026, 10, 15), date(2026, 10, 15)) == 0


def test_fine_zero_when_returned_early():
    assert LibraryService.calculate_fine(date(2026, 10, 15), date(2026, 10, 10)) == 0


def test_fine_five_days_late():
    assert LibraryService.calculate_fine(date(2026, 10, 15), date(2026, 10, 20)) == 10


def test_short_password_rejected():
    s = LibraryService(Repository(get_connection()))
    with pytest.raises(LibraryError):
        s.register_librarian("A", "a", "123")


def test_add_book_requires_login():
    s = LibraryService(Repository(get_connection()))
    with pytest.raises(LibraryError, match="Access denied"):
        s.add_book(1, "T", "A")


def test_add_book_rejects_empty_title(svc):
    with pytest.raises(LibraryError):
        svc.add_book(1, "  ", "Author")


def test_invalid_email_rejected(svc):
    with pytest.raises(LibraryError):
        svc.add_student(1, "Name", "not-an-email")
