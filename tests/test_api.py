"""Flask REST API end-to-end integration tests backed by SQLite."""

import pytest
from api.index import create_app


@pytest.fixture
def client(tmp_path):
    db_file = str(tmp_path / "test_library.db")
    app = create_app(db_path=db_file, auto_seed=True)
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_auth_guard(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["database"] == "sqlite"

    unauth = client.get("/api/books")
    assert unauth.status_code == 401


def test_student_login_search_issue_and_return_flow(client):
    login_res = client.post(
        "/api/auth/login",
        json={"email": "student@library.edu", "password": "Password@123"},
    )
    assert login_res.status_code == 200
    token = login_res.get_json()["token"]

    # Catalog search
    books_res = client.get("/api/books?search=Design+Patterns", headers=_auth_header(token))
    assert books_res.status_code == 200
    book = books_res.get_json()["books"][0]
    initial_avail = book["availableCopies"]
    assert book["issuedToMe"] is False

    # Student already has 2 seeded loans; issuing 3rd succeeds
    issue_res = client.post(
        "/api/loans/issue",
        json={"bookId": book["bookId"]},
        headers=_auth_header(token),
    )
    assert issue_res.status_code == 201
    assert issue_res.get_json()["availableCopies"] == initial_avail - 1
    loan_id = issue_res.get_json()["loan"]["_id"]

    # Duplicate issue of same book blocked (409)
    dup_res = client.post(
        "/api/loans/issue",
        json={"bookId": book["bookId"]},
        headers=_auth_header(token),
    )
    assert dup_res.status_code == 409

    # Return book
    ret_res = client.post(f"/api/loans/{loan_id}/return", headers=_auth_header(token))
    assert ret_res.status_code == 200
    assert ret_res.get_json()["fineAmount"] == 0


def test_librarian_catalog_management_and_validation(client):
    login_res = client.post(
        "/api/auth/login",
        json={"email": "librarian@library.edu", "password": "Password@123"},
    )
    assert login_res.status_code == 200
    token = login_res.get_json()["token"]

    # Add book
    add_res = client.post(
        "/api/books",
        json={
            "isbn": "978-0134494166",
            "title": "Clean Architecture",
            "author": "Robert C. Martin",
            "category": "Software Engineering",
            "totalCopies": 2,
        },
        headers=_auth_header(token),
    )
    assert add_res.status_code == 201
    book_id = add_res.get_json()["book"]["bookId"]

    # Reject totalCopies < 1
    bad_res = client.put(
        f"/api/books/{book_id}",
        json={"totalCopies": 0},
        headers=_auth_header(token),
    )
    assert bad_res.status_code == 400

    # Delete newly added book
    del_res = client.delete(f"/api/books/{book_id}", headers=_auth_header(token))
    assert del_res.status_code == 200
