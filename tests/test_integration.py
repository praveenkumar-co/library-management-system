"""Integration tests: service + repository + SQLite database working together."""

from datetime import date

import pytest
from library.services import LibraryError


@pytest.fixture
def loaded(svc):
    svc.add_book(101, "Software Engineering", "Pressman")
    svc.add_book(102, "Operating Systems", "Galvin")
    svc.add_book(103, "Databases", "Silberschatz")
    svc.add_book(104, "Python", "Rao")
    svc.add_student(2001, "Aarav", "aarav@jss.edu")
    svc.add_student(2002, "Diya", "diya@jss.edu")
    return svc


def test_search_by_title_and_author(loaded):
    assert len(loaded.search_books("software")) == 1
    assert len(loaded.search_books("Galvin")) == 1
    assert loaded.search_books("nonexistent") == []


def test_issue_marks_book_issued_and_creates_loan(loaded):
    _, due = loaded.issue_book(101, 2001, date(2026, 10, 1))
    assert due == date(2026, 10, 15)
    assert loaded.repo.get_book(101)["status"] == "Issued"
    assert loaded.repo.count_open_loans(2001) == 1


def test_issued_book_cannot_be_issued_again(loaded):
    loaded.issue_book(101, 2001, date(2026, 10, 1))
    with pytest.raises(LibraryError, match="not available"):
        loaded.issue_book(101, 2002, date(2026, 10, 1))


def test_issue_limit_of_three_books(loaded):
    for bid in (101, 102, 103):
        loaded.issue_book(bid, 2001, date(2026, 10, 1))
    with pytest.raises(LibraryError, match="limit"):
        loaded.issue_book(104, 2001, date(2026, 10, 1))


def test_return_updates_book_and_charges_fine(loaded):
    loaded.issue_book(101, 2001, date(2026, 10, 1))
    fine = loaded.return_book(101, date(2026, 10, 20))
    assert fine == 10
    assert loaded.repo.get_book(101)["status"] == "Available"
    assert loaded.repo.count_open_loans(2001) == 0


def test_return_without_loan_rejected(loaded):
    with pytest.raises(LibraryError):
        loaded.return_book(101, date(2026, 10, 20))


def test_overdue_detection(loaded):
    loaded.issue_book(101, 2001, date(2026, 10, 1))
    assert len(loaded.overdue_books(date(2026, 10, 14))) == 0
    assert len(loaded.overdue_books(date(2026, 10, 20))) == 1


def test_issued_book_cannot_be_deleted(loaded):
    loaded.issue_book(101, 2001, date(2026, 10, 1))
    with pytest.raises(LibraryError):
        loaded.delete_book(101)


def test_issue_unknown_student_rejected(loaded):
    with pytest.raises(LibraryError, match="Student"):
        loaded.issue_book(101, 9999, date(2026, 10, 1))
