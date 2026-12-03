import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";

const EMPTY_BOOK = {
  isbn: "",
  callNumber: "",
  title: "",
  author: "",
  publisher: "",
  publicationYear: new Date().getFullYear(),
  category: "Computer Science",
  shelfLocation: "",
  totalCopies: 3,
  synopsis: "",
};

export default function LibrarianPage() {
  const [tab, setTab] = useState("inventory");
  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(EMPTY_BOOK);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [booksRes, loansRes] = await Promise.all([api.get("/books"), api.get("/loans/all")]);
      setBooks(booksRes.data.books || []);
      setLoans(loansRes.data.loans || []);
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Failed to load librarian records.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await api.post("/books", form);
      setForm(EMPTY_BOOK);
      setShowAddForm(false);
      setNotice({ type: "success", text: "New volume added to catalog." });
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not catalog book.");
    } finally {
      setSaving(false);
    }
  };

  const adjustCopies = async (book, delta) => {
    setNotice(null);
    try {
      await api.put(`/books/${book._id}`, { totalCopies: book.totalCopies + delta });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Cannot adjust copy count.",
      });
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (!window.confirm("Remove this volume permanently from the catalog?")) return;
    setNotice(null);
    try {
      await api.delete(`/books/${bookId}`);
      setNotice({ type: "success", text: "Volume removed from catalog." });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Cannot delete book.",
      });
    }
  };

  const handleProcessReturn = async (loanId) => {
    setNotice(null);
    try {
      await api.post(`/loans/${loanId}/return`);
      setNotice({ type: "success", text: "Book checked in successfully." });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Failed to process check-in.",
      });
    }
  };

  const activeLoanCount = loans.filter((l) => l.status === "issued").length;

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#171717] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#8C2D19]">
              Staff Administration · {books.length} Titles · {activeLoanCount} Checked Out
            </p>
            <h1 className="font-serif-editorial mt-2 text-4xl font-medium text-[#171717]">
              Librarian Console
            </h1>
          </div>

          <button
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 bg-[#171717] px-4 py-2.5 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#8C2D19]"
          >
            <Plus className="h-4 w-4" />
            {showAddForm ? "Close Entry Form" : "Catalog New Volume"}
          </button>
        </div>

        {notice && (
          <div
            className={`mt-6 flex items-center justify-between border-l-2 px-4 py-3 text-sm ${
              notice.type === "error"
                ? "border-[#8C2D19] bg-[#8C2D19]/8 text-[#8C2D19]"
                : "border-[#1B4332] bg-[#1B4332]/8 text-[#1B4332]"
            }`}
          >
            <span>{notice.text}</span>
            <button
              onClick={() => setNotice(null)}
              className="font-mono-tabular ml-4 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Add Book Form */}
        {showAddForm && (
          <section className="mt-8 border-b border-[#171717] pb-8">
            <h2 className="font-serif-editorial text-2xl font-medium text-[#171717]">
              New Catalog Entry
            </h2>

            {formError && (
              <div className="mt-4 flex items-center gap-2 border-l-2 border-[#8C2D19] bg-[#8C2D19]/8 px-3.5 py-2.5 text-sm text-[#8C2D19]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleAddBook} className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Book Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Clean Architecture"
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  ISBN-13 *
                </label>
                <input
                  required
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  placeholder="978-0134494166"
                  className="font-mono-tabular mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Author(s) *
                </label>
                <input
                  required
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  placeholder="Robert C. Martin"
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Category *
                </label>
                <input
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Software Engineering"
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Call Number
                </label>
                <input
                  value={form.callNumber}
                  onChange={(e) => setForm({ ...form, callNumber: e.target.value })}
                  placeholder="QA76.75 .M37"
                  className="font-mono-tabular mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Publisher
                </label>
                <input
                  value={form.publisher}
                  onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                  placeholder="Pearson"
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Shelf Location
                </label>
                <input
                  value={form.shelfLocation}
                  onChange={(e) => setForm({ ...form, shelfLocation: e.target.value })}
                  placeholder="Floor 2 · Stack D-05"
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Total Copies *
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={form.totalCopies}
                  onChange={(e) => setForm({ ...form, totalCopies: Number(e.target.value) })}
                  className="font-mono-tabular mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  Synopsis
                </label>
                <input
                  value={form.synopsis}
                  onChange={(e) => setForm({ ...form, synopsis: e.target.value })}
                  placeholder="Brief archival summary of the volume..."
                  className="mt-1 w-full border-b border-[#CFC9BC] bg-transparent py-2 text-sm outline-none focus:border-[#171717]"
                />
              </div>

              <div className="flex justify-end gap-3 sm:col-span-2 lg:col-span-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="border border-[#CFC9BC] px-4 py-2 text-xs font-medium text-[#4A4945]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#8C2D19] px-5 py-2 text-xs font-medium text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Add to Catalog"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="mt-8 flex gap-6 border-b border-[#E5E1D8]">
          <button
            onClick={() => setTab("inventory")}
            className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
              tab === "inventory"
                ? "border-[#8C2D19] text-[#171717]"
                : "border-transparent text-[#6B6A66] hover:text-[#171717]"
            }`}
          >
            Catalog Inventory ({books.length})
          </button>
          <button
            onClick={() => setTab("circulation")}
            className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
              tab === "circulation"
                ? "border-[#8C2D19] text-[#171717]"
                : "border-transparent text-[#6B6A66] hover:text-[#171717]"
            }`}
          >
            All Campus Loans ({loans.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#78756E]">
            Loading records...
          </div>
        ) : tab === "inventory" ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-sm">
              <thead>
                <tr className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  <th className="py-3.5 pr-4 font-medium">Title & Author</th>
                  <th className="px-4 py-3.5 font-medium">Call No. / ISBN</th>
                  <th className="px-4 py-3.5 font-medium">Shelf</th>
                  <th className="px-4 py-3.5 font-medium">Availability</th>
                  <th className="py-3.5 pl-4 text-right font-medium">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {books.map((book) => (
                  <tr key={book._id}>
                    <td className="py-4 pr-4">
                      <div className="font-serif-editorial text-lg font-medium text-[#171717]">
                        {book.title}
                      </div>
                      <div className="text-xs text-[#6B6A66]">{book.author}</div>
                    </td>
                    <td className="font-mono-tabular px-4 py-4 text-xs text-[#4A4945]">
                      <div className="text-[#8C2D19]">{book.callNumber}</div>
                      <div>{book.isbn}</div>
                    </td>
                    <td className="font-mono-tabular px-4 py-4 text-xs text-[#57534E]">
                      {book.shelfLocation}
                    </td>
                    <td className="font-mono-tabular px-4 py-4 text-xs">
                      <span className="font-medium text-[#171717]">
                        {book.availableCopies} / {book.totalCopies}
                      </span>
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => adjustCopies(book, -1)}
                          disabled={book.totalCopies <= 1 || book.availableCopies <= 0}
                          title="Decrease total copies"
                          className="border border-[#E5E1D8] p-1.5 text-[#4A4945] hover:bg-[#EFECE4] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => adjustCopies(book, 1)}
                          title="Increase total copies"
                          className="border border-[#E5E1D8] p-1.5 text-[#4A4945] hover:bg-[#EFECE4]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteBook(book._id)}
                          title="Remove from catalog"
                          className="border border-[#E5E1D8] p-1.5 text-[#8C2D19] hover:bg-[#8C2D19]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-sm">
              <thead>
                <tr className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6A66]">
                  <th className="py-3.5 pr-4 font-medium">Member</th>
                  <th className="px-4 py-3.5 font-medium">Volume</th>
                  <th className="px-4 py-3.5 font-medium">Due Date</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="py-3.5 pl-4 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {loans.map((loan) => (
                  <tr key={loan._id}>
                    <td className="py-4 pr-4">
                      <div className="font-medium text-[#171717]">{loan.student?.name}</div>
                      <div className="font-mono-tabular text-xs text-[#78756E]">
                        {loan.student?.libraryCardId}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-serif-editorial text-base font-medium text-[#171717]">
                        {loan.book?.title}
                      </div>
                      <div className="font-mono-tabular text-xs text-[#78756E]">
                        {loan.book?.callNumber}
                      </div>
                    </td>
                    <td className="font-mono-tabular px-4 py-4 text-xs text-[#4A4945]">
                      {new Date(loan.dueDate).toLocaleDateString()}
                    </td>
                    <td className="font-mono-tabular px-4 py-4 text-xs">
                      {loan.status === "returned" ? (
                        <span className="text-[#1B4332]">
                          Returned {loan.fineAmount > 0 ? `(₹${loan.fineAmount})` : ""}
                        </span>
                      ) : loan.overdueDays > 0 ? (
                        <span className="font-medium text-[#8C2D19]">
                          Overdue · ₹{loan.accruedFine}
                        </span>
                      ) : (
                        <span className="text-[#4A4945]">Active Loan</span>
                      )}
                    </td>
                    <td className="py-4 pl-4 text-right">
                      {loan.status === "issued" && (
                        <button
                          onClick={() => handleProcessReturn(loan._id)}
                          className="inline-flex items-center gap-1 border border-[#171717] px-3 py-1 text-xs font-medium text-[#171717] hover:bg-[#171717] hover:text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Check In
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
