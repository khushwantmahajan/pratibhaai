import { Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar.jsx";
import Home from "./pages/Home.jsx";
import Assess from "./pages/Assess.jsx";
import Dashboard from "./pages/Dashboard.jsx";

export default function App() {
  return (
    <div className="min-h-full bg-navy-deep">
      <NavBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/assess" element={<Assess />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </div>
  );
}
