import test, { mock } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

process.env.SKIP_DB_CONNECT = "true";

test("Integration: Library Search, Issue, Return, and Guard Flows", async (t) => {
  const { default: app } = await import("../app.js");
  const { default: User } = await import("../models/User.js");
  const { default: Book } = await import("../models/Book.js");
  const { default: Loan } = await import("../models/Loan.js");
  const { default: config } = await import("../config/env.js");

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    mock.restoreAll();
    server.close();
  });

  const student = {
    _id: "507f1f77bcf86cd799439011",
    name: "Rohan Verma",
    email: "student@library.edu",
    role: "student",
    maxBorrowLimit: 5,
  };
  const token = jwt.sign({ id: student._id, role: "student" }, config.jwtSecret);

  await t.test("GET /api/health returns 200 OK", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
  });

  await t.test("GET /api/books without token returns 401 Unauthorized", async () => {
    const res = await fetch(`${baseUrl}/api/books`);
    assert.equal(res.status, 401);
  });

  await t.test("POST /api/loans/issue issues available book and decrements inventory", async () => {
    mock.restoreAll();
    mock.method(User, "findById", () => ({ select: async () => student }));
    mock.method(Book, "findById", async () => ({
      _id: "607f1f77bcf86cd799439022",
      title: "Design Patterns",
      availableCopies: 3,
    }));
    mock.method(Loan, "countDocuments", async () => 1);
    mock.method(Loan, "findOne", async () => null);
    mock.method(Book, "findOneAndUpdate", async () => ({
      _id: "607f1f77bcf86cd799439022",
      availableCopies: 2,
    }));
    mock.method(Loan, "create", async (data) => ({
      _id: "707f1f77bcf86cd799439033",
      ...data,
    }));
    mock.method(Loan, "findById", () => ({
      populate: () => ({
        lean: async () => ({
          _id: "707f1f77bcf86cd799439033",
          status: "issued",
          book: { title: "Design Patterns" },
        }),
      }),
    }));

    const res = await fetch(`${baseUrl}/api/loans/issue`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ bookId: "607f1f77bcf86cd799439022" }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.availableCopies, 2);
  });

  await t.test("POST /api/loans/:id/return returns book and computes overdue fine", async () => {
    mock.restoreAll();
    mock.method(User, "findById", () => ({ select: async () => student }));

    const pastDue = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const loanDoc = {
      _id: "707f1f77bcf86cd799439033",
      student: student._id,
      book: "607f1f77bcf86cd799439022",
      dueDate: pastDue,
      status: "issued",
      fineAmount: 0,
      save: async () => loanDoc,
    };

    mock.method(Loan, "findById", (id) => {
      if (id === loanDoc._id) {
        // First call returns doc, second call populates
        return Object.assign(Promise.resolve(loanDoc), {
          populate: () => ({
            populate: () => ({
              lean: async () => ({
                ...loanDoc,
                status: "returned",
                fineAmount: 20,
              }),
            }),
          }),
        });
      }
      return null;
    });
    mock.method(Book, "findByIdAndUpdate", async () => ({ availableCopies: 3 }));

    const res = await fetch(`${baseUrl}/api/loans/${loanDoc._id}/return`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.overdueDays >= 2);
    assert.ok(body.fineAmount >= 20);
  });
});
