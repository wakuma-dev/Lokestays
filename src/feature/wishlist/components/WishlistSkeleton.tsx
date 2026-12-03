import { Skeleton } from "@/components/ui/skeleton";
interface WishlistSkeletonProps {
    count: number;
}
export default function WishlistSkeleton({count}: WishlistSkeletonProps){
    return(
       <section className="min-h-screen h-auto w-full max-w-7xl mx-auto  bg-white p-4 sm:pt-32 md:pt-36 sm:px-6 md:px-8 lg:px-12">
        <div className="flex flex-col gap-2">
            <Skeleton className="w-64 h-7.5" />
            <Skeleton className="w-full h-1 rounded-full" />
        </div>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3 lg:gap-4">
            {Array.from({length: count}, (_, index) => (
                <div key={index}>
                    <Skeleton className="aspect-square w-full rounded-xl" />
                </div>
            ))}
        </div>
      </section> 
    )
}
 