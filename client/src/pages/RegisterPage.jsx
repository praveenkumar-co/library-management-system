import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, BookMarked } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    department: "Computer Science",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create library card.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4] px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-[#8C2D19]" />
            <span className="font-serif-editorial text-xl font-semibold text-[#171717]">
              Athenaeum
            </span>
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium text-[#171717]">
            Issue Student Card
          </h1>
          <p className="mt-1 text-sm text-[#6B6A66]">
            Create your account to search and borrow from the catalog.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 border-l-2 border-[#8C2D19] bg-[#8C2D19]/8 px-3.5 py-2.5 text-sm text-[#8C2D19]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
              Full Name
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Rohan Verma"
              className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none focus:border-[#171717]"
            />
          </div>

          <div>
            <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
              Department
            </label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Computer Science"
              className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none focus:border-[#171717]"
            />
          </div>

          <div>
            <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
              University Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="rohan@library.edu"
              className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none focus:border-[#171717]"
            />
          </div>

          <div>
            <label className="font-mono-tabular block text-[11px] uppercase tracking-wider text-[#6B6A66]">
              Password (min. 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="mt-1.5 w-full border-b border-[#CFC9BC] bg-transparent py-2.5 text-sm text-[#171717] outline-none focus:border-[#171717]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[#171717] px-4 py-3 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#8C2D19] disabled:opacity-50"
          >
            {submitting ? "Creating Card..." : "Register Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-8 text-sm text-[#6B6A66]">
          Already registered?{" "}
          <Link to="/login" className="font-medium text-[#8C2D19] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
