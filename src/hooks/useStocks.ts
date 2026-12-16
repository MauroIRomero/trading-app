import { useEffect, useState } from "react";
import type { Stock } from "../types";

export type ConnectionStatus = "connecting" | "live" | "offline";

const RECONNECT_DELAY_MS = 2000;

/** Subscribes to live prices over a WebSocket and reconnects if it drops. */
export function useStocks() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    let socket: WebSocket;
    let timer: ReturnType<typeof setTimeout>;
    let closed = false;

    const connect = () => {
      const protocol = location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${protocol}://${location.host}/ws`);
      socket.onopen = () => setStatus("live");
      socket.onmessage = (event) => setStocks(JSON.parse(event.data));
      socket.onclose = () => {
        if (closed) return;
        setStatus("offline");
        timer = setTimeout(connect, RECONNECT_DELAY_MS);
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      if (socket.readyState === WebSocket.CONNECTING)
        socket.onopen = () => socket.close();
      else socket.close();
    };
  }, []);

  return { stocks, status };
}
