import { useRef, useState } from "react";
import type React from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { AspectRatio } from "@/components/ui/aspect-ratio";
import type { Properties } from "../schema/propertiesSchema";
import PropertyCard from "./PropertyCard";
import PropertyHeader from "./PropertyHeader";
import { Button } from "@/components/ui/button";

interface DragState {
  isDragging: boolean;
  startX: number;
  startScrollLeft: number;
}

interface PropertyCollectionSectionProps {
  title: string;
  city: string;
  neighborhood: string | null;
  properties: Properties[];
  onSelectProperty: (propertyId: string) => void;
}

export default function PropertyCollectionSection({
  title,
  city,
  neighborhood,
  properties,
  onSelectProperty,
}: PropertyCollectionSectionProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const showAllPhotoUrls = properties.slice(0, 3).flatMap((property) => {
    const coverPhoto = [...property.photos].sort(
      (first, second) => first.position - second.position,
    )[0];

    return coverPhoto ? [coverPhoto.url] : [];
  });

  const dragStateRef = useRef<DragState>({
    isDragging: false,
    startX: 0,
    startScrollLeft: 0,
  });

  const hasDraggedRef = useRef(false);

  // Start tracking mouse movement without capturing the pointer.
  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;

    const carousel = carouselRef.current;
    if (!carousel) return;

    dragStateRef.current = {
      isDragging: true,
      startX: event.clientX,
      startScrollLeft: carousel.scrollLeft,
    };

    hasDraggedRef.current = false;
  };

  // Start dragging only after the pointer moves beyond the threshold.
  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const carousel = carouselRef.current;
    const drag = dragStateRef.current;

    if (!carousel || !drag.isDragging) return;

    const distance = event.clientX - drag.startX;

    if (Math.abs(distance) > 5 && !hasDraggedRef.current) {
      hasDraggedRef.current = true;

      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (hasDraggedRef.current) {
      carousel.scrollLeft = drag.startScrollLeft - distance;
    }
  };

  // Finish the current drag operation.
  const handlePointerUp = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    dragStateRef.current.isDragging = false;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Prevent accidental navigation after dragging.
  const handleClickCapture = (
    event: React.MouseEvent<HTMLDivElement>,
  ) => {
    if (!hasDraggedRef.current) return;

    event.preventDefault();
    event.stopPropagation();

    hasDraggedRef.current = false;
  };

  // Scroll the carousel using navigation buttons.
  const scrollCarousel = (direction: "left" | "right") => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    carousel.scrollBy({
      left:
        direction === "right"
          ? carousel.clientWidth * 0.8
          : -carousel.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  if (properties.length === 0) return null;

  return (
    <section className="space-y-3">
      {/* Collection heading and navigation controls */}
      <div className="flex items-center justify-between">
        <PropertyHeader
          title={title}
          city={city}
          neighborhood={neighborhood ?? undefined}
        />

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => scrollCarousel("left")}
            aria-label="Scroll properties left"
            className="size-7 cursor-pointer rounded-full border border-border bg-[#ebebeb] transition hover:bg-muted"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => scrollCarousel("right")}
            aria-label="Scroll properties right"
            className="size-7 cursor-pointer rounded-full border border-border bg-[#ebebeb] transition hover:bg-muted"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Property carousel */}
      <div
        ref={carouselRef}
        onScroll={(event) => setIsScrolled(event.currentTarget.scrollLeft > 0)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClickCapture={handleClickCapture}
        className={`w-full min-w-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isScrolled ? "scroll-pl-0" : "scroll-pl-4 sm:scroll-pl-0"
        }`}
      >
        <div className="flex w-full gap-3 pb-3">
          <div
            aria-hidden="true"
            className={`-mr-3 shrink-0 ${
              isScrolled ? "w-0" : "w-4 sm:w-0"
            }`}
          />
          {properties.map((property) => (
            <div
              key={property.id}
              className="
                min-w-0 grow-0 shrink-0 snap-start
                basis-[calc(45.4545%_-_10.9091px)]
                sm:basis-[calc(25%_-_9px)]
                lg:basis-[calc(14.2857%_-_10.2857px)]
              "
            >
              <PropertyCard
                property={property}
                onSelect={onSelectProperty}
              />
            </div>
          ))}

          <div
            className="
              min-w-0 grow-0 shrink-0 snap-start
              basis-[calc(45.4545%_-_10.9091px)]
              sm:basis-[calc(25%_-_9px)]
              lg:basis-[calc(14.2857%_-_10.2857px)]
            "
          >
            <Link
              to="/properties/properties"
              search={{
                city,
                neighborhood: neighborhood ?? undefined,
              }}
              aria-label={`Show all properties in ${city}`}
              className="block w-full"
            >
              <AspectRatio
                ratio={1}
                className="relative w-full overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  {showAllPhotoUrls.length > 0 ? (
                    <div className="relative h-28 w-36" aria-hidden="true">
                      {showAllPhotoUrls.map((photoUrl, index) => (
                        <div
                          key={`${photoUrl}-${index}`}
                          className={`absolute h-[68px] w-[92px] overflow-hidden rounded-lg border-4 border-white shadow-md ${
                            index === 0
                              ? "left-2 top-7 -rotate-12"
                              : index === 1
                                ? "left-7 top-2 rotate-[-4deg]"
                                : "left-12 top-7 rotate-12"
                          }`}
                        >
                          <img
                            src={photoUrl}
                            alt=""
                            className="relative z-[1] h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                      <ArrowRight className="size-5" />
                    </span>
                  )}
                  <span className="text-[14px] font-semibold text-[#222222]">
                    See all
                  </span>
                </div>
              </AspectRatio>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}