import { ArrowUpRight, BookOpen, MapPin, X } from "lucide-react";

export default function BookDrawer({ book, onClose, onIssue, onReturn, busyId }) {
  if (!book) return null;

  const isBusy = Boolean(busyId) && (busyId === book._id || busyId === book.myLoanId);
  const availRatio = book.totalCopies > 0 ? (book.availableCopies / book.totalCopies) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div
        className="flex h-full w-full max-w-lg flex-col justify-between border-l border-[#E5E1D8] bg-[#FAF8F4] p-7 shadow-2xl sm:p-9"
        role="dialog"
        aria-modal="true"
      >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-4">
            <span className="font-mono-tabular text-xs uppercase tracking-widest text-[#8C2D19]">
              Archival Record · {book.callNumber}
            </span>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-[#6B6A66] transition-colors hover:bg-[#EFECE4] hover:text-[#171717]"
              aria-label="Close record"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6A66]">
              {book.category}
            </span>
            <h2 className="font-serif-editorial mt-1.5 text-3xl leading-tight font-medium text-[#171717]">
              {book.title}
            </h2>
            <p className="mt-2 text-sm text-[#4A4945]">by {book.author}</p>
          </div>

          {book.synopsis && (
            <p className="mt-6 border-l-2 border-[#D6D0C4] pl-4 text-sm leading-relaxed text-[#4A4945]">
              {book.synopsis}
            </p>
          )}

          {/* Metadata Ledger */}
          <dl className="mt-8 divide-y divide-[#E5E1D8] border-y border-[#E5E1D8] text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-[#6B6A66]">ISBN-13</dt>
              <dd className="font-mono-tabular text-[#171717]">{book.isbn}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[#6B6A66]">Publisher & Year</dt>
              <dd className="text-[#171717]">
                {book.publisher} · {book.publicationYear}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="flex items-center gap-1.5 text-[#6B6A66]">
                <MapPin className="h-3.5 w-3.5" />
                Shelf Stack
              </dt>
              <dd className="font-mono-tabular text-[#171717]">{book.shelfLocation}</dd>
            </div>
            <div className="py-3">
              <div className="flex justify-between">
                <dt className="text-[#6B6A66]">Shelf Availability</dt>
                <dd className="font-mono-tabular font-medium text-[#171717]">
                  {book.availableCopies} of {book.totalCopies} copies on shelf
                </dd>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E1D8]">
                <div
                  className={`h-full transition-all ${
                    book.availableCopies > 0 ? "bg-[#1B4332]" : "bg-[#8C2D19]"
                  }`}
                  style={{ width: `${availRatio}%` }}
                />
              </div>
            </div>
          </dl>
        </div>

        <div className="mt-6 border-t border-[#E5E1D8] pt-5">
          {book.issuedToMe ? (
            <div className="space-y-3">
              <p className="font-mono-tabular text-xs text-[#1B4332]">
                Currently issued to you · Due {new Date(book.myDueDate).toLocaleDateString()}
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onReturn(book.myLoanId)}
                className="flex w-full items-center justify-center gap-2 border border-[#171717] bg-white px-4 py-3 text-sm font-medium text-[#171717] transition-colors hover:bg-[#171717] hover:text-white disabled:opacity-50"
              >
                <BookOpen className="h-4 w-4" />
                {isBusy ? "Processing Return..." : "Return Copy to Shelf"}
              </button>
            </div>
          ) : book.availableCopies > 0 ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onIssue(book._id)}
              className="flex w-full items-center justify-center gap-2 bg-[#171717] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#8C2D19] disabled:opacity-50"
            >
              {isBusy ? "Issuing Copy..." : "Issue Volume (14-Day Loan)"}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed border border-[#D6D0C4] bg-[#F2EFE8] px-4 py-3 text-sm font-medium text-[#78756E]"
            >
              All Copies Currently Checked Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
