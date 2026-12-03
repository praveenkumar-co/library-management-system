import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from library.database import get_connection
from library.repository import Repository
from library.services import LibraryService


@pytest.fixture
def svc():
    service = LibraryService(Repository(get_connection(":memory:")))
    service.register_librarian("Test Librarian", "lib", "secret123")
    service.login("lib", "secret123")
    return service
