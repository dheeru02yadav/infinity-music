#!/usr/bin/env bash
# Static server for INFINITY: index.html (the phone app) and preview.html (desktop phone mockup).
cd "$(dirname "$0")" || exit 1
PORT=5184
if (exec 3<>/dev/tcp/127.0.0.1/$PORT) 2>/dev/null; then
  echo "Port $PORT is already in use. Stop the other server first (ports 5180-5183 belong to other projects)." >&2
  exit 1
fi
IP=$(hostname -I 2>/dev/null | awk '{print $1}')
[ -z "$IP" ] && IP=$(ip route get 1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}')
echo "Desktop preview: http://localhost:$PORT/preview.html"
echo "On your phone (same Wi-Fi): http://${IP:-<your-ip>}:$PORT/index.html"
exec python3 -m http.server $PORT --bind 0.0.0.0
