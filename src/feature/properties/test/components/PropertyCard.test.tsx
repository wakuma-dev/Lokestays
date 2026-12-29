import { describe, vi, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyCard from "../../components/PropertyCard";
import type { Properties } from "../../schema/propertiesSchema";
const linkSpy = vi.fn();
const wishlistButtonSpy = vi.fn();
vi.mock("@tanstack/react-router", () => ({
    Link: ({
        to,
        params,
        onClick,
        children,
        ...props
    }: {
        to: string;
        params?: Record<string, string>;
        onClick?: () => void;
        children: React.ReactNode;
        [key: string]: unknown;
    }) => {
        linkSpy({to, params});
        return(
            <a href={`${to}/${params?.propertyId ?? ""}`}
               onClick={(event) => {
               event.preventDefault();
               onClick?.(); }}
               {...props}>
              {children}
                 </a>
        );
    }
}));
vi.mock("@/components/ui/aspect-ratio", () => ({
  AspectRatio: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="aspect-ratio">{children}</div>
  ),
}));
vi.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: { children: React.ReactNode }) => (
    <span data-testid="badge">{children}</span>
  ),
}));
vi.mock("@/feature/wishlist", () => ({
  WishlistButton: ({ propertyId }: { propertyId: string }) => {
    wishlistButtonSpy(propertyId);
    return <button type="button" data-testid="wishlist-btn" data-property-id={propertyId} />;
  },
}));
interface PropertyFixture {
  readonly id: string;
  readonly pricePerNight: number;
  readonly structure?: string | null;
  readonly privacyType?: string | null;
  readonly location?: {
    readonly neighborhood?: string | null;
    readonly city?: string | null;
  } | null;
  readonly photos: ReadonlyArray<{
    readonly url: string;
    readonly position: number;
  }>;
}
const createProperty = (overrides: Partial<PropertyFixture> = {}): Properties =>
  ({
    id: "prop-101",
    pricePerNight: 4500,
    structure: "Apartment",
    privacyType: "Entire place",
    location: {
      neighborhood: "Bole",
      city: "Addis Ababa",
    },
    photos: [
      { url: "https://cdn.example.com/pos-2.jpg", position: 2 },
      { url: "https://cdn.example.com/pos-0.jpg", position: 0 },
      { url: "https://cdn.example.com/pos-1.jpg", position: 1 },
    ],
    ...overrides,
  }) as unknown as Properties;
describe("PropertyCard", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it("sorts cover photo by position, formats ETB price, passes wishlist prop, and fires onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const property = createProperty({ pricePerNight: 4500 });
    render(<PropertyCard property={property} onSelect={onSelect} />);
    const article = screen.getByRole("article");
    const img = within(article).getByRole("img", { name: "Apartment in Addis Ababa" });
    expect(img).toHaveAttribute("src", "https://cdn.example.com/pos-0.jpg");
    expect(property.photos.map((p) => p.position)).toEqual([2, 0, 1]);
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByTestId("wishlist-btn")).toHaveAttribute("data-property-id", "prop-101");
    expect(wishlistButtonSpy).toHaveBeenCalledWith("prop-101");
    expect(screen.getByRole("heading", { level: 3, name: "Apartment in Addis Ababa" })).toBeInTheDocument();
    expect(screen.getByText(/per night/i)).toBeInTheDocument();
    const links = within(article).getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("aria-label", "View Apartment in Addis Ababa, Bole, Addis Ababa");
    expect(links[0]).toHaveAttribute("href", "/properties/$propertyId/prop-101");
    await user.click(links[0]);
    await user.click(links[1]);
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenNthCalledWith(1, "prop-101");
    expect(onSelect).toHaveBeenNthCalledWith(2, "prop-101");
    });
    it("renders fallback image state and handles missing location/type fields", () => {
    const property = createProperty({
      id: "prop-202",
      structure: "   ",
      privacyType: "Private room",
      location: null,
      photos: [],
    });
    render(<PropertyCard property={property} />);
    expect(screen.getByText("No image available")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View Private room, Location unavailable" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Private room in");
  });
   it("falls back to stay when both structure and privacyType are absent", () => {
    const property = createProperty({
        id: "prop-303",
        structure: null,
        privacyType: null,
        location: { neighborhood: "", city: "Hawassa"},
        photos: []
    });
    render(<PropertyCard property={property} />);
    expect(screen.getByRole("link", { name: "View Stay in Hawassa, Hawassa" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Stay in Hawassa" })).toBeInTheDocument();
   })
})