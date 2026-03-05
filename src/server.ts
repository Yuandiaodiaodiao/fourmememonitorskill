import type { TokenInfo, WsMessage } from "./types";
import type { ServerWebSocket } from "bun";

const clients = new Set<ServerWebSocket<unknown>>();
const recentTokens: TokenInfo[] = [];
const MAX_RECENT = 100;

export function broadcastToken(token: TokenInfo) {
  recentTokens.unshift(token);
  if (recentTokens.length > MAX_RECENT) recentTokens.length = MAX_RECENT;

  const msg: WsMessage = { type: "new_token", data: token };
  const payload = JSON.stringify(msg);

  for (const ws of clients) {
    try {
      ws.send(payload);
    } catch {
      clients.delete(ws);
    }
  }
}

export function getRecentTokens(limit = MAX_RECENT): TokenInfo[] {
  return recentTokens.slice(0, Math.min(limit, MAX_RECENT));
}

export function startWsServer(port: number) {
  const server = Bun.serve({
    port,
    fetch(req, server) {
      if (server.upgrade(req)) return;
      return new Response("WebSocket server. Connect via ws://", { status: 200 });
    },
    websocket: {
      open(ws) {
        clients.add(ws);
        const welcome: WsMessage = { type: "welcome", data: `Connected. ${clients.size} clients online.` };
        ws.send(JSON.stringify(welcome));
        console.log(`[WS] Client connected (${clients.size} total)`);
      },
      message(_ws, _msg) {
        // No client->server messages needed
      },
      close(ws) {
        clients.delete(ws);
        console.log(`[WS] Client disconnected (${clients.size} total)`);
      },
    },
  });

  console.log(`[WS] Server listening on ws://localhost:${port}`);
  return server;
}

export function startHttpServer(port: number) {
  const server = Bun.serve({
    port,
    fetch(req) {
      const url = new URL(req.url);

      if (url.pathname === "/tokens") {
        const limit = parseInt(url.searchParams.get("limit") || "100");
        return Response.json({ tokens: getRecentTokens(limit), count: recentTokens.length });
      }

      if (url.pathname === "/health") {
        return Response.json({
          status: "ok",
          wsClients: clients.size,
          recentTokens: recentTokens.length,
          uptime: process.uptime(),
        });
      }

      return Response.json({ error: "Not found" }, { status: 404 });
    },
  });

  console.log(`[HTTP] Server listening on http://localhost:${port}`);
  return server;
}
