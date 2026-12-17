import type { ReactNode } from "react";
import { describe, afterEach, beforeEach, vi, it, expect } from "vitest";
import { screen, render} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Navbar from "./Navbar";
import { useLocation } from "@tanstack/react-router";
vi.mock("@tanstack/react-router", async (importOriginal) => ({
    ...await importOriginal<typeof import("@tanstack/react-router")>(),
    useLocation: vi.fn()
}));
vi.mock("./Logo", () => ({
    default: () => <div data-testid="logo" />
}));
vi.mock("./NavActions", () => ({
    default: () => <div data-testid="nav-actions" />
}));
vi.mock("@/feature/search", async (importOriginal) => ({
    ...await importOriginal<typeof import("@/feature/search")>(),
    DesktopSearchBar: () => <div data-testid="desktop-search-bar" />,
    MobileSearchBar: ({ collapsedContent }: { collapsedContent?: ReactNode }) => (
    <div data-testid="mobile-search-bar">{collapsedContent}</div>
  ),
}));
vi.mock("@/feature/destination-properties", () => ({
    DestinationFilters: ({
        onBack,
        mobileSearchBar
    }: {
        onBack: () => void;
        mobileSearchBar: ReactNode
    }) => (
        <div data-testid="destination-filters">
            <button type="button"
                    onClick={onBack}>
                        Back
                    </button>
             {mobileSearchBar}
        </div>
    )
}));
const mockUseLocation = vi.mocked(useLocation);
function setMockPathname(pathname: string): void {
    mockUseLocation.mockReturnValue({
        pathname
    } as ReturnType<typeof useLocation>);
}
describe("Navbar", () => {
    beforeEach(() => {
        setMockPathname("/")
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });
    it("renders the main navigation landmark, logo and actions", () => {
        render(<Navbar />);
        expect(screen.getByRole("navigation", { name: "Main navigation"})).toBeInTheDocument();
        expect(screen.getByTestId("logo")).toBeInTheDocument();
        expect(screen.getByTestId("nav-actions")).toBeInTheDocument();
    });
    it("renders default search bars on root path", () => {
        render(<Navbar />);
        expect(screen.getByTestId("desktop-search-bar")).toBeInTheDocument();
        expect(screen.getByTestId("mobile-search-bar")).toBeInTheDocument();
        expect(screen.queryByTestId("destination-filters")).not.toBeInTheDocument();
    });
    it.each(["/wishlist", "/profile", "/properties/12345"])(
     "hides search bars and destination filters on %s",
    (pathname) => {
      setMockPathname(pathname);
      render(<Navbar />);
      expect(screen.queryByTestId("desktop-search-bar")).not.toBeInTheDocument();
      expect(screen.queryByTestId("mobile-search-bar")).not.toBeInTheDocument();
      expect(screen.queryByTestId("destination-filters")).not.toBeInTheDocument();
    });
    it("renders DestinationFilters with formatted destination title on the destination routes", () => {
        setMockPathname("/destinations/addis-ababa");
        render(<Navbar />);
        expect(screen.queryByTestId("desktop-search-bar")).not.toBeInTheDocument();
        expect(screen.getByTestId("destination-filters")).toBeInTheDocument();
        expect(screen.getByText(/Homes in Addis Ababa/)).toBeInTheDocument();
    });
    it("invokes window.history.back when destination back action is triggered", async () => {
       const user = userEvent.setup();
       const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
       setMockPathname("/destinations/cape-town");
       render(<Navbar />);
       await user.click(screen.getByRole("button", { name: "Back" }));
       expect(backSpy).toHaveBeenCalledTimes(1)
    });
})