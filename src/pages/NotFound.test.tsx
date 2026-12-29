import { describe, vi, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NotFound from "./NotFound";
import { HelmetProvider } from "react-helmet-async";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
interface RenderNotFoundOptions {
  readonly initialEntry?: string;
}
const renderWithProviders = ({ initialEntry = "/missing-route" }: RenderNotFoundOptions = {}) => {
  const rootRoute = createRootRoute({
    component: () => (
      <HelmetProvider>
        <Outlet />
      </HelmetProvider>
    ),
    notFoundComponent: NotFound,
  });
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <div data-testid="home-destination">Home Destination</div>,
  });
  const routeTree = rootRoute.addChildren([homeRoute]);
  const memoryHistory = createMemoryHistory({
    initialEntries: [initialEntry],
  });
  const router = createRouter({
  routeTree,
    history: memoryHistory,
  });
  const user = userEvent.setup();
  return {
    user,
    router,
    history: memoryHistory,
    ...render(<RouterProvider router={router} />),
  };
};
describe("NotFound", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.head.innerHTML = "";
  });
   it("renders accessible landmark, semantic headings, and error code", async () => {
    renderWithProviders();
    const landmark = await screen.findByRole("main", { name: /oops/i });
    const primaryHeading = screen.getByRole("heading", { level: 1, name: /oops/i });
    const secondaryHeading = screen.getByRole("heading", {
      level: 2,
      name: /we can't seem to find the page you're looking for\./i,
    });
    expect(landmark).toHaveAttribute("aria-labelledby", "not-found-title");
    expect(primaryHeading).toHaveAttribute("id", "not-found-title");
    expect(secondaryHeading).toBeInTheDocument();
    expect(screen.getByText("Error code: 404")).toBeInTheDocument();
  });
  it("commits expected SEO and robots metadata to document.head", async () => {
    renderWithProviders();
    await screen.findByRole("heading", { level: 1, name: /oops/i });
    await waitFor(() => {
      expect(document.title).toBe("404 Page Not Found - Lokestays");
    });
    const descriptionMeta = document.querySelector('meta[name="description"]');
    expect(descriptionMeta).toHaveAttribute(
      "content",
      "Sorry, the page you're looking for couldn't be found. Return to Lokestays to discover houses, apartments, and other places to stay."
    );
    const robotsMeta = document.querySelector('meta[name="robots"]');
    expect(robotsMeta).toHaveAttribute("content", "noindex, follow");
  });
  it("navigates to root path when the Home link is activated", async () => {
    const { user, history } = renderWithProviders({ initialEntry: "/stays/invalid-id" });
    const homeLink = await screen.findByRole("link", { name: "Home" });
    await user.click(homeLink);
    expect(await screen.findByTestId("home-destination")).toBeInTheDocument();
    expect(history.location.pathname).toBe("/");
  });
});