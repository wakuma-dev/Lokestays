import { useLocation } from "@tanstack/react-router";
import { DesktopSearchBar, MobileSearchBar } from "@/feature/search";
import { useSearchSubmit } from "@/feature/search/hooks/useSearchSubmit";
import Logo from "./Logo";
import NavActions from "./NavActions";

export default function Navbar() {
  const location = useLocation();
  const hideSearchPaths = ["/wishlist", "/profile"];
  const isPropertyDetailsPage = /^\/properties\/[^/]+$/.test(
    location.pathname,
  );
  const isDestinationPage = /^\/destinations\/[^/]+$/.test(
  location.pathname,
);
 const shouldHideSearch = hideSearchPaths.includes(location.pathname) || isDestinationPage || isPropertyDetailsPage;
  console.log("Current Pathname:", location.pathname, "| Should Hide Search:", shouldHideSearch);
  const { handleSubmit } = useSearchSubmit();

  return (
    <header className="fixed inset-x-0 z-50 backdrop-blur-xl bg-white sm:bg-[#fbfbfb] w-full flex flex-col gap-4 md:pt-5">
      <nav 
        aria-label="Main navigation"
        className="hidden sm:flex items-center justify-between w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12"
      >
        <Logo />
        <NavActions />
      </nav>

      {/* Renders ONLY if the current pathname is NOT in hideSearchPaths */}
      {!shouldHideSearch && (
        <>
          <DesktopSearchBar onSearch={handleSubmit} />
          <MobileSearchBar onSearch={handleSubmit} />
        </>
      )}
      
      <div 
        aria-hidden="true"
        className="hidden sm:block w-full border-t border-t-gray-200" 
      />
    </header>
  );
}