import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/toast";
import { Heart } from "lucide-react";
import { cn } from "cn";
import {
    useAddWishlistMutation,
    useRemoveWishlistMutation,
} from "../mutations/wishlistMutations";
import { useWishlistQuery } from "../queries/wishlistQueries";
import { useAuthStore } from "@/feature/auth";

interface WishlistProps {
    propertyId: string;
    className?: string;
}

export default function WishlistButton({ propertyId, className }: WishlistProps){
    const user = useAuthStore((state) => state.user);
    const navigate = useNavigate();
    const { data: wishlists = [] } = useWishlistQuery(user?.uid ?? "");
    const isWishlisted = wishlists.some((wishlist) => wishlist.propertyId === propertyId);
    const { add } = useToast();
    const addMutation = useAddWishlistMutation(user?.uid ?? "");
    const removeMutation = useRemoveWishlistMutation(user?.uid ?? "");

    async function handleWishlistClick(){
        if(!user){
            navigate({
                to: "/login"
            });
            return;
        }

        try {
            if(isWishlisted){
                await removeMutation.mutateAsync({ propertyId });
                add({
                    type: "remove",
                    title: "Removed",
                    description: "Removed from wishlist",
                });
            } else {
                await addMutation.mutateAsync({ propertyId });
                add({
                    type: "add",
                    title: "Added",
                    description: "Saved to wishlist",
                });
            }
        } catch (error: unknown) {
            console.error("Wishlist operation failed:", error);
            add({
                type: "error",
                title: "Error",
                description: "Wishlist operation failed",
            });
        }
    }

    return(
    <Button variant="outline"
            type="button"
            onClick={() => void handleWishlistClick()}
            disabled={addMutation.isPending || removeMutation.isPending}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isWishlisted}
            className={cn(
                "cursor-pointer border-0 bg-transparent p-0 hover:bg-transparent",
                className,
            )}>
        <Heart
            strokeWidth={1.5}
            className={`size-7 transition-all duration-200 ease-out ${
                isWishlisted ? "text-white fill-[#ff385c]" : 
                 "fill-black/35 text-white"}
            `}
        />
       </Button>
    );
}
