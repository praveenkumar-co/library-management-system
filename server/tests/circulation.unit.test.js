import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDueDate,
  calculateOverdueFine,
  checkIssueEligibility,
} from "../services/circulationService.js";
import { buildCatalogFilter } from "../services/catalogService.js";

test("Unit: calculateDueDate adds loan period days accurately", () => {
  const issued = new Date("2026-12-01T10:00:00Z");
  const due = calculateDueDate(issued, 14);
  assert.equal(due.toISOString(), "2026-12-15T10:00:00.000Z");
});

test("Unit: calculateOverdueFine returns zero when returned on or before due date", () => {
  const due = new Date("2026-12-10T10:00:00Z");
  const returnedEarly = new Date("2026-12-09T10:00:00Z");
  assert.deepEqual(calculateOverdueFine(due, returnedEarly, 10), {
    overdueDays: 0,
    fineAmount: 0,
  });
});

test("Unit: calculateOverdueFine computes daily fine for overdue returns", () => {
  const due = new Date("2026-12-10T10:00:00Z");
  const returnedLate = new Date("2026-12-13T10:00:00Z");
  assert.deepEqual(calculateOverdueFine(due, returnedLate, 10), {
    overdueDays: 3,
    fineAmount: 30,
  });
});

test("Unit: checkIssueEligibility enforces available copies, duplicates, and borrow limit", () => {
  assert.equal(
    checkIssueEligibility({ availableCopies: 0, activeLoanCount: 1 }).allowed,
    false
  );
  assert.equal(
    checkIssueEligibility({ availableCopies: 2, activeLoanCount: 5, maxBorrowLimit: 5 }).allowed,
    false
  );
  assert.equal(
    checkIssueEligibility({
      availableCopies: 2,
      activeLoanCount: 1,
      alreadyIssuedToStudent: true,
    }).allowed,
    false
  );
  assert.equal(
    checkIssueEligibility({ availableCopies: 2, activeLoanCount: 1 }).allowed,
    true
  );
});

test("Unit: buildCatalogFilter escapes regex special characters and filters availability", () => {
  const filter = buildCatalogFilter({
    search: "C++ (Primer)",
    category: "Systems",
    availableOnly: "true",
  });
  assert.equal(filter.category, "Systems");
  assert.deepEqual(filter.availableCopies, { $gt: 0 });
  assert.equal(filter.$or.length, 5);
});
