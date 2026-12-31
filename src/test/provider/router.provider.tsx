import { createMemoryHistory, 
         createRootRoute, 
         createRoute, 
         createRouter,
         RouterProvider } from "@tanstack/react-router";
import type { User } from "firebase/auth";
import { useMemo, type ReactNode } from "react";
export interface RouterContext {
    authUser: null | User;
    authLoading: boolean;
}
export interface TestRouterProviderProps {
  children?: ReactNode;
  initialPath?: string;
  authUser?: User | null;
  authLoading?: boolean;
}
function buildTestRouter(
    children: ReactNode,
    initialPath: string,
    routerContext: RouterContext
){
    const rootRoute = createRootRoute<RouterContext>({
        component: () => children ?? null
    });
    const indexRoute = createRoute({
        getParentRoute: () => rootRoute,
        path: "/",
        component: () => null,
    });
    const routeTree = rootRoute.addChildren([indexRoute]);
    return createRouter({
        routeTree,
        history: createMemoryHistory({
        initialEntries: [initialPath],
         }),
        context: routerContext
    });
}
export default function TestRouterProvider({
    children,
    initialPath = "/",
    authUser = null,
    authLoading = false
}: TestRouterProviderProps){
    const router = useMemo(() => 
    buildTestRouter(children, initialPath, {
        authUser,
        authLoading,
      }),
    [authLoading, authUser, children, initialPath],
   )
   return <RouterProvider router={router} />
}