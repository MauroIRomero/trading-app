import { createServer } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import { generateHistory, initialStocks, isPeriod, tick } from './market'

const PORT = 4000
let stocks = initialStocks

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  const symbol = url.searchParams.get('symbol')?.toUpperCase()
  const period = url.searchParams.get('period') ?? ''
  const stock = stocks.find((s) => s.symbol === symbol)

  if (url.pathname !== '/api/history' || !stock || !isPeriod(period)) {
    res.writeHead(400).end('Bad request')
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(generateHistory(stock, period)))
})

const wss = new WebSocketServer({ server, path: '/ws' })
const send = (ws: WebSocket) => ws.send(JSON.stringify(stocks))

wss.on('connection', send)
setInterval(() => {
  stocks = tick(stocks)
  wss.clients.forEach((ws) => ws.readyState === WebSocket.OPEN && send(ws))
}, 1000)

server.listen(PORT, () => console.log(`API + socket listening on :${PORT}`))
