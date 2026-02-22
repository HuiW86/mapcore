import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const InspectionMapPage = lazy(
  () => import("@features/inspection/InspectionMapPage"),
);
const FleetMapPage = lazy(() => import("@features/fleet/FleetMapPage"));

/** Map-related route definitions */
export const mapRoutes: RouteObject[] = [
  {
    path: "/inspection",
    element: <InspectionMapPage />,
  },
  {
    path: "/fleet",
    element: <FleetMapPage />,
  },
];
