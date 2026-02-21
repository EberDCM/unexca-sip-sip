// routes/AppRoutes.jsx
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "../Components/pages/Home";
import Constancy from "../Components/pages/Constancy";
import Inscription from "../Components/pages/Inscription";
import Schedule from "../Components/pages/Schedule";
import Card from "../Components/pages/Card";
import CarnetGenerator from "../Components/pages/CarnetGenerator";
import CarnetViewer from "../Components/pages/CarnetViewer";
import Profile from "../Components/pages/Profile";
import Materias from "../Components/pages/Materias";
import Calificaciones from "../Components/pages/Calificaciones";
import ProfesorNotas from "../Components/pages/ProfesorNotas";
import ProfesorConfirmaciones from "../Components/pages/ProfesorConfirmaciones";

import RequireRole from "./RequireRole";

const AppRoutes = () => {
  return (
    <Routes>
      {/* Home: lo puedes dejar libre o protegerlo.
          Si tu Home es "Panel Estudiantil", entonces debería ser solo estudiante.
          Aquí lo dejo libre para no romperte nada.
      */}
      <Route path="/" element={<Home />} />

      {/* SOLO ESTUDIANTE */}
      <Route
        path="/constancia"
        element={
          <RequireRole allow={["estudiante"]}>
            <Constancy />
          </RequireRole>
        }
      />
      <Route
        path="/inscripcion"
        element={
          <RequireRole allow={["estudiante"]}>
            <Inscription />
          </RequireRole>
        }
      />
      <Route
        path="/horario"
        element={
          <RequireRole allow={["estudiante"]}>
            <Schedule />
          </RequireRole>
        }
      />
      <Route
        path="/carnet"
        element={
          <RequireRole allow={["estudiante"]}>
            <Card />
          </RequireRole>
        }
      />
      <Route
        path="/materias"
        element={
          <RequireRole allow={["estudiante"]}>
            <Materias />
          </RequireRole>
        }
      />
      <Route
        path="/calificaciones"
        element={
          <RequireRole allow={["estudiante"]}>
            <Calificaciones />
          </RequireRole>
        }
      />
      <Route
        path="/carnet/generar"
        element={
          <RequireRole allow={["estudiante"]}>
            <CarnetGenerator />
          </RequireRole>
        }
      />
      <Route
        path="/carnet/ver/:cedula"
        element={
          <RequireRole allow={["estudiante"]}>
            <CarnetViewer />
          </RequireRole>
        }
      />

      {/* SOLO PROFESOR */}
      <Route
        path="/profesor/confirmaciones"
        element={
          <RequireRole allow={["profesor"]}>
            <ProfesorConfirmaciones />
          </RequireRole>
        }
      />

      <Route
        path="/profesor/notas"
        element={
          <RequireRole allow={["profesor"]}>
            <ProfesorNotas />
          </RequireRole>
        }
      />

      {/* Perfil: ambos */}
      <Route
        path="/perfil"
        element={
          <RequireRole allow={["estudiante", "profesor"]}>
            <Profile />
          </RequireRole>
        }
      />

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;

