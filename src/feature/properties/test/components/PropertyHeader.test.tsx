import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, render, fireEvent } from "@/test/utils/render";
import  PropertyHeader  from "../../components/PropertyHeader";
import React from "react";
const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => mockNavigate
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) => (
    <button {...props}>{children}</button>
  ),
}));
vi.mock("lucide-react", () => ({
  ArrowRight: () => <svg data-testid="arrow-right-icon" />,
}));
describe("PropertyHeader", () => {
    beforeEach(() => {
        mockNavigate.mockReset();
    });
    it("renders title and accessible button label with city only", () => {
    render(<PropertyHeader title="Stays in Addis Ababa" city="Addis Ababa" />);
    expect(screen.getByRole("heading", { level: 2, name: "Stays in Addis Ababa" })).toBeInTheDocument();
    const button = screen.getByRole("button", {
      name: "See all stays in Addis Ababa",
    });
    expect(button).toHaveAttribute("type", "button");
    expect(screen.getByTestId("arrow-right-icon")).toBeInTheDocument();
  });
  it("includes neighborhood in aria-label and navigates with city and neighborhood search params", () => {
    render(
      <PropertyHeader
        title="Bole Apartments"
        city="Addis Ababa"
        neighborhood="Bole"
      />
    );
   const button = screen.getByRole("button", {
      name: "See all stays in Bole, Addis Ababa",
    });
    fireEvent.click(button);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/properties/properties",
      search: {
        city: "Addis Ababa",
        neighborhood: "Bole",
      },
    });
  });
  it("passes undefined neighborhood when omitted and handles multiple clicks deterministically", () => {
    render(<PropertyHeader title="Featured Stays" city="Hawassa" />);
    const button = screen.getByRole("button", {
      name: "See all stays in Hawassa",
    });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(mockNavigate).toHaveBeenCalledTimes(2);
    expect(mockNavigate).toHaveBeenLastCalledWith({
      to: "/properties/properties",
      search: {
        city: "Hawassa",
        neighborhood: undefined,
      },
    });
  });
});