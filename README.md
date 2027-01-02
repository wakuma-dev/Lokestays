# Lokestays Client

A modern property rental platform built for Lokestays, an Ethiopian property rental marketplace. It provides guests with an intuitive platform to discover properties, explore destinations, search for accommodation, and manage their rental experiences.

## Overview

Lokestays Client is the guest-facing application of the Lokestays platform. It enables users to discover available properties, explore destinations, manage their profiles, and interact with property listings through a centralized platform.

The application focuses on providing a clean, responsive, and intuitive experience for discovering and booking accommodation.

## Screenshots
### Home Page
![Lokestays Home Page](./screenshots/home.png)

### Destinations
![Lokestays Destinations](./screenshots/destination.png)

### Property Details
![Lokestays Property Details](./screenshots/property-details.png)

### User Profile
![Lokestays User Profile](./screenshots/profile.png)

## Features

- 🏠 **Property Discovery** — Explore available properties and discover accommodation options.
- 🔎 **Property Search** — Search for properties using destinations and search filters.
- 🌍 **Destinations** — Explore properties by destination and discover new places.
- 🗺️ **Interactive Maps** — View property locations and explore nearby places.
- ❤️ **Wishlist** — Save and manage favorite properties.
- 🕒 **Recently Viewed** — Keep track of previously viewed properties.
- 📅 **Reservations** — Access property booking and reservation functionality.
- 👤 **User Profile** — Manage personal information and account details.
- 🔐 **Authentication** — Register, sign in, and manage user authentication.
- 📱 **Responsive Interface** — Access the platform across desktop and mobile devices.

## Tech Stack

### Frontend
- **React 19**
- **TypeScript**
- **Vite**
- **Tailwind CSS 4**
- **Base UI**
- **shadcn/ui**

### State Management & Data Fetching
- **Zustand**
- **TanStack Query**
- **TanStack Router**
- **TanStack Form**

### Backend Services
- **Firebase Authentication**
- **Cloud Firestore**

### UI & Visualization
- **Lucide React**
- **React Icons**
- **Motion**
- **React Leaflet**
- **Leaflet**
- **React Day Picker**
- **React Avatar**
- **Geist Font**
- **date-fns**

### Validation & Testing
- **Zod**
- **Vitest**
- **React Testing Library**
- **JSDOM**
- **Firebase Rules Unit Testing**
- **Oxlint**

### Development & Deployment
- **Wrangler**
- **Cloudflare Workers**
- **GitHub Pages**

## Project Structure

The project follows a feature-based architecture that separates application infrastructure, shared components, business logic, and routing.

## Backfilling approved property locations

The location backfill CLI re-resolves stored coordinates using the location
Worker's OpenStreetMap hierarchy. It requires a Firebase ID token with the
`admin: true` custom claim and a deployed Worker configured with its existing
Firestore service-account secrets.

Set `LOCATION_API_URL` to the Worker origin and `FIREBASE_ID_TOKEN` in your
local shell. The default command is a dry run and does not change Firestore:

```powershell
npm run backfill:locations
```

Review the resolved results, then explicitly apply them:

```powershell
npm run backfill:locations -- --apply
```

The migration processes records sequentially, retries only transient service
errors with backoff, and continues after record-level failures. Its final report
separates migrated, dry-run-ready, skipped, unresolved, and failed records.
Structured CLI and Worker logs identify each scan, resolution, schema-validation,
write, and read-back stage with stable error codes. A property is counted as
migrated only after Firestore is read again and its stored normalized location
passes the shared schema and matches the resolved location.
The dry-run report includes affected property IDs and validation paths/codes,
but never logs addresses or coordinate values. Invalid or missing coordinates
are reported as skipped. Firestore update-time
preconditions prevent overwriting records changed during resolution; a nonzero
exit code means the run had failures or stopped before completing. Never commit
or share the ID token. A geographic zone without a uniquely identified OSM city
or town boundary remains unresolved rather than being used as a city.

```text
client/
└── src/
    ├── app/
    │   ├── provider/
    │   └── router/
    │
    ├── assets/
    │
    ├── components/
    │   ├── common/
    │   ├── error/
    │   ├── footer/
    │   ├── navigation/
    │   ├── tab-bar/
    │   └── ui/
    │
    ├── feature/
    │   ├── auth/
    │   ├── destination-properties/
    │   ├── destinations/
    │   ├── location/
    │   ├── profile/
    │   ├── properties/
    │   ├── property/
    │   ├── recently-viewed/
    │   ├── search/
    │   └── wishlist/
    │
    ├── layouts/
    │
    ├── lib/
    │   └── firebase/
    │
    ├── pages/
    │
    ├── routes/
    │   ├── _auth/
    │   ├── _legal/
    │   ├── _main/
    │   └── _protected/
    │
    ├── test/
    │
    ├── App.tsx
    ├── App.test.tsx
    ├── index.css
    ├── index.ts
    ├── main.tsx
    └── routeTree.gen.ts
```

### Directory Overview

| Directory | Responsibility |
| :--- | :--- |
| `app/` | Application providers and router configuration |
| `assets/` | Static images and application assets |
| `components/` | Shared UI components, navigation, footer, and error handling |
| `feature/` | Feature-specific APIs, components, hooks, queries, mutations, schemas, stores, and types |
| `layouts/` | Shared application layouts |
| `lib/` | Firebase configuration and shared utilities |
| `pages/` | Page-level components |
| `routes/` | File-based routing and route definitions |
| `test/` | Shared testing resources |

## Getting Started

### Prerequisites

Make sure you have the following installed:

- **Node.js**
- **npm**
- **Git**

### Installation

Clone the repository:

```bash
git clone https://github.com/wakuma-dev/Lokestays.git
```

Navigate to the client application directory:

```bash
cd Lokestays/lokestays-client/client
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Configure the Firebase environment variables required by the application.

Create a `.env.local` file in the project root and provide the Firebase configuration values expected by your Firebase initialization module.

Never commit private credentials or environment-specific secrets.

### Development Server

Start the development server:

```bash
npm run dev
```

Vite will start the local development server.

### Location Development Server

Start the Cloudflare Workers development environment:

```bash
npm run dev:location
```

The Worker serves Photon-backed autocomplete and reverse geocoding at
`/api/location/*`; nearby-place discovery remains a separate Overpass endpoint.
For local development, run `npm run dev:location` and `npm run dev` in separate
terminals. Set `VITE_LOCATION_API_URL` to the deployed Worker base URL for
production; deploy the Worker after changing its routes.

Property location persistence requires a Google service account with the
Firestore data access role. Configure these Worker secrets without committing
them:

```bash
npx wrangler secret put FIREBASE_PROJECT_ID
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_EMAIL
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
```

The private key is used only by the Worker. Deploy the Firestore rules and
indexes after configuring the Worker:

```bash
npx firebase deploy --only firestore:rules,firestore:indexes
npx wrangler deploy
```

Legacy property documents remain readable because `cityId` and geographic
provider fields are optional in the read schema. They are excluded from
canonical city collections until normalized. Draft hosts must save a location
through `PropertyLocationPicker` before submission. Approved legacy documents
need a trusted administrative backfill; unresolved coordinates must remain
unassigned rather than being grouped by their old city text. The current client
does not contain a property listing form or an approved-property migration
screen, so those integrations must be added by the host/admin application.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run dev:location` | Start the Cloudflare Workers development server |
| `npm run build` | Type-check and build the application |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run Oxlint |
| `npm test` | Run tests in watch mode |
| `npm run test:run` | Run tests once |
| `npm run test:coverage` | Generate test coverage |
| `npm run deploy` | Deploy the production build using GitHub Pages |

## Project Architecture

The application follows a feature-oriented architecture to keep related components, business logic, and application functionality organized.

The architecture emphasizes:

- Separation of concerns.
- Feature-based modular organization.
- Reusable UI components.
- Centralized data fetching and caching.
- Schema-based runtime validation.
- Predictable state management.
- Type-safe application routing.
- Maintainable and testable code.

## Testing

The project uses Vitest and React Testing Library for testing.

Run tests in watch mode:

```bash
npm test
```

Run the test suite once:

```bash
npm run test:run
```

Generate test coverage:

```bash
npm run test:coverage
```

## Build

Generate an optimized production build:

```bash
npm run build
```

The generated production files are available in the `dist` directory.

## Part of Lokestays

Lokestays Client is part of the Lokestays ecosystem, an Ethiopian property rental marketplace connecting property owners with guests.

---

Built with React, TypeScript, and Firebase.