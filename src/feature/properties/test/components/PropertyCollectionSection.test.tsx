import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@/test/utils/render";
import React from "react";
import type { Properties } from "../../schema/propertiesSchema";
import PropertyCollectionSection from "../../components/PropertyCollectionSection";
vi.mock(import("@tanstack/react-router"), async (importOriginal) => {
  const actual = await importOriginal();
  const MockLink = ({
    to,
    params,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    to: string;
    params?: Record<string, string>;
  }) => {
    const href = params?.slug ? to.replace("$slug", params.slug) : to;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
  return {
    ...actual,
    Link: MockLink as typeof actual.Link,
  };
});
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => <button {...props}>{children}</button>,
}));
vi.mock("@/components/ui/aspect-ratio", () => ({
  AspectRatio: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLDivElement> & { ratio?: number }) => (
    <div {...props}>{children}</div>
  ),
}));
vi.mock(import("lucide-react"), async (importOriginal) => {
  const actual = await importOriginal();
  const mockIcon = (testId: string) =>
    React.forwardRef<
      SVGSVGElement,
      React.ComponentProps<typeof actual.ArrowRight>
    >((props, ref) => <svg ref={ref} {...props} data-testid={testId} />);
  return {
    ...actual,
    ArrowRight: mockIcon("arrow-right-icon"),
    ChevronLeft: mockIcon("chevron-left-icon"),
    ChevronRight: mockIcon("chevron-right-icon"),
  };
});
vi.mock("../../components/PropertyHeader", () => ({
  default: ({
    title,
    city,
    neighborhood,
  }: {
    title: string;
    city: string;
    neighborhood?: string;
  }) => (
    <div data-testid="property-header">
      {title} - {city} - {neighborhood ?? "none"}
    </div>
  ),
}));
const onSelectPropertyMock = vi.fn();
vi.mock("../../components/PropertyCard", () => ({
  default: ({
    property,
    onSelect,
  }: {
    property: Properties;
    onSelect: (id: string) => void;
  }) => (
    <button
      type="button"
      data-testid={`property-card-${property.id}`}
      onClick={() => onSelect(property.id)}
    >
      {property.id}
    </button>
  ),
}));
function makeProperty(
  id: string,
  photos: Array<{ url: string; position: number }> = [],
): Properties {
  return {
    id,
    photos,
  } as unknown as Properties;
}
describe("PropertyCollectionSection", () => {
  beforeEach(() => {
    onSelectPropertyMock.mockReset();
  });
  it("returns null when properties array is empty", () => {
    const { container } = render(
      <PropertyCollectionSection
        title="Empty Collection"
        city="Addis Ababa"
        neighborhood={null}
        properties={[]}
        onSelectProperty={onSelectPropertyMock}
      />,
    );
    expect(container.firstChild).toBeNull();
  });
  it("renders header, cards, cover collage in position order, and slugified See all link", () => {
    const properties: Properties[] = [
      makeProperty("p1", [
        { url: "https://example.com/p1-second.jpg", position: 2 },
        { url: "https://example.com/p1-cover.jpg", position: 0 },
      ]),
      makeProperty("p2", [
        { url: "https://example.com/p2-cover.jpg", position: 1 },
      ]),
      makeProperty("p3", [
        { url: "https://example.com/p3-cover.jpg", position: 0 },
      ]),
      makeProperty("p4", [
        { url: "https://example.com/p4-ignored.jpg", position: 0 },
      ]),
    ];
    const { container } = render(
      <PropertyCollectionSection
        title="Top Stays"
        city="  Addis Ababa  "
        neighborhood={null}
        properties={properties}
        onSelectProperty={onSelectPropertyMock}
      />,
    );
    expect(screen.getByTestId("property-header")).toHaveTextContent(
      "Top Stays - Addis Ababa - none",
    );
    expect(screen.getByTestId("property-card-p1")).toBeInTheDocument();
    expect(screen.getByTestId("property-card-p4")).toBeInTheDocument();
    const seeAllLink = screen.getByRole("link", {
      name: "Show all properties in Addis Ababa",
    });
    expect(seeAllLink).toHaveAttribute(
      "href",
      "/destinations/addis-ababa",
    );
    const collageImgs = Array.from(container.querySelectorAll("img")).map(
      (img) => img.getAttribute("src"),
    );
    expect(collageImgs).toEqual([
      "https://example.com/p1-cover.jpg",
      "https://example.com/p2-cover.jpg",
      "https://example.com/p3-cover.jpg",
    ]);
  });
  it("renders fallback ArrowRight icon when no cover photos exist", () => {
    const { container } = render(
      <PropertyCollectionSection
        title="No Photos"
        city="Hawassa"
        neighborhood="Tabor"
        properties={[makeProperty("p1", [])]}
        onSelectProperty={onSelectPropertyMock}
      />,
    );
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByTestId("arrow-right-icon")).toBeInTheDocument();
  });
  it("scrolls carousel smoothly left and right via control buttons", () => {
    const { container } = render(
      <PropertyCollectionSection
        title="Featured"
        city="Bahir Dar"
        neighborhood={null}
        properties={[makeProperty("p1")]}
        onSelectProperty={onSelectPropertyMock}
      />,
    );
    const carousel = container.querySelector(
      ".overflow-x-auto",
    ) as HTMLDivElement;
    Object.defineProperty(carousel, "clientWidth", {
      value: 1000,
      configurable: true,
    });
    const scrollByMock = vi.fn();
    carousel.scrollBy = scrollByMock;
    fireEvent.click(
      screen.getByRole("button", { name: "Scroll properties right" }),
    );
    expect(scrollByMock).toHaveBeenCalledWith({
      left: 800,
      behavior: "smooth",
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Scroll properties left" }),
    );
    expect(scrollByMock).toHaveBeenCalledWith({
      left: -800,
      behavior: "smooth",
    });
  });
  it("suppresses click propagation after pointer drag exceeds threshold and updates scroll state", () => {
    const { container } = render(
      <PropertyCollectionSection
        title="Draggable"
        city="Addis Ababa"
        neighborhood="Bole"
        properties={[makeProperty("p1")]}
        onSelectProperty={onSelectPropertyMock}
      />,
    );
    const carousel = container.querySelector(
      ".overflow-x-auto",
    ) as HTMLDivElement;
    let scrollLeftValue = 200;
    Object.defineProperty(carousel, "scrollLeft", {
      get: () => scrollLeftValue,
      set: (val: number) => {
        scrollLeftValue = val;
      },
      configurable: true,
    });
    const setPointerCaptureMock = vi.fn();
    const releasePointerCaptureMock = vi.fn();
    carousel.setPointerCapture = setPointerCaptureMock;
    carousel.releasePointerCapture = releasePointerCaptureMock;
    carousel.hasPointerCapture = vi.fn(() => true);
    fireEvent.scroll(carousel);
    expect(carousel.className).toContain("scroll-pl-0");
    fireEvent.pointerDown(carousel, {
      pointerType: "mouse",
      button: 0,
      clientX: 400,
      pointerId: 1,
    });
    fireEvent.pointerMove(carousel, {
      pointerType: "mouse",
      clientX: 250,
      pointerId: 1,
    });
    expect(setPointerCaptureMock).toHaveBeenCalledWith(1);
    expect(scrollLeftValue).toBe(350);
    const card = screen.getByTestId("property-card-p1");
    const captureHandler = vi.fn((e: MouseEvent) => {
      e.preventDefault();
    });
    carousel.addEventListener("click", captureHandler, { capture: true });
    fireEvent.pointerUp(carousel, { pointerId: 1 });
    fireEvent.click(card);
    expect(releasePointerCaptureMock).toHaveBeenCalledWith(1);
    expect(onSelectPropertyMock).not.toHaveBeenCalled();
    fireEvent.click(card);
    expect(onSelectPropertyMock).toHaveBeenCalledWith("p1");
  });
});