import { useLocation } from "@tanstack/react-router";
import { DesktopSearchBar, MobileSearchBar } from "@/feature/search";
import { useSearchSubmit } from "@/feature/search/hooks/useSearchSubmit";
import Logo from "./Logo";
import NavActions from "./NavActions";
import { DestinationFilters } from "@/feature/destination-properties";
export default function Navbar() {
  const location = useLocation();
  const hideSearchPaths = ["/wishlist", "/profile"];
  const isPropertyDetailsPage = /^\/properties\/[^/]+$/.test(
    location.pathname,
  );
  const isDestinationPage = /^\/destinations\/[^/]+$/.test(
  location.pathname,
);
  const destinationSlug = isDestinationPage
    ? location.pathname.split("/").pop() ?? ""
    : "";
  const destinationName = destinationSlug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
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
      {isDestinationPage && (
        <div className="mx-auto w-full max-w-[1600px] px-4 pb-3 pt-5 sm:px-6 sm:py-0 md:px-8 lg:px-12">
          <DestinationFilters
            onBack={() => window.history.back()}
            mobileSearchBar={
              <MobileSearchBar
                onSearch={handleSubmit}
                collapsedContent={
                  <span className="min-w-0 text-center leading-tight">
                    <span className="block truncate text-[16px] font-semibold text-[#222222]">
                      Homes in {destinationName}
                    </span>
                    <span className="mt-1 block truncate text-[13px] font-medium text-[#717171]">
                      Any weekend · Add guests
                    </span>
                  </span>
                }
              />
            }
          />
        </div>
      )}
      <div 
        aria-hidden="true"
        className="hidden sm:block w-full border-t border-t-gray-200" 
      />
    </header>
  );
}