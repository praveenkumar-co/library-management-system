import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Check, MapPin, Search } from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";
import BookDrawer from "../components/BookDrawer";

const SPINE_COLORS = {
  Algorithms: "bg-[#1B4332]",
  "Distributed Systems": "bg-[#1E3A5F]",
  Systems: "bg-[#5C3A21]",
  "Software Engineering": "bg-[#8C2D19]",
  Databases: "bg-[#3F3F46]",
  Networking: "bg-[#0F766E]",
  "Computer Science": "bg-[#4338CA]",
};

export default function CatalogPage() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalTitles: 0,
    totalCopies: 0,
    availableCopies: 0,
    myActiveLoans: 0,
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await api.get("/books", {
        params: {
          search: search.trim() || undefined,
          category: category === "All" ? undefined : category,
          availableOnly: availableOnly ? "true" : undefined,
        },
      });
      setBooks(res.data.books || []);
      setCategories(res.data.categories || []);
      setStats(res.data.stats || {});

      setSelectedBook((current) => {
        if (!current) return null;
        return (res.data.books || []).find((b) => b._id === current._id) || null;
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Failed to load library catalog.",
      });
    } finally {
      setLoading(false);
    }
  }, [search, category, availableOnly]);

  useEffect(() => {
    const timer = setTimeout(fetchCatalog, 180);
    return () => clearTimeout(timer);
  }, [fetchCatalog]);

  const handleIssue = async (bookId) => {
    setBusyId(bookId);
    setNotice(null);
    try {
      const res = await api.post("/loans/issue", { bookId });
      const dueStr = new Date(res.data.loan.dueDate).toLocaleDateString();
      setNotice({
        type: "success",
        text: `Issued "${res.data.loan.book.title}". Due back by ${dueStr}.`,
      });
      await fetchCatalog();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not issue book.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReturn = async (loanId) => {
    setBusyId(loanId);
    setNotice(null);
    try {
      const res = await api.post(`/loans/${loanId}/return`);
      const fineText =
        res.data.fineAmount > 0
          ? ` Late return fine recorded: ₹${res.data.fineAmount}.`
          : " Returned within due date.";
      setNotice({
        type: "success",
        text: `Returned "${res.data.loan.book.title}".${fineText}`,
      });
      await fetchCatalog();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not return book.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        {/* Editorial Masthead + Inline Typographic Ledger (Zero boxy KPI grids) */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#171717] pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#8C2D19]">
              Central Stacks · Open Access
            </p>
            <h1 className="font-serif-editorial mt-2 text-4xl font-medium tracking-tight text-[#171717] sm:text-5xl">
              Library Catalog
            </h1>
          </div>

          <div className="flex flex-wrap items-center divide-x divide-[#D6D0C4] text-sm">
            <div className="pr-5">
              <span className="font-mono-tabular text-xl font-medium text-[#171717]">
                {stats.totalTitles}
              </span>
              <span className="ml-1.5 text-xs text-[#6B6A66]">Titles</span>
            </div>
            <div className="px-5">
              <span className="font-mono-tabular text-xl font-medium text-[#1B4332]">
                {stats.availableCopies}
              </span>
              <span className="ml-1.5 text-xs text-[#6B6A66]">
                / {stats.totalCopies} On Shelf
              </span>
            </div>
            <div className="pl-5">
              <span className="font-mono-tabular text-xl font-medium text-[#8C2D19]">
                {stats.myActiveLoans}
              </span>
              <span className="ml-1.5 text-xs text-[#6B6A66]">Borrowed by You</span>
            </div>
          </div>
        </div>

        {/* Notice Banner */}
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

        {/* Search & Subject Filter Ribbon */}
        <div className="mt-8 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#78756E]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by book title, author, ISBN, or call number..."
                className="w-full border-b border-[#CFC9BC] bg-transparent py-2.5 pr-4 pl-7 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#8E8A80] focus:border-[#171717]"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4A4945] select-none">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1B4332]"
              />
              Show available on shelf only
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E1D8] pb-4">
            {["All", ...categories].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? "bg-[#171717] text-[#FAF8F4]"
                    : "text-[#6B6A66] hover:bg-[#EFECE4] hover:text-[#171717]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Archival Catalog Ledger List (Editorial Rows, NOT boxy cards) */}
        {loading ? (
          <div className="py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#78756E]">
            Loading catalog index...
          </div>
        ) : books.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-serif-editorial text-2xl text-[#4A4945]">
              No matching volumes found in the stacks.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
                setAvailableOnly(false);
              }}
              className="mt-3 text-xs font-medium text-[#8C2D19] underline underline-offset-4"
            >
              Reset catalog filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E1D8]">
            {books.map((book) => {
              const spineClass = SPINE_COLORS[book.category] || "bg-[#171717]";
              const isBusy = Boolean(busyId) && (busyId === book._id || busyId === book.myLoanId);

              return (
                <div
                  key={book._id}
                  onClick={() => setSelectedBook(book)}
                  className="group relative flex cursor-pointer flex-col justify-between gap-4 py-5 pl-5 transition-colors hover:bg-[#F3EFE6]/70 md:flex-row md:items-center"
                >
                  {/* Tactile Book Spine Strip */}
                  <span className={`absolute top-4 bottom-4 left-0 w-1 ${spineClass}`} />

                  <div className="min-w-0 flex-1 pr-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono-tabular text-[11px] font-medium text-[#8C2D19]">
                        {book.callNumber}
                      </span>
                      <span className="text-[#CFC9BC]">·</span>
                      <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6A66]">
                        {book.category}
                      </span>
                      <span className="text-[#CFC9BC]">·</span>
                      <span className="font-mono-tabular text-[11px] text-[#78756E]">
                        ISBN {book.isbn}
                      </span>
                    </div>

                    <h2 className="font-serif-editorial mt-1.5 text-xl font-medium text-[#171717] transition-colors group-hover:text-[#8C2D19] sm:text-2xl">
                      {book.title}
                    </h2>

                    <p className="mt-0.5 text-sm text-[#57534E]">
                      {book.author}{" "}
                      <span className="font-mono-tabular text-xs text-[#8E8A80]">
                        ({book.publicationYear})
                      </span>
                    </p>
                  </div>

                  <div
                    className="flex shrink-0 items-center justify-between gap-6 md:justify-end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-left md:text-right">
                      <div className="flex items-center gap-1.5 md:justify-end">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            book.availableCopies > 0 ? "bg-[#1B4332]" : "bg-[#8C2D19]"
                          }`}
                        />
                        <span className="font-mono-tabular text-xs font-medium text-[#171717]">
                          {book.availableCopies}/{book.totalCopies} Available
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-[#78756E] md:justify-end">
                        <MapPin className="h-3 w-3" />
                        <span>{book.shelfLocation}</span>
                      </div>
                    </div>

                    {book.issuedToMe ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReturn(book.myLoanId)}
                        className="inline-flex min-w-[120px] items-center justify-center gap-1.5 border border-[#1B4332] bg-[#1B4332]/8 px-3.5 py-2 text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-white disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {isBusy ? "Returning..." : "Return Book"}
                      </button>
                    ) : book.availableCopies > 0 ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleIssue(book._id)}
                        className="inline-flex min-w-[120px] items-center justify-center gap-1.5 bg-[#171717] px-3.5 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#8C2D19] disabled:opacity-50"
                      >
                        {isBusy ? "Issuing..." : "Issue Book"}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="font-mono-tabular inline-flex min-w-[120px] items-center justify-center border border-[#E5E1D8] px-3.5 py-2 text-xs text-[#8E8A80]">
                        Checked Out
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BookDrawer
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onIssue={handleIssue}
        onReturn={handleReturn}
        busyId={busyId}
      />
    </div>
  );
}
