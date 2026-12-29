import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import PropertyGrid from "../../components/PropertyGrid";
import type { Properties } from "../../schema/propertiesSchema";
const mockPropertyCard = vi.fn(
  ({
    property,
    onSelect
  }: {
    property: Properties;
    onSelect: (id: string) => void;
  }) => (
    <button
      type="button"
      data-testid={`property-card-${property.id}`}
      onClick={() => onSelect(property.id)}>
      {property.id}
    </button>
  ),
);
vi.mock("../../components/PropertyCard", () => ({
  default: (props: {
    property: Properties;
    onSelect: (id: string) => void;
  }) => mockPropertyCard(props),
}));
const createMockProperty = (id: string): Properties =>
  ({
    id,
    photos: [{ url: `https://example.com/${id}.jpg`, position: 0 }]
  }) as Properties;
describe("PropertyGrid", () => {
  const onSelectProperty = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("renders one PropertyCard per property and forwards property and onSelect props", () => {
    const properties: Properties[] = [
      createMockProperty("prop-1"),
      createMockProperty("prop-2"),
      createMockProperty("prop-3"),
    ];
    render(
      <PropertyGrid
        properties={properties}
        onSelectProperty={onSelectProperty}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(mockPropertyCard).toHaveBeenCalledTimes(3);
    expect(mockPropertyCard).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        property: properties[0],
        onSelect: onSelectProperty,
      }),
    );
    expect(mockPropertyCard).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        property: properties[1],
        onSelect: onSelectProperty,
      }),
    );
    expect(mockPropertyCard).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        property: properties[2],
        onSelect: onSelectProperty,
      }),
    );
  });
  it("renders an empty grid container when properties is empty", () => {
    const { container } = render(
      <PropertyGrid properties={[]} onSelectProperty={onSelectProperty} />,
    );
    const grid = container.firstElementChild as HTMLElement;
    expect(grid).toBeInTheDocument();
    expect(grid.children).toHaveLength(0);
    expect(mockPropertyCard).not.toHaveBeenCalled();
  });
  it("invokes onSelectProperty with the selected property id", () => {
    const properties: Properties[] = [
      createMockProperty("prop-alpha"),
      createMockProperty("prop-beta"),
    ];
    render(
      <PropertyGrid
        properties={properties}
        onSelectProperty={onSelectProperty}
      />,
    );
    fireEvent.click(screen.getByTestId("property-card-prop-beta"));
    expect(onSelectProperty).toHaveBeenCalledTimes(1);
    expect(onSelectProperty).toHaveBeenCalledWith("prop-beta");
  });
  it("applies expected responsive Tailwind grid layout classes", () => {
    const { container } = render(
      <PropertyGrid properties={[]} onSelectProperty={onSelectProperty} />,
    );
   const grid = container.firstElementChild as HTMLElement;
    expect(grid).toHaveClass(
      "grid",
      "w-full",
      "mx-auto",
      "max-w-[1600px]",
      "grid-cols-2",
      "gap-x-0",
      "gap-y-4",
      "sm:grid-cols-3",
      "md:grid-cols-4",
      "lg:grid-cols-7",
    );
  });
});