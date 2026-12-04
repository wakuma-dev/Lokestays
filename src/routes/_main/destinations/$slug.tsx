import { createFileRoute, notFound } from "@tanstack/react-router";
import { destinations } from "@/feature/destinations/data/destinations";

export const Route = createFileRoute("/_main/destinations/$slug")({
  loader: ({ params }) => {
    const destination = destinations.find(
      (item) => item.slug === params.slug,
    );

    if (!destination) {
      throw notFound();
    }

    return { destination };
  },
  component: DestinationPage,
});

function DestinationPage() {
  const { destination } = Route.useLoaderData();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-6">
        <div className="relative h-[280px] overflow-hidden rounded-2xl sm:h-[380px]">
          <img
            src={destination.imageUrl}
            alt={destination.name}
            className="size-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          <div className="absolute bottom-0 left-0 p-6 text-white sm:p-10">
            <h1 className="text-3xl font-semibold sm:text-5xl">
              Explore {destination.name}
            </h1>

            <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
              {destination.description}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}