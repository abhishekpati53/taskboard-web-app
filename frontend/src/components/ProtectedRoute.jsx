import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogoHex } from "./Icons";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-space">
        <div className="space-backdrop" aria-hidden="true" />
        <div className="space-glow-cyan" aria-hidden="true" />
        <div className="space-glow-violet" aria-hidden="true" />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <LogoHex className="h-10 w-10" />
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
