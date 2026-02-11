import { createWSServer } from '../src/lib/ws-server';

const port = parseInt(process.env.WS_PORT || '3001', 10);
const server = createWSServer({ port });

console.log(`WebSocket bridge server running on port ${port}`);

const shutdown = () => {
  console.log('Shutting down WebSocket server...');
  server.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
