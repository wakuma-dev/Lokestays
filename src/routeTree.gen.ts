import { createFileRoute } from '@tanstack/react-router'
import { Route as rootRouteImport } from './routes/__root'
import { Route as AuthRouteImport } from './routes/_auth'
import { Route as LegalRouteImport } from './routes/_legal'
import { Route as MainRouteImport } from './routes/_main'
import { Route as ProtectedRouteImport } from './routes/_protected'
import { Route as ExploreRouteImport } from './routes/explore'
import { Route as AuthLoginRouteImport } from './routes/_auth/login'
import { Route as MainIndexRouteImport } from './routes/_main/index'
import { Route as ProtectedProfileRouteImport } from './routes/_protected/profile'
import { Route as ProtectedWishlistRouteImport } from './routes/_protected/wishlist'
import { Route as MainDestinationsSlugRouteImport } from './routes/_main/destinations/$slug'
import { Route as MainPropertiesPropertyIdRouteImport } from './routes/_main/properties/$propertyId'
import { Route as MainPropertiesPropertiesRouteImport } from './routes/_main/properties/properties'
const AuthRegisterLazyRouteImport = createFileRoute('/_auth/register')()
const LegalCookieLazyRouteImport = createFileRoute('/_legal/cookie')()
const LegalPrivacyLazyRouteImport = createFileRoute('/_legal/privacy')()
const LegalTermsLazyRouteImport = createFileRoute('/_legal/terms')()
const AuthRoute = AuthRouteImport.update({
  id: '/_auth',
  getParentRoute: () => rootRouteImport,
} as any)
const LegalRoute = LegalRouteImport.update({
  id: '/_legal',
  getParentRoute: () => rootRouteImport,
} as any)
const MainRoute = MainRouteImport.update({
  id: '/_main',
  getParentRoute: () => rootRouteImport,
} as any)
const ProtectedRoute = ProtectedRouteImport.update({
  id: '/_protected',
  getParentRoute: () => rootRouteImport,
} as any)
const ExploreRoute = ExploreRouteImport.update({
  id: '/explore',
  path: '/explore',
  getParentRoute: () => rootRouteImport,
} as any)
const AuthLoginRoute = AuthLoginRouteImport.update({
  id: '/login',
  path: '/login',
  getParentRoute: () => AuthRoute,
} as any)
const AuthRegisterLazyRoute = AuthRegisterLazyRouteImport.update({
  id: '/register',
  path: '/register',
  getParentRoute: () => AuthRoute,
} as any).lazy(() =>
  import('./routes/_auth/register.lazy').then((d) => d.Route),
)
const LegalCookieLazyRoute = LegalCookieLazyRouteImport.update({
  id: '/cookie',
  path: '/cookie',
  getParentRoute: () => LegalRoute,
} as any).lazy(() => import('./routes/_legal/cookie.lazy').then((d) => d.Route))
const LegalPrivacyLazyRoute = LegalPrivacyLazyRouteImport.update({
  id: '/privacy',
  path: '/privacy',
  getParentRoute: () => LegalRoute,
} as any).lazy(() =>
  import('./routes/_legal/privacy.lazy').then((d) => d.Route),
)
const LegalTermsLazyRoute = LegalTermsLazyRouteImport.update({
  id: '/terms',
  path: '/terms',
  getParentRoute: () => LegalRoute,
} as any).lazy(() => import('./routes/_legal/terms.lazy').then((d) => d.Route))
const MainIndexRoute = MainIndexRouteImport.update({
  id: '/',
  path: '/',
  getParentRoute: () => MainRoute,
} as any)
const ProtectedProfileRoute = ProtectedProfileRouteImport.update({
  id: '/profile',
  path: '/profile',
  getParentRoute: () => ProtectedRoute,
} as any)
const ProtectedWishlistRoute = ProtectedWishlistRouteImport.update({
  id: '/wishlist',
  path: '/wishlist',
  getParentRoute: () => ProtectedRoute,
} as any)
const MainDestinationsSlugRoute = MainDestinationsSlugRouteImport.update({
  id: '/destinations/$slug',
  path: '/destinations/$slug',
  getParentRoute: () => MainRoute,
} as any)
const MainPropertiesPropertyIdRoute =
  MainPropertiesPropertyIdRouteImport.update({
    id: '/properties/$propertyId',
    path: '/properties/$propertyId',
    getParentRoute: () => MainRoute,
  } as any)
const MainPropertiesPropertiesRoute =
  MainPropertiesPropertiesRouteImport.update({
    id: '/properties/properties',
    path: '/properties/properties',
    getParentRoute: () => MainRoute,
  } as any)
export interface FileRoutesByFullPath {
  '/': typeof MainIndexRoute
  '/explore': typeof ExploreRoute
  '/login': typeof AuthLoginRoute
  '/profile': typeof ProtectedProfileRoute
  '/wishlist': typeof ProtectedWishlistRoute
  '/register': typeof AuthRegisterLazyRoute
  '/cookie': typeof LegalCookieLazyRoute
  '/privacy': typeof LegalPrivacyLazyRoute
  '/terms': typeof LegalTermsLazyRoute
  '/destinations/$slug': typeof MainDestinationsSlugRoute
  '/properties/$propertyId': typeof MainPropertiesPropertyIdRoute
  '/properties/properties': typeof MainPropertiesPropertiesRoute
}
export interface FileRoutesByTo {
  '/': typeof MainIndexRoute
  '/explore': typeof ExploreRoute
  '/login': typeof AuthLoginRoute
  '/profile': typeof ProtectedProfileRoute
  '/wishlist': typeof ProtectedWishlistRoute
  '/register': typeof AuthRegisterLazyRoute
  '/cookie': typeof LegalCookieLazyRoute
  '/privacy': typeof LegalPrivacyLazyRoute
  '/terms': typeof LegalTermsLazyRoute
  '/destinations/$slug': typeof MainDestinationsSlugRoute
  '/properties/$propertyId': typeof MainPropertiesPropertyIdRoute
  '/properties/properties': typeof MainPropertiesPropertiesRoute
}
export interface FileRoutesById {
  __root__: typeof rootRouteImport
  '/_auth': typeof AuthRouteWithChildren
  '/_legal': typeof LegalRouteWithChildren
  '/_main': typeof MainRouteWithChildren
  '/_protected': typeof ProtectedRouteWithChildren
  '/explore': typeof ExploreRoute
  '/_auth/login': typeof AuthLoginRoute
  '/_protected/profile': typeof ProtectedProfileRoute
  '/_protected/wishlist': typeof ProtectedWishlistRoute
  '/_auth/register': typeof AuthRegisterLazyRoute
  '/_legal/cookie': typeof LegalCookieLazyRoute
  '/_legal/privacy': typeof LegalPrivacyLazyRoute
  '/_legal/terms': typeof LegalTermsLazyRoute
  '/_main/': typeof MainIndexRoute
  '/_main/destinations/$slug': typeof MainDestinationsSlugRoute
  '/_main/properties/$propertyId': typeof MainPropertiesPropertyIdRoute
  '/_main/properties/properties': typeof MainPropertiesPropertiesRoute
}
export interface FileRouteTypes {
  fileRoutesByFullPath: FileRoutesByFullPath
  fullPaths:
    | '/'
    | '/explore'
    | '/login'
    | '/profile'
    | '/wishlist'
    | '/register'
    | '/cookie'
    | '/privacy'
    | '/terms'
    | '/destinations/$slug'
    | '/properties/$propertyId'
    | '/properties/properties'
  fileRoutesByTo: FileRoutesByTo
  to:
    | '/'
    | '/explore'
    | '/login'
    | '/profile'
    | '/wishlist'
    | '/register'
    | '/cookie'
    | '/privacy'
    | '/terms'
    | '/destinations/$slug'
    | '/properties/$propertyId'
    | '/properties/properties'
  id:
    | '__root__'
    | '/_auth'
    | '/_legal'
    | '/_main'
    | '/_protected'
    | '/explore'
    | '/_auth/login'
    | '/_protected/profile'
    | '/_protected/wishlist'
    | '/_auth/register'
    | '/_legal/cookie'
    | '/_legal/privacy'
    | '/_legal/terms'
    | '/_main/'
    | '/_main/destinations/$slug'
    | '/_main/properties/$propertyId'
    | '/_main/properties/properties'
  fileRoutesById: FileRoutesById
}
export interface RootRouteChildren {
  AuthRoute: typeof AuthRouteWithChildren
  LegalRoute: typeof LegalRouteWithChildren
  MainRoute: typeof MainRouteWithChildren
  ProtectedRoute: typeof ProtectedRouteWithChildren
  ExploreRoute: typeof ExploreRoute
}
declare module '@tanstack/react-router' {
  interface FileRoutesByPath {
    '/_auth': {
      id: '/_auth'
      path: ''
      fullPath: '/'
      preLoaderRoute: typeof AuthRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/_legal': {
      id: '/_legal'
      path: ''
      fullPath: '/'
      preLoaderRoute: typeof LegalRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/_main': {
      id: '/_main'
      path: ''
      fullPath: '/'
      preLoaderRoute: typeof MainRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/_protected': {
      id: '/_protected'
      path: ''
      fullPath: '/'
      preLoaderRoute: typeof ProtectedRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/explore': {
      id: '/explore'
      path: '/explore'
      fullPath: '/explore'
      preLoaderRoute: typeof ExploreRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/_auth/login': {
      id: '/_auth/login'
      path: '/login'
      fullPath: '/login'
      preLoaderRoute: typeof AuthLoginRouteImport
      parentRoute: typeof AuthRoute
    }
    '/_auth/register': {
      id: '/_auth/register'
      path: '/register'
      fullPath: '/register'
      preLoaderRoute: typeof AuthRegisterLazyRouteImport
      parentRoute: typeof AuthRoute
    }
    '/_legal/cookie': {
      id: '/_legal/cookie'
      path: '/cookie'
      fullPath: '/cookie'
      preLoaderRoute: typeof LegalCookieLazyRouteImport
      parentRoute: typeof LegalRoute
    }
    '/_legal/privacy': {
      id: '/_legal/privacy'
      path: '/privacy'
      fullPath: '/privacy'
      preLoaderRoute: typeof LegalPrivacyLazyRouteImport
      parentRoute: typeof LegalRoute
    }
    '/_legal/terms': {
      id: '/_legal/terms'
      path: '/terms'
      fullPath: '/terms'
      preLoaderRoute: typeof LegalTermsLazyRouteImport
      parentRoute: typeof LegalRoute
    }
    '/_main/': {
      id: '/_main/'
      path: '/'
      fullPath: '/'
      preLoaderRoute: typeof MainIndexRouteImport
      parentRoute: typeof MainRoute
    }
    '/_protected/profile': {
      id: '/_protected/profile'
      path: '/profile'
      fullPath: '/profile'
      preLoaderRoute: typeof ProtectedProfileRouteImport
      parentRoute: typeof ProtectedRoute
    }
    '/_protected/wishlist': {
      id: '/_protected/wishlist'
      path: '/wishlist'
      fullPath: '/wishlist'
      preLoaderRoute: typeof ProtectedWishlistRouteImport
      parentRoute: typeof ProtectedRoute
    }
    '/_main/destinations/$slug': {
      id: '/_main/destinations/$slug'
      path: '/destinations/$slug'
      fullPath: '/destinations/$slug'
      preLoaderRoute: typeof MainDestinationsSlugRouteImport
      parentRoute: typeof MainRoute
    }
    '/_main/properties/$propertyId': {
      id: '/_main/properties/$propertyId'
      path: '/properties/$propertyId'
      fullPath: '/properties/$propertyId'
      preLoaderRoute: typeof MainPropertiesPropertyIdRouteImport
      parentRoute: typeof MainRoute
    }
    '/_main/properties/properties': {
      id: '/_main/properties/properties'
      path: '/properties/properties'
      fullPath: '/properties/properties'
      preLoaderRoute: typeof MainPropertiesPropertiesRouteImport
      parentRoute: typeof MainRoute
    }
  }
}
interface AuthRouteChildren {
  AuthLoginRoute: typeof AuthLoginRoute
  AuthRegisterLazyRoute: typeof AuthRegisterLazyRoute
}
const AuthRouteChildren: AuthRouteChildren = {
  AuthLoginRoute: AuthLoginRoute,
  AuthRegisterLazyRoute: AuthRegisterLazyRoute,
}
const AuthRouteWithChildren = AuthRoute._addFileChildren(AuthRouteChildren)
interface LegalRouteChildren {
  LegalCookieLazyRoute: typeof LegalCookieLazyRoute
  LegalPrivacyLazyRoute: typeof LegalPrivacyLazyRoute
  LegalTermsLazyRoute: typeof LegalTermsLazyRoute
}
const LegalRouteChildren: LegalRouteChildren = {
  LegalCookieLazyRoute: LegalCookieLazyRoute,
  LegalPrivacyLazyRoute: LegalPrivacyLazyRoute,
  LegalTermsLazyRoute: LegalTermsLazyRoute,
}
const LegalRouteWithChildren = LegalRoute._addFileChildren(LegalRouteChildren)
interface MainRouteChildren {
  MainIndexRoute: typeof MainIndexRoute
  MainDestinationsSlugRoute: typeof MainDestinationsSlugRoute
  MainPropertiesPropertyIdRoute: typeof MainPropertiesPropertyIdRoute
  MainPropertiesPropertiesRoute: typeof MainPropertiesPropertiesRoute
}
const MainRouteChildren: MainRouteChildren = {
  MainIndexRoute: MainIndexRoute,
  MainDestinationsSlugRoute: MainDestinationsSlugRoute,
  MainPropertiesPropertyIdRoute: MainPropertiesPropertyIdRoute,
  MainPropertiesPropertiesRoute: MainPropertiesPropertiesRoute,
}
const MainRouteWithChildren = MainRoute._addFileChildren(MainRouteChildren)
interface ProtectedRouteChildren {
  ProtectedProfileRoute: typeof ProtectedProfileRoute
  ProtectedWishlistRoute: typeof ProtectedWishlistRoute
}
const ProtectedRouteChildren: ProtectedRouteChildren = {
  ProtectedProfileRoute: ProtectedProfileRoute,
  ProtectedWishlistRoute: ProtectedWishlistRoute,
}
const ProtectedRouteWithChildren = ProtectedRoute._addFileChildren(
  ProtectedRouteChildren,
)
const rootRouteChildren: RootRouteChildren = {
  AuthRoute: AuthRouteWithChildren,
  LegalRoute: LegalRouteWithChildren,
  MainRoute: MainRouteWithChildren,
  ProtectedRoute: ProtectedRouteWithChildren,
  ExploreRoute: ExploreRoute,
}
export const routeTree = rootRouteImport
  ._addFileChildren(rootRouteChildren)
  ._addFileTypes<FileRouteTypes>()