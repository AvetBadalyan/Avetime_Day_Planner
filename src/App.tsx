import {
  Navigate,
  RouterProvider,
  createBrowserRouter,
  useParams,
} from "react-router-dom";
import { AppLayout } from "./components/AppLayout/AppLayout";
import { HomePage } from "./pages/HomePage";
import { DayPage } from "./pages/DayPage";
import { NotFoundPage, RouteErrorPage } from "./pages/StatusPages";
import { isValidISODate } from "./utils/date";

/**
 * The first version served day pages from the root (`/:oneDay`), so every
 * unmatched path — including typos and `/favicon.ico` — resolved to a day. Days
 * now live under `/day/…`; this keeps previously shared links working while
 * sending anything that is not a date to the not-found page.
 */
function LegacyDayRedirect() {
  const { date = "" } = useParams<{ date: string }>();
  return isValidISODate(date) ? <Navigate to={`/day/${date}`} replace /> : <NotFoundPage />;
}

/*
 * `errorElement` is set on the children as well as the root: an error thrown by
 * a page then renders inside AppLayout, leaving the header and navigation usable
 * rather than unmounting the whole app into a blank page.
 */
const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage />, errorElement: <RouteErrorPage /> },
      { path: "day/:date", element: <DayPage />, errorElement: <RouteErrorPage /> },
      { path: ":date", element: <LegacyDayRedirect />, errorElement: <RouteErrorPage /> },
      { path: "*", element: <NotFoundPage />, errorElement: <RouteErrorPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
