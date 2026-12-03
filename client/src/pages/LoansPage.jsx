import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";

function getDueMeta(dueDate) {
  const diffDays = Math.ceil((new Date(dueDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) {
    return { overdue: true, label: `${Math.abs(diffDays)} day(s) overdue` };
  }
  if (diffDays === 0) {
    return { overdue: false, label: "Due today" };
  }
  return { overdue: false, label: `${diffDays} day(s) remaining` };
}

export default function LoansPage() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const fetchLoans = useCallback(async () => {
    try {
      const res = await api.get("/loans/my");
      setLoans(res.data.loans || []);
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Failed to load circulation records.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLoans();
  }, [fetchLoans]);

  const handleReturn = async (loanId) => {
    setBusyId(loanId);
    setNotice(null);
    try {
      const res = await api.post(`/loans/${loanId}/return`);
      const fineNote =
        res.data.fineAmount > 0
          ? ` Overdue fine settled: ₹${res.data.fineAmount} (${res.data.overdueDays} days late).`
          : " Returned on time (₹0 fine).";
      setNotice({
        type: "success",
        text: `Returned "${res.data.loan.book.title}".${fineNote}`,
      });
      await fetchLoans();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Failed to process return.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const activeLoans = loans.filter((l) => l.status === "issued");
  const returnedLoans = loans.filter((l) => l.status === "returned");

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#171717] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#8C2D19]">
              Member Ledger · Loan Limit 5 Volumes
            </p>
            <h1 className="font-serif-editorial mt-2 text-4xl font-medium text-[#171717]">
              Circulation Desk
            </h1>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#171717] underline decoration-[#CFC9BC] underline-offset-4 hover:text-[#8C2D19]"
          >
            Browse Catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {notice && (
          <div
            className={`mt-6 border-l-2 px-4 py-3 text-sm ${
              notice.type === "error"
                ? "border-[#8C2D19] bg-[#8C2D19]/8 text-[#8C2D19]"
                : "border-[#1B4332] bg-[#1B4332]/8 text-[#1B4332]"
            }`}
          >
            {notice.text}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#78756E]">
            Loading circulation ledger...
          </div>
        ) : (
          <>
            {/* Active Borrowings */}
            <section className="mt-10">
              <div className="flex items-baseline justify-between border-b border-[#E5E1D8] pb-3">
                <h2 className="font-serif-editorial text-2xl font-medium text-[#171717]">
                  Active Borrowings ({activeLoans.length})
                </h2>
                <span className="font-mono-tabular text-xs text-[#6B6A66]">
                  14-day loan · ₹10/day overdue
                </span>
              </div>

              {activeLoans.length === 0 ? (
                <p className="py-10 text-sm text-[#6B6A66]">
                  You have no active books checked out right now.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E1D8]">
                  {activeLoans.map((loan) => {
                    const dueMeta = getDueMeta(loan.dueDate);
                    const isOverdue = dueMeta.overdue || loan.overdueDays > 0;
                    const fine = loan.accruedFine || 0;

                    return (
                      <div
                        key={loan._id}
                        className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono-tabular text-xs text-[#8C2D19]">
                              {loan.book?.callNumber}
                            </span>
                            <span className="text-[#CFC9BC]">·</span>
                            <span className="font-mono-tabular text-xs text-[#6B6A66]">
                              Issued {new Date(loan.issuedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="font-serif-editorial mt-1 text-xl font-medium text-[#171717]">
                            {loan.book?.title}
                          </h3>
                          <p className="text-sm text-[#57534E]">{loan.book?.author}</p>
                        </div>

                        <div className="flex items-center justify-between gap-6 sm:justify-end">
                          <div className="text-left sm:text-right">
                            <div
                              className={`flex items-center gap-1.5 font-mono-tabular text-xs font-medium sm:justify-end ${
                                isOverdue ? "text-[#8C2D19]" : "text-[#1B4332]"
                              }`}
                            >
                              {isOverdue && <AlertTriangle className="h-3.5 w-3.5" />}
                              <span>{dueMeta.label}</span>
                            </div>
                            <div className="font-mono-tabular mt-0.5 text-xs text-[#6B6A66]">
                              Due {new Date(loan.dueDate).toLocaleDateString()}
                              {fine > 0 ? ` · Fine ₹${fine}` : ""}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(busyId) && busyId === loan._id}
                            onClick={() => handleReturn(loan._id)}
                            className="inline-flex items-center gap-1.5 border border-[#171717] bg-white px-4 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#171717] hover:text-white disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {Boolean(busyId) && busyId === loan._id ? "Returning..." : "Return Copy"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Returned Archive */}
            <section className="mt-14">
              <div className="border-b border-[#E5E1D8] pb-3">
                <h2 className="font-serif-editorial text-2xl font-medium text-[#171717]">
                  Returned History ({returnedLoans.length})
                </h2>
              </div>

              {returnedLoans.length === 0 ? (
                <p className="py-8 text-sm text-[#6B6A66]">No returned volumes recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-sm">
                    <thead>
                      <tr className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6A66]">
                        <th className="py-3.5 pr-4 font-medium">Volume</th>
                        <th className="px-4 py-3.5 font-medium">Issued</th>
                        <th className="px-4 py-3.5 font-medium">Returned</th>
                        <th className="py-3.5 pl-4 text-right font-medium">Fine Settled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {returnedLoans.map((loan) => (
                        <tr key={loan._id}>
                          <td className="py-4 pr-4">
                            <div className="font-serif-editorial text-base font-medium text-[#171717]">
                              {loan.book?.title}
                            </div>
                            <div className="font-mono-tabular text-xs text-[#78756E]">
                              {loan.book?.isbn}
                            </div>
                          </td>
                          <td className="font-mono-tabular px-4 py-4 text-xs text-[#57534E]">
                            {new Date(loan.issuedAt).toLocaleDateString()}
                          </td>
                          <td className="font-mono-tabular px-4 py-4 text-xs text-[#1B4332]">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {new Date(loan.returnedAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="font-mono-tabular py-4 pl-4 text-right text-xs font-medium text-[#171717]">
                            ₹{loan.fineAmount || 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
