import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { destinations } from "../data/destinations";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AspectRatio } from "@/components/ui/aspect-ratio";
export default function DestinationCarousel(){
    const containerRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const updateScrollState = useCallback(() => {
        const container = containerRef.current;
        if(!container) return;
        setCanScrollLeft(container.scrollLeft > 0);
        setCanScrollRight(
            container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
        );
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if(!container) return;
        updateScrollState();
        const resizeObserver = new ResizeObserver(updateScrollState);
        resizeObserver.observe(container);
        return () => resizeObserver.disconnect();
    }, [updateScrollState]);

    const handleScroll = (direction: "left" | "right") => {
        const container = containerRef.current;
        const firstItem = container?.firstElementChild;
        if(!container || !firstItem) return;
        const gap = Number.parseFloat(getComputedStyle(container).columnGap) || 0;
        const scrollAmount = firstItem.getBoundingClientRect().width + gap;
        container.scrollBy({left: direction === "right" ? scrollAmount : -scrollAmount,
        behavior: "smooth",
    });
    }
    return(
     <section className="w-full flex flex-col items-start space-y-3">
      <div className="w-full flex items-center justify-between px-4 md:px-0">
            <h1 className="text-[20px] leading-[26px] tracking-tight
             text-[#222222] font-semibold">Destination for you</h1>
             <div className="hidden sm:flex gap-2">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => handleScroll("left")}
                  disabled={!canScrollLeft}
                  size="icon"
                  className="rounded-full cursor-pointer">
                    <ChevronLeft />
                  </Button>
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={() => handleScroll("right")}
                    disabled={!canScrollRight}
                    size="icon"
                    className="rounded-full cursor-pointer">
                        <ChevronRight />
                    </Button>
             </div>
        </div>
        <div ref={containerRef}
             onScroll={updateScrollState}
             className="grid w-full grid-flow-col grid-rows-1 auto-cols-[100px] pl-4 pr-4 md:pl-0 md:pr-0 mx-auto max-w-[1600px] gap-2.5 md:auto-cols-[calc(16.666667%_-_11.667px)] md:gap-3.5 lg:auto-cols-[calc(10%_-_12.6px)] overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
         {destinations.map((destination) => (
            <Link 
               key={destination.slug}
               to="/destinations/$slug"
               params={{ slug: destination.slug }}
               className="group w-full">
              <div className="flex flex-col gap-2">
              <AspectRatio
                    ratio={1}
                    className="w-full overflow-hidden rounded-xl">
              <img
                src={destination.imageUrl}
                alt={destination.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
              </AspectRatio>
            </div>

            <h3 className="text-[14px] leading-[20px] font-normal tracking-tight text-[#222222]">
              {destination.name}
            </h3>

            <p className="line-clamp-2 text-[12px] leading-[16px] font-normal text-[#6c6c6c]">
              {destination.description}
            </p>
               </Link>
         ))}
        </div>
     </section>
    )
}