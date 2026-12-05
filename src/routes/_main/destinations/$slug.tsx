import { createFileRoute } from "@tanstack/react-router";
import Destination from "@/pages/Destination";
export const Route = createFileRoute("/_main/destinations/$slug")({
     component: Destination
});

