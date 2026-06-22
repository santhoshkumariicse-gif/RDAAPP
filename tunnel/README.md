# Permanent Public Tunnel

This project can be exposed with a permanent Cloudflare Tunnel.

What you need:
- A Cloudflare account
- A domain added to Cloudflare DNS
- The `cloudflared` CLI installed on the machine running the backend

How to set it up:
1. Install `cloudflared` from Cloudflare.
2. Run `cloudflared tunnel login` and choose the Cloudflare account that owns your domain.
3. Create the tunnel:
   `cloudflared tunnel create lorrybook-backend`
4. Copy [tunnel/cloudflared.example.yml](cloudflared.example.yml) to `tunnel/cloudflared.yml`.
5. Replace `credentials-file` with the JSON file created by Cloudflare.
6. Replace `api.yourdomain.example` with your real public hostname.
7. Route the hostname to the tunnel:
   `cloudflared tunnel route dns lorrybook-backend api.yourdomain.example`
8. Start the tunnel:
   `cloudflared tunnel --config tunnel/cloudflared.yml run lorrybook-backend`

Backend values to use with the app:
- API base URL: `https://api.yourdomain.example/api`
- Socket URL: `https://api.yourdomain.example`

If you do not own a domain yet, Cloudflare can still make a temporary tunnel URL, but it will not be permanent.

Quick helper (Windows)
 - I added `scripts/start-cloudflared-tunnel.ps1` to generate a `tunnel/cloudflared.yml` and run the tunnel.
 - Usage:
    1. Install `cloudflared` and run `cloudflared tunnel login`.
    2. Create the tunnel: `cloudflared tunnel create lorrybook-backend` (this produces a credentials JSON).
    3. Move the generated credentials JSON to `tunnel/lorrybook-backend.json` or pass its path to the script.
    4. Run the helper (from repo root):
         `pwsh .\scripts\start-cloudflared-tunnel.ps1 -Hostname api.yourdomain.example -LocalPort 5000 -CredentialsFile .\tunnel\lorrybook-backend.json`

If you want a temporary public URL without owning a domain, consider `ngrok` as an alternative (`ngrok http 5000`).