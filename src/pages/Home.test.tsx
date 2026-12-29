import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { usePropertiesQuery } from "@/feature/properties";
import type { Properties } from "@/feature/properties/schema/propertiesSchema";
import Home from "./Home";
interface MockQueryState {
  data?: { pages: Array<{ properties: Properties[] }> };
  isPending: boolean;
  isError: boolean;
  isFetchNextPageError: boolean;
  error: unknown;
  refetch: ReturnType<typeof vi.fn>;
  isFetching: boolean;
  hasNextPage: boolean;
  fetchNextPage: ReturnType<typeof vi.fn>;
  isFetchingNextPage: boolean;
}
const queryState = vi.hoisted<MockQueryState>(() => ({
  data: undefined,
  isPending: false,
  isError: false,
  isFetchNextPageError: false,
  error: null,
  refetch: vi.fn(),
  isFetching: false,
  hasNextPage: false,
  fetchNextPage: vi.fn(),
  isFetchingNextPage: false,
}));
const matchMediaListeners = new Map<string, Set<() => void>>();
vi.mock("@/feature/properties", () => ({
  PropertyCollections: vi.fn(() => (
    <div data-testid="property-collections">PropertyCollections</div>
  )),
  PropertySkeleton: vi.fn(() => (
    <div data-testid="property-skeleton">PropertySkeleton</div>
  )),
  usePropertiesQuery: vi.fn(() => queryState),
}));
vi.mock("@/feature/destinations/components/DestinationCarousel", () => ({
  default: vi.fn(() => (
    <div data-testid="destination-carousel">DestinationCarousel</div>
  )),
}));
vi.mock("@/feature/recently-viewed/components/RecentlyViewed", () => ({
  default: vi.fn(() => <div data-testid="recently-viewed">RecentlyViewed</div>),
}));
function installMatchMedia(activeQueries: ReadonlySet<string> = new Set()) {
  matchMediaListeners.clear();
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn((mediaQuery: string) => {
      const listeners = matchMediaListeners.get(mediaQuery) ?? new Set<() => void>();
      matchMediaListeners.set(mediaQuery, listeners);
      return {
        matches: activeQueries.has(mediaQuery),
        media: mediaQuery,
        onchange: null,
        addEventListener: vi.fn((_event: string, cb: () => void) => {
          listeners.add(cb);
        }),
        removeEventListener: vi.fn((_event: string, cb: () => void) => {
          listeners.delete(cb);
        }),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  });
}
function renderHome() {
  return render(
    <HelmetProvider>
      <Home />
    </HelmetProvider>,
  );
}
const createPropertyStub = (id: string): Properties => ({ id }) as Properties;
describe("Home", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia(new Set(["(min-width: 64rem)"]));
    queryState.data = undefined;
    queryState.isPending = false;
    queryState.isError = false;
    queryState.isFetchNextPageError = false;
    queryState.error = null;
    queryState.refetch = vi.fn();
    queryState.isFetching = false;
    queryState.hasNextPage = false;
    queryState.fetchNextPage = vi.fn();
    queryState.isFetchingNextPage = false;
    Object.defineProperty(window, "scrollY", {
      writable: true,
      value: 0,
    });
  });
  it("renders PropertySkeleton while pending and requests responsive pageSize", () => {
    queryState.isPending = true;
    renderHome();
    expect(screen.getByTestId("property-skeleton")).toBeInTheDocument();
    expect(usePropertiesQuery).toHaveBeenCalledWith(35);
  });
  it("renders error fallback with refetch button and triggers refetch on click", () => {
    queryState.isError = true;
    queryState.error = new Error("Firestore read failed");
    queryState.data = { pages: [{ properties: [] }] };
    renderHome();
    expect(screen.getByText("Unable to load property")).toBeInTheDocument();
    expect(screen.getByText("Firestore read failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(queryState.refetch).toHaveBeenCalledTimes(1);
  });
  it("renders empty state when not pending, not errored, and properties list is empty", () => {
    queryState.data = { pages: [{ properties: [] }] };
    renderHome();
    expect(screen.getByText("No properties available")).toBeInTheDocument();
  });
  it("renders sections, pagination indicator, and fetches next page on scroll", () => {
    queryState.data = {
      pages: [{ properties: [createPropertyStub("prop-1")] }],
    };
    queryState.hasNextPage = true;
    queryState.isFetchingNextPage = true;
    const { rerender, container } = renderHome();
    expect(screen.getByTestId("recently-viewed")).toBeInTheDocument();
    expect(screen.getByTestId("destination-carousel")).toBeInTheDocument();
    expect(screen.getByTestId("property-collections")).toBeInTheDocument();
    expect(screen.getByText("Loading more properties...")).toBeInTheDocument();
    queryState.isFetchingNextPage = false;
    rerender(
      <HelmetProvider>
        <Home />
      </HelmetProvider>,
    );
    fireEvent.scroll(window);
    expect(queryState.fetchNextPage).not.toHaveBeenCalled();
    const sentinel = container.querySelector('[aria-live="polite"]') as HTMLElement;
    vi.spyOn(sentinel, "getBoundingClientRect").mockReturnValue({
      top: window.innerHeight + 100,
      bottom: 0,
      left: 0,
      right: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    Object.defineProperty(window, "scrollY", {
      writable: true,
      value: 400,
    });
    fireEvent.scroll(window);
    expect(queryState.fetchNextPage).toHaveBeenCalledTimes(1);
    expect(queryState.fetchNextPage).toHaveBeenCalledWith({
      cancelRefetch: false,
    });
  });
  it("renders fetchNextPage alert when isFetchNextPageError is true", () => {
    queryState.data = {
      pages: [{ properties: [createPropertyStub("prop-1")] }],
    };
    queryState.hasNextPage = true;
    queryState.isFetchNextPageError = true;
    queryState.error = new Error("Pagination timeout");
    renderHome();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Pagination timeout");
  });
  it("updates requested pageSize when breakpoint media queries change", () => {
    queryState.data = {
      pages: [{ properties: [createPropertyStub("prop-1")] }],
    };
    renderHome();
    expect(usePropertiesQuery).toHaveBeenLastCalledWith(35);
    installMatchMedia(new Set(["(min-width: 48rem)"]));
    const listeners = matchMediaListeners.get("(min-width: 64rem)");
    listeners?.forEach((cb) => cb());
    expect(usePropertiesQuery).toHaveBeenCalledWith(35);
  });
});