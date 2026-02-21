import { Navigate } from "react-router-dom";
import { useAuthContext } from "../context/useAuth";

export default function RequireRole({ allow, children }) {
  const { currentUser } = useAuthContext();

  // Si todavía no hay usuario (por ejemplo recargando), manda a login o home.
  // Si tú tienes "loading" en el context, aquí se puede mejorar con un spinner.
  if (!currentUser) return <Navigate to="/login" replace />;

  const tipo = currentUser?.tipo;
  if (!allow.includes(tipo)) return <Navigate to="/" replace />;

  return children;
}
