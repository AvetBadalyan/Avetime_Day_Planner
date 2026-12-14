import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { ActionLink } from "../components/ActionLink/ActionLink";
import { EmptyState } from "../components/EmptyState/EmptyState";

export function NotFoundPage() {
  return (
    <EmptyState
      as="h1"
      title="Page not found"
      description="That URL does not match anything in this app."
      action={<ActionLink to="/">Back to all days</ActionLink>}
    />
  );
}

/**
 * Router-level error boundary.
 *
 * Wired up as the route `errorElement`, so an unexpected throw anywhere in the
 * tree degrades to this screen with the header and navigation intact, instead of
 * unmounting the app into a blank white page.
 */
export function RouteErrorPage() {
  const error = useRouteError();

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Unknown error";

  return (
    <EmptyState
      as="h1"
      title="Something went wrong"
      description={detail}
      action={
        <ActionLink to="/" reloadDocument>
          Reload the app
        </ActionLink>
      }
    />
  );
}
