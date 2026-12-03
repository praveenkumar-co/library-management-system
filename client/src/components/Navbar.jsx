import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookMarked, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E1D8] bg-[#FAF8F4]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-10">
          <Link to="/" className="flex items-center gap-2.5">
            <BookMarked className="h-5 w-5 text-[#8C2D19]" strokeWidth={1.75} />
            <div className="flex items-baseline gap-2">
              <span className="font-serif-editorial text-xl font-semibold tracking-tight text-[#171717]">
                Athenaeum
              </span>
              <span className="font-mono-tabular hidden text-[10px] uppercase tracking-widest text-[#78756E] sm:inline">
                Library Catalog
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              to="/"
              className={`border-b-2 py-5 text-sm font-medium transition-colors ${
                isActive("/")
                  ? "border-[#8C2D19] text-[#171717]"
                  : "border-transparent text-[#6B6A66] hover:text-[#171717]"
              }`}
            >
              Catalog
            </Link>
            <Link
              to="/loans"
              className={`border-b-2 py-5 text-sm font-medium transition-colors ${
                isActive("/loans")
                  ? "border-[#8C2D19] text-[#171717]"
                  : "border-transparent text-[#6B6A66] hover:text-[#171717]"
              }`}
            >
              Circulation Desk
            </Link>
            {user.role === "librarian" && (
              <Link
                to="/librarian"
                className={`border-b-2 py-5 text-sm font-medium transition-colors ${
                  isActive("/librarian")
                    ? "border-[#8C2D19] text-[#171717]"
                    : "border-transparent text-[#6B6A66] hover:text-[#171717]"
                }`}
              >
                Librarian Console
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden items-center gap-2.5 text-right sm:flex">
            <div>
              <div className="text-xs font-medium text-[#171717]">{user.name}</div>
              <div className="font-mono-tabular text-[11px] text-[#78756E]">
                {user.libraryCardId || user.role.toUpperCase()}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6A66] transition-colors hover:text-[#8C2D19]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
