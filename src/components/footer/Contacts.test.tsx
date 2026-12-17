import { afterEach, describe, vi, it } from "vitest";
import Contacts from "./Contacts";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

interface ExpectedContact {
  readonly id: "phone" | "email" | "location";
  readonly label: string;
  readonly href: string;
  readonly protocol: "tel:" | "mailto:" | "https:";
}
const ALLOWED_PROTOCOLS = new Set<string>(["tel:", "mailto:", "https:"]);
const E164_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXPECTED_CONTACTS: readonly ExpectedContact[] = [
  {
    id: "phone",
    label: "+251911123456",
    href: "tel:+251911123456",
    protocol: "tel:",
  },
  {
    id: "email",
    label: "info@lokestays.ca",
    href: "mailto:info@lokestays.ca",
    protocol: "mailto:",
  },
  {
    id: "location",
    label: "Bole, Addis Ababa, Ethiopia",
    href: "https://www.google.com/maps/search/?api=1&query=Bole%2C+Addis+Ababa%2C+Ethiopia",
    protocol: "https:",
  },
];
describe("Contacts", () => {
    afterEach(() => {
        cleanup();
    });
    it("exposes accessible landmark structure and heading linkage", () => {
        render(<Contacts />);
        const region = screen.getByRole("region", { name: "Core Contacts"});
        const heading = within(region).getByRole("heading", {
            level: 2,
            name: "Core Contacts"
        });
        expect(heading).not.toBe("");
        expect(region).toHaveAttribute("aria-labelledby", "heading-id");
        const nav = within(region).getByRole("navigation", {
        name: "Contact information",
        });
        const list = within(nav).getByRole("list");
        const items = within(list).getAllByRole("listitem");
        expect(items).toHaveLength(EXPECTED_CONTACTS.length);
    });
    it("renders all contact links in deterministic order without icon text leakage", () => {
    render(<Contacts />);
    const nav = screen.getByRole("navigation", { name: "Contact information" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(EXPECTED_CONTACTS.length);
    const renderedPairs = links.map((link) => ({
      label: link.textContent?.trim() ?? "",
      href: link.getAttribute("href") ?? "",
    }));
     expect(renderedPairs).toEqual(
        EXPECTED_CONTACTS.map(({label, href}) => ({ label, href }))
     );
    });
    it.each(EXPECTED_CONTACTS)(
    "renders valid $id link, safe URI protocol, and hidden decorative icon",
    ({ label, href, protocol }) => {
      render(<Contacts />);
      const link = screen.getByRole("link", { name: label })
      const rawHref = link.getAttribute("href");
      expect(rawHref).toBe(href);
      if (rawHref === null) {
        throw new Error(`Missing href attribute on link "${label}"`);
      }
      const parsed = new URL(rawHref);
      expect(ALLOWED_PROTOCOLS.has(parsed.protocol)).toBe(true);
      expect(parsed.protocol).toBe(protocol);
      if(protocol === "tel:"){
        expect(parsed.pathname).toMatch(E164_PHONE_PATTERN);
      }
      if(protocol === "mailto:"){
        expect(parsed.pathname).toMatch(EMAIL_PATTERN);
      }
      const icon = link.querySelector("svg");
      if (icon === null) {
        throw new Error(`Expected decorative SVG icon inside link "${label}"`);
      }

      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).toHaveAttribute("focusable", "false");
      expect(icon).toHaveAttribute("width", "16");
      expect(icon).toHaveAttribute("height", "16");
    });
    it("encodes Google Maps destination query parameters accurately", () => {
    render(<Contacts />);
    const mapLink = screen.getByRole("link", {
        name: "Bole, Addis Ababa, Ethiopia"
    });
    const rawHref = mapLink.getAttribute("href");
    if (rawHref === null) {
      throw new Error("Missing href attribute on location link");
    }
    const parsed = new URL(rawHref);
    expect(parsed.origin).toBe("https://www.google.com");
    expect(parsed.pathname).toBe("/maps/search/");
    expect(parsed.searchParams.get("api")).toBe("1");
    expect(parsed.searchParams.get("query")).toBe("Bole, Addis Ababa, Ethiopia");
    });
    it("supports sequential keyboard Tab navigation across all links", async () => {
    const user = userEvent.setup();
    render(<Contacts />);
    for (const contact of EXPECTED_CONTACTS) {
      await user.tab();
      expect(screen.getByRole("link", { name: contact.label })).toHaveFocus();
    }
  });
})