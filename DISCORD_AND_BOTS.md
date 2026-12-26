# Discord control and gameserver bot bridge

## Setup
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill in Discord application credentials.
4. Set a long random `LAWIN_ADMIN_TOKEN`; keep it private.
5. Start LawinServer with `npm start`.
6. In another terminal run `npm run start:discord`.

Invite the Discord application with the `bot` and `applications.commands` scopes. The bot requires no privileged gateway intents. Commands are restricted to Discord administrators:
- `/server`
- `/bots status`
- `/bots set enabled:<true|false> count:<0-100> difficulty:<easy|normal|hard>`

## Game AI status and Fortnite 14.40
LawinServer's existing GameServer configuration is a matchmaking address for an external gameserver. This Discord integration only stores bot-control settings and exposes them through the authenticated admin API. It does **not** create Fortnite player pawns, navigate the map, loot, build, or fight. Those behaviors must be implemented by a compatible gameserver and connected to this API. No claim of working 14.40 gameplay compatibility is made until that separate gameserver is tested with the exact 14.40 build.

Admin API:
- `GET /api/admin/status`
- `GET /api/admin/bots`
- `PUT /api/admin/bots` JSON: `{"enabled":true,"count":10,"difficulty":"normal"}`

All endpoints require `Authorization: Bearer LAWIN_ADMIN_TOKEN`. Keep the API private and do not expose the admin token to clients.
