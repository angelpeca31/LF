import { useEffect, useState } from "react";
export function OfflineStatus() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker.ready.then(() => setReady(true)).catch(() => {});
  }, []);
  return ready ? (
    <span className="offline-badge" role="status">
      Interfaz disponible sin conexión en este navegador
    </span>
  ) : null;
}
