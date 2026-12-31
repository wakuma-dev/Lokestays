import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnchorHTMLAttributes } from 'react';
import { render, screen, within } from '@/test/utils/render';
import FooterLegal from './FooterLegal';
vi.mock('@tanstack/react-router', async () => {
  const react = await import('react');
  interface MockLinkProps
    extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    readonly to: string;
  }
  const MockLink = react.forwardRef<HTMLAnchorElement, MockLinkProps>(
    function MockLink({ to, children, ...props }, ref) {
      return react.createElement('a', { ...props, ref, href: to }, children);
    }
  );
  return { Link: MockLink };
});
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
  it('renders accessible landmark hierarchy and semantic list structure', () => {
    render(<FooterLegal />);
    const region = screen.getByRole('region', { name: /^legal$/i });
    expect(region).toBeInTheDocument();
    const heading = within(region).getByRole('heading', {
      level: 2,
      name: /^legal$/i,
    });
    expect(heading).toHaveAttribute('id', 'footer-legal-heading');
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