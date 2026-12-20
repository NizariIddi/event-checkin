import { Navigate, Route, Routes } from "react-router-dom";
import { adminSession } from "./api.js";
import Landing from "./pages/Landing.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import Events from "./pages/Events.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import PrintSheet from "./pages/PrintSheet.jsx";
import ScannerLogin from "./pages/ScannerLogin.jsx";
import Scanner from "./pages/Scanner.jsx";

const AdminOnly = ({ children }) =>
  adminSession.get() ? children : <Navigate to="/admin/login" replace />;


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <AdminOnly>
            <Events />
          </AdminOnly>
        }
      />

      <Route
        path="/admin/events/:id"
        element={
          <AdminOnly>
            <EventDetail />
          </AdminOnly>
        }
      />

      <Route
        path="/admin/events/:id/print"
        element={
          <AdminOnly>
            <PrintSheet />
          </AdminOnly>
        }
      />
      
      <Route path="/e/:token" element={<ScannerLogin />} />
      <Route path="/scan" element={<Scanner />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
