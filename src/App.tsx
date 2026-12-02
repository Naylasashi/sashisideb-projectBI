import { useCallback, useEffect, useState } from "react";
import { Layout, NAV, type PageId } from "./components/Layout";
import { StoreProvider } from "./lib/store";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { Savings } from "./pages/Savings";
import { Optimize } from "./pages/Optimize";
import { Predict } from "./pages/Predict";
import { Adaptive } from "./pages/Adaptive";
import { Audit } from "./pages/Audit";
import { ProfilePage } from "./pages/ProfilePage";
import { Welcome } from "./pages/Welcome";

type AppPage = PageId | "welcome";

interface Route {
  page: AppPage;
  date?: string;
}

function isPage(value: string): value is PageId {
  return NAV.some((n) => n.id === value);
}

function readRoute(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path, query] = raw.split("?");
  const page: AppPage = path === "welcome" || isPage(path) ? path : "welcome";
  const params = new URLSearchParams(query ?? "");
  const date = params.get("tanggal") ?? undefined;
  return { page, date };
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/welcome");
      setRoute({ page: "welcome" });
    }
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = useCallback((page: PageId, query?: string) => {
    const next = `#/${page}${query ? `?${query}` : ""}`;
    if (window.location.hash === next) {
      setRoute(readRoute());
    } else {
      window.location.hash = next;
    }
  }, []);

  const goWelcome = useCallback(() => {
    const next = "#/welcome";
    if (window.location.hash === next) {
      setRoute({ page: "welcome" });
    } else {
      window.location.hash = next;
    }
  }, []);

  return (
    <StoreProvider>
      {route.page === "welcome" ? (
        <Welcome onEnter={() => navigate("dashboard")} />
      ) : (
        <Layout page={route.page as PageId} onNavigate={navigate} onWelcome={goWelcome}>
          {route.page === "dashboard" && <Dashboard onNavigate={navigate} />}
          {route.page === "transaksi" && <Transactions initialDate={route.date} />}
          {route.page === "tabungan" && <Savings />}
          {route.page === "prediksi" && <Predict />}
          {route.page === "optimasi" && <Optimize />}
          {route.page === "adaptif" && <Adaptive />}
          {route.page === "audit" && <Audit />}
          {route.page === "profil" && <ProfilePage />}
        </Layout>
      )}
    </StoreProvider>
  );
}
