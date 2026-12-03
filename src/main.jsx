import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter as Router } from "react-router-dom";
import { EscappProvider } from "./contexts/EscappProvider.jsx";
import { PostsProvider } from "./contexts/PostsProvider.jsx";
import { UserProvider } from "./contexts/UserProvider.jsx";
import { LoggedInUserProvider } from "./contexts/LoggedInUserProvider.jsx";
import { OSProvider } from "./contexts/OSProvider.jsx";
import { MessagesProvider } from "./contexts/MessagesProvider.jsx";
import { StatsProvider } from "./contexts/StatsProvider.jsx";
import './i18n.jsx';
import { applyExternalLocales } from './i18n.jsx';
import { initExternalContent } from './content/external.js';

/* An optional content bundle served next to index.html replaces the content
   this build carries. Awaited before anything renders, so the interface text is
   in place and the simulated backend — which EscappProvider starts once Escapp
   has settled the locale — is seeded from it. With no bundle present, and that
   includes the published build, nothing below changes. */
await initExternalContent();
applyExternalLocales();

/* Where this copy of the app lives.

   An absolute base ("/ECHO/") is a build-time decision and is used as-is. A
   relative one means the build does not know its own path, so it is read from
   the page: the directory index.html was served from. Escapp serves an
   uploaded web app from a path of its own choosing (/assets/<n>/…), so the
   base has to be relative for the asset URLs — but React Router's basename
   cannot be "./", and with one it matches no location and renders nothing at
   all: a blank page, with no error to go on. */
const BUILD_BASE = import.meta.env.BASE_URL || "/";
const BASE_URL = BUILD_BASE.startsWith("/")
  ? BUILD_BASE
  : new URL(".", window.location.href).pathname;

// The Escapp environment owns identity, timer and escape state. EscappProvider
// boots the Escapp client, fixes the locale from Escapp settings, starts the
// simulated backend and validates the participant before rendering the app.
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <Router basename={BASE_URL}>
      <EscappProvider>
        <UserProvider>
          <LoggedInUserProvider>
            <PostsProvider>
              <StatsProvider>
                <OSProvider>
                  <MessagesProvider>
                    <App />
                  </MessagesProvider>
                </OSProvider>
              </StatsProvider>
            </PostsProvider>
          </LoggedInUserProvider>
        </UserProvider>
      </EscappProvider>
    </Router>
  </React.StrictMode>
);
