import { Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";

const InspectionMapPage = lazy(
  () => import("@features/inspection/InspectionMapPage"),
);
const FleetMapPage = lazy(() => import("@features/fleet/FleetMapPage"));

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen text-lg">
          Loading...
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Navigate to="/inspection" replace />} />
        <Route path="/inspection" element={<InspectionMapPage />} />
        <Route path="/fleet" element={<FleetMapPage />} />
      </Routes>
    </Suspense>
  );
}
