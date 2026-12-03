import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, BookMarked } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      navigate(user.role === "librarian" ? "/librarian" : "/");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillAccount = (targetEmail) => {
    setEmail(targetEmail);
    setPassword("Password@123");
    setError("");
  };

  return (
    <div className="grid min-h-screen bg-[#FAF8F4] lg:grid-cols-12">
      {/* Left Archival Editorial Column */}
      <div className="hidden flex-col justify-between bg-[#171717] p-14 text-[#FAF8F4] lg:col-span-5 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <BookMarked className="h-5 w-5 text-[#D97757]" strokeWidth={1.75} />
            <span className="font-serif-editorial text-2xl font-medium tracking-tight">
              Athenaeum
            </span>
          </div>

          <div className="mt-20 max-w-md">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#A8A29E]">
              Central University Library · Est. 1998
            </p>
            <h1 className="font-serif-editorial mt-4 text-4xl leading-[1.15] font-normal text-[#FAF8F4]">
              Search the stacks, issue volumes, and manage circulation in one quiet ledger.
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-[#A8A29E]">
              Sign in with your campus library card credentials to reserve textbooks, inspect shelf locations, and monitor due dates.
            </p>
          </div>
        </div>

        <dl className="divide-y divide-white/10 border-t border-white/10 text-xs">
          <div className="flex justify-between py-3">
            <dt className="text-[#A8A29E]">Standard Loan Window</dt>
            <dd className="font-mono-tabular text-[#FAF8F4]">14 Calendar Days</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#A8A29E]">Concurrent Limit</dt>
            <dd className="font-mono-tabular text-[#FAF8F4]">5 Active Volumes</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#A8A29E]">Overdue Assessment</dt>
            <dd className="font-mono-tabular text-[#FAF8F4]">₹10 / Day</dd>
          </div>
        </dl>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex items-center justify-center px-6 py-14 lg:col-span-7">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div className="mb-4 flex items-center gap-2 lg:hidden">
              <BookMarked className="h-5 w-5 text-[#8C2D19]" />
              <span className="font-serif-editorial text-xl font-semibold">Athenaeum</span>
            </div>
            <h2 className="font-serif-editorial text-3xl font-medium text-[#171717]">
              Member Sign In
            </h2>
            <p className="mt-1.5 text-sm text-[#6B6A66]">
              Access the university catalog and your borrowing desk.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-2.5 border-l-2 border-[#8C2D19] bg-[#8C2D19]/8 px-3.5 py-2.5 text-sm text-[#8C2D19]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                University Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@library.edu"
                className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#A8A29E] focus:border-[#171717]"
              />
            </div>

            <div>
              <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#A8A29E] focus:border-[#171717]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 bg-[#171717] px-4 py-3 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#8C2D19] disabled:opacity-50"
            >
              {submitting ? "Verifying Card..." : "Enter Library"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-8 border-t border-[#E5E1D8] pt-5">
            <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#78756E]">
              Sample Library Accounts
            </p>
            <div className="mt-2.5 flex gap-4 text-xs">
              <button
                type="button"
                onClick={() => fillAccount("student@library.edu")}
                className="font-medium text-[#171717] underline decoration-[#CFC9BC] underline-offset-4 hover:text-[#8C2D19] hover:decoration-[#8C2D19]"
              >
                Use Student Card
              </button>
              <button
                type="button"
                onClick={() => fillAccount("librarian@library.edu")}
                className="font-medium text-[#171717] underline decoration-[#CFC9BC] underline-offset-4 hover:text-[#8C2D19] hover:decoration-[#8C2D19]"
              >
                Use Librarian Staff
              </button>
            </div>
          </div>

          <p className="mt-8 text-sm text-[#6B6A66]">
            Need a library card?{" "}
            <Link
              to="/register"
              className="font-medium text-[#8C2D19] underline underline-offset-4"
            >
              Register as Student
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
