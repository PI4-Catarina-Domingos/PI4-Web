import { useEffect, useState } from "react";

type Destination = { page: string; orderId: string };
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function readDestination(search: string): Destination {
  const query = new URLSearchParams(search);
  const id = query.get("order") || "";
  const orderId = uuid.test(id) ? id : "";
  const view = query.get("view") || "dashboard";
  const page = view === "orders" && orderId ? "order-detail" : view === "order-detail" ? "orders" : view;
  return { page, orderId };
}

export function usePrivateNavigation(area: "admin" | "clinic") {
  const [route, setRoute] = useState(() => readDestination(window.location.search));
  useEffect(() => {
    const changed = () => setRoute(readDestination(window.location.search));
    window.addEventListener("popstate", changed);
    return () => window.removeEventListener("popstate", changed);
  }, []);

  function navigate(page: string, id = "", replace = false) {
    const query = new URLSearchParams();
    if (area === "admin" && page !== "dashboard") query.set("view", page);
    if (uuid.test(id)) query.set("order", id);
    const path = "/" + area + (query.size ? "?" + query : "");
    if (replace) window.history.replaceState(null, "", path);
    else if (window.location.pathname + window.location.search !== path) window.history.pushState(null, "", path);
    setRoute(readDestination(query.toString()));
  }
  return { ...route, navigate, openOrder: (id: string) => navigate("orders", id) };
}
