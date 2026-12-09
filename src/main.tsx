import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import { Toaster } from "./components/ui/toast";
import { queryClient } from "./app/provider/queryClient";
import "./index.css";
import "leaflet/dist/leaflet.css";
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error('Root element "#root" was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <Toaster>
          <App />
        </Toaster>
      </QueryClientProvider>
    </HelmetProvider>
  </StrictMode>,
);
