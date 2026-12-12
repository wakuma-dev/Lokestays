import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import FooterLegal from './FooterLegal';

vi.mock('@tanstack/react-router', () => ({
  Link: React.forwardRef<
    HTMLAnchorElement,
    React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
  >(({ to, children, ...props }, ref) => (
    <a ref={ref} href={to} {...props}>
      {children}
    </a>
  )),
}));

interface ExpectedRouteSpec {
  readonly label: string;
  readonly path: '/privacy' | '/terms' | '/cookie';
}

const EXPECTED_LEGAL_ROUTES: readonly ExpectedRouteSpec[] = [
  { label: 'Privacy', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
  { label: 'Cookie', path: '/cookie' },
] as const;

describe('FooterLegal Component Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Time Complexity: O(N) where N = number of legal links (N = 3, effectively O(1)).
   * Space Complexity: O(1) DOM nodes allocated in JSDOM.
   */
  it('renders accessible landmark hierarchy and semantic list structure', () => {
    render(<FooterLegal />);

    // Verify <section> landmark bound via aria-labelledby to its heading
    const region = screen.getByRole('region', { name: /^legal$/i });
    expect(region).toBeInTheDocument();

    const heading = within(region).getByRole('heading', {
      level: 2,
      name: /^legal$/i,
    });
    expect(heading).toHaveAttribute('id', 'footer-legal-heading');

    // Verify <nav> landmark and inner <ul> list semantics
    const nav = within(region).getByRole('navigation', {
      name: /legal information/i,
    });
    const list = within(nav).getByRole('list');
    const listItems = within(list).getAllByRole('listitem');

    expect(listItems).toHaveLength(EXPECTED_LEGAL_ROUTES.length);
  });

  it('renders exact legal routes, order, and new-tab target attributes', () => {
    render(<FooterLegal />);

    const nav = screen.getByRole('navigation', { name: /legal information/i });
    const links = within(nav).getAllByRole('link');

    expect(links).toHaveLength(EXPECTED_LEGAL_ROUTES.length);

    EXPECTED_LEGAL_ROUTES.forEach(({ label, path }, index) => {
      const link = links[index];
      expect(link).toHaveTextContent(label);
      expect(link).toHaveAttribute('href', path);
      expect(link).toHaveAttribute('target', '_blank');
    });
  });

  it('enforces focus-visible, motion-reduce, and typography utility contracts', () => {
    render(<FooterLegal />);

    const privacyLink = screen.getByRole('link', { name: /^privacy$/i });
    expect(privacyLink).toHaveClass(
      'focus-visible:outline-2',
      'focus-visible:outline-offset-2',
      'motion-reduce:transition-none',
      'hover:underline'
    );
  });
});