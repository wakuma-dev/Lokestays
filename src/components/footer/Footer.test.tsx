import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import Footer from './Footer';
vi.mock('./FooterAbout', () => ({
  default: () => <section data-testid="mock-footer-about">FooterAbout</section>,
}));

vi.mock('./FooterLegal', () => ({
  default: () => <section data-testid="mock-footer-legal">FooterLegal</section>,
}));

vi.mock('./Contacts', () => ({
  default: () => <section data-testid="mock-contacts">Contacts</section>,
}));

vi.mock('./FooterBottom', () => ({
  default: () => <div data-testid="mock-footer-bottom">FooterBottom</div>,
}));

describe('Footer Component Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Time Complexity: O(1) — constant number of child landmarks (4) and structural dividers (2).
   * Space Complexity: O(1) — fixed shallow DOM tree allocated in JSDOM.
   */
  it('renders the primary contentinfo landmark with accessible label', () => {
    render(<Footer />);

    const footerLandmark = screen.getByRole('contentinfo', { name: /^footer$/i });
    expect(footerLandmark).toBeInTheDocument();
    expect(footerLandmark.tagName).toBe('FOOTER');
  });

  it('composes all required child sections in deterministic DOM order', () => {
    render(<Footer />);

    const footer = screen.getByRole('contentinfo', { name: /^footer$/i });
    const about = within(footer).getByTestId('mock-footer-about');
    const legal = within(footer).getByTestId('mock-footer-legal');
    const contacts = within(footer).getByTestId('mock-contacts');
    const bottom = within(footer).getByTestId('mock-footer-bottom');

    expect(about).toBeInTheDocument();
    expect(legal).toBeInTheDocument();
    expect(contacts).toBeInTheDocument();
    expect(bottom).toBeInTheDocument();

    // Verify strict visual/reading-order hierarchy using Bitmask Node Position
    expect(
      about.compareDocumentPosition(legal) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      legal.compareDocumentPosition(contacts) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      contacts.compareDocumentPosition(bottom) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('hides decorative horizontal dividers from the accessibility tree', () => {
    const { container } = render(<Footer />);

    const hiddenDividers = container.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenDividers).toHaveLength(2);

    hiddenDividers.forEach((divider) => {
      expect(divider).toBeEmptyDOMElement();
    });
  });

  it('enforces responsive grid and container layout contracts', () => {
    render(<Footer />);

    const footer = screen.getByRole('contentinfo', { name: /^footer$/i });
    expect(footer).toHaveClass('bg-[#FBFBFB]', 'w-full', 'flex', 'flex-col');

    const gridContainer = screen.getByTestId('mock-footer-about').parentElement;
    expect(gridContainer).toHaveClass(
      'max-w-[1600px]',
      'mx-auto',
      'grid',
      'grid-cols-1',
      'md:grid-cols-2',
      'lg:grid-cols-3'
    );
  });
});