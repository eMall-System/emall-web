# eMall Branch & Packager app: local development guide

This app (`emall-web`, branch **`b-develop`**) serves two roles from one Next.js site, each with its own login and dashboard:

| Role | Username | Login | Lands on | Does |
|---|---|---|---|---|
| **Branch Shop** (a store location's own account) | `eBS…` | Password → 6-digit OTP emailed to the branch | `/branch` | Stocks products from its retailer's catalogue, sets prices and stock, views orders, sets trading hours |
| **Packager** (order-packing staff of one branch) | `eP…` | Password | `/packager/orders` | Packs orders item by item, hands them over at collection |

The two roles are deliberately kept separate (two logins, two dashboards). Don't merge them into one role.

It talks to the backend **`emall-api`** (ASP.NET Core, .NET 10, EF Core + SQL Server, Azure Blob Storage). You need both running locally.

---

## 1. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Git | any recent | On Windows use **Git Bash** for the shell commands below |
| .NET SDK | **10.x** | `dotnet --version` |
| Node.js | **22.x** | `node -v` |
| SQL Server **LocalDB** | 2019+ | Installed with Visual Studio's "Data storage" workload, or the SQL Server Express installer → LocalDB. `sqllocaldb info` should list `MSSQLLocalDB`. On macOS/Linux, run SQL Server in Docker instead and change the connection string. |
| Python 3 | any | Only for `scripts/seed-orders.sh` |

> **Windows 11, Smart App Control:** if it's **On**, Windows blocks every freshly built `eMall_API.dll`/`.exe` ("An Application Control policy has blocked this file"). This breaks `dotnet run` and `dotnet ef`. Check *Windows Security → App & browser control → Smart App Control*. On many builds, turning it off can't be undone without resetting Windows, so decide deliberately.

---

## 2. Get the code

```bash
mkdir eMall && cd eMall
git clone https://github.com/eMall-System/emall-api.git
git clone -b b-develop https://github.com/eMall-System/emall-web.git emall-web-branch
```

Backend branch: features for this app live on **`feature/branch-packager`** until merged into `develop`:

```bash
cd emall-api && git switch feature/branch-packager && cd ..
```

**Backend rule for this team:** never commit straight to `develop`. Branch off it, commit, and open a PR.

---

## 3. Backend setup (`emall-api/eMall_API`)

### 3.1 Secrets (never in git)

Secrets come from .NET **user-secrets**, not `appsettings.json`. Run these from `emall-api/eMall_API`:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=(localdb)\mssqllocaldb;Database=eMallDb;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "Blob:AzureBlobStorage" "<Azurite connection string, see below>"
dotnet user-secrets set "JWT:Issuer"   "emall-local"
dotnet user-secrets set "JWT:Audience" "emall-local"
dotnet user-secrets set "JWT:Secret"   "<32+ random bytes, base64>"
```

- **Azurite connection string:** use Microsoft's well-known **development** connection string from the [Azurite docs](https://learn.microsoft.com/azure/storage/common/storage-use-azurite#connection-strings) (`AccountName=devstoreaccount1`, `BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1`). The dev key is public and only works against the local emulator.
- **JWT secret:** generate your own, for example `openssl rand -base64 48` or, in PowerShell, `$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`. Never reuse a production secret locally, and rotate any secret that appears in a screenshot or chat.

`dotnet user-secrets list` shows what's set. Don't paste its output anywhere: it prints the values.

### 3.2 Blob storage emulator (Azurite)

Leave it running in its own terminal. The backend creates the `images` container on first upload.

```bash
mkdir -p ~/azurite-data
npx -y azurite@3.38.0 azurite-blob --location ~/azurite-data --blobHost 127.0.0.1 --blobPort 10000 --skipApiVersionCheck --loose
```

### 3.3 Database

```bash
cd emall-api/eMall_API
dotnet tool restore              # repo-local dotnet-ef
dotnet tool run dotnet-ef database update
```

The "EF tools 9.0.1 is older than runtime 10.0.10" warning is harmless.

Before **adding** a migration, confirm the model and snapshot agree:
`dotnet tool run dotnet-ef migrations has-pending-model-changes` should print *No changes*.

### 3.4 Run

```bash
dotnet run --launch-profile http        # http://localhost:5150, Development environment
```

- **Swagger:** http://localhost:5150/swagger. To call protected endpoints, click **Authorize** and paste `Bearer <token>`.
- **Emails aren't sent in Development.** Every email (OTP codes, temporary passwords, new packager usernames) is **printed to the backend console** under `[DEV EMAIL]`. Look there for codes.
- **Rate limit:** login/OTP/reset endpoints allow 20 calls per minute per IP, then return 429. Wait a minute.

---

## 4. Frontend setup (this repo)

```bash
cd emall-web-branch
npm ci
cp .env.example .env.local             # points the app at http://localhost:5150
npm run dev -- -p 3002                 # http://localhost:3002
```

**API URL.** `src/lib/api.ts` uses `NEXT_PUBLIC_API_URL` when it's set, and otherwise the production Azure API. Locally, `.env.local` (gitignored) sets it to `http://localhost:5150`. On Vercel, leave it unset to use production. There's nothing to switch before pushing. Restart `npm run dev` after editing `.env.local` if the change doesn't show.

Checks to run before a PR:

```bash
npx tsc --noEmit && npm run lint && npm run build
```

### Code map

| Path | What |
|---|---|
| `src/app/login` | Tabbed login: `BranchLoginForm` (OTP + forced temp-password change), `PackagerLoginForm` |
| `src/app/branch/*` | Branch dashboard: overview, products, orders, history, packagers, trading hours, account |
| `src/app/packager/*` | Packager dashboard: orders to pack, ready for collection, history, account |
| `src/components/RoleGuard.tsx` | Keeps each role on its own pages (UX only; the API enforces access) |
| `src/lib/api.ts` | Every backend call, error normalisation, silent token refresh |
| `src/lib/session.ts` | Session storage + role from the JWT |
| `src/lib/types.ts` | Hand-mirrored backend DTOs. Update these when backend shapes change. |

**Sessions.** The access token (30 min) and refresh token live in `localStorage` (same as the Admin and Retail apps). On a 401 the app refreshes silently. The backend rotates refresh tokens and **ends the session if one is reused**, so refreshes are serialised across tabs with a Web Lock (`refreshAccessToken` in `api.ts`). Keep that if you touch it. Moving to httpOnly cookies is a planned cross-app change.

---

## 5. First-time data (fresh database)

A new database contains only the seeded admin account (`admin`). Its temporary password isn't recorded anywhere, so set your own on **your local database**, from `emall-api`:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\set-local-admin-password.ps1
```

It prompts for the password (hidden) and refuses to run against anything but LocalDB ([`scripts/set-local-admin-password.ps1`](https://github.com/eMall-System/emall-api/blob/develop/scripts/set-local-admin-password.ps1)). Don't ask for or share a real admin password.

Then build up test data in this order. Every email in the chain shows up in the backend console.

1. **Admin app** (`emall-web` repo, branch `a-develop`): sign in as `admin` with the password you just set.
2. **A mall.** No app has a UI for this yet. In Swagger, call `POST /api/Authentication/AdminLogin` and authorize with the token, then `POST /api/Mall/AddMall` (form fields + an image).
3. **A retailer.** **Retail app** (`r-develop`) → Register: shop details, image and CIPC document (any image or PDF). Approve it in the Admin app. The retail temporary password arrives in the console.
4. **Retail catalogue.** Sign in to the Retail app (`eRS…` + OTP), change the password and add a few products, at least one **with variants** (colours + sizes).
5. **A branch.** In the Retail app, register a branch for that mall and approve it in the Admin app. The branch's `eBS…` username and temporary password arrive in the console.
6. **Branch products and a packager.** Sign in to **this app** as the branch. Add products from the catalogue, then add a packager under **Packagers**. The packager's `eP…` username arrives in the console. (Don't use the Retail app's "add packager" button: it calls an endpoint that no longer exists.)
7. **Customer orders:**
   ```bash
   # ids from GET /api/Products/GetBProductsByShopID/<ShopId>: dto.prod_ID and dto.variants[].id
   SHOP=<ShopId> PROD=<plain prod_ID> VPROD=<variant prod_ID> VARS="<variant ids>" sh scripts/seed-orders.sh
   ```
   Each run creates `seed.customer<N>@example.com` customers. Every 3rd order is a Delivery order. One customer can hold only one active order per shop, so use `START=<next N>` for more.

---

## 6. End-to-end test checklist

Run the backend, Azurite and the frontend. Use two browsers (or a private window) to have a Branch and a Packager signed in at once.

### Branch Shop (http://localhost:3002/login → *Branch Shop* tab)
- [ ] Entering an `eP…` username is rejected with a hint to use the Packager tab.
- [ ] Password → "code sent". Enter the OTP from the console and you land on **/branch**.
- [ ] A wrong OTP shows the attempts left. After 3 wrong codes you're sent back to the password step.
- [ ] **Temporary password** (newly approved branch): after the OTP, you must choose a new password and then sign in again.
- [ ] **Overview** counts match the Orders page and the Products page.
- [ ] **Products → Add product:** pick a catalogue item, set price `19.99` (a decimal), discount *None*, quantity 10. The row shows **R 19.99** with no discount.
- [ ] Add a **variant** product with stock per colour × size. The row shows the total stock.
- [ ] **Edit** a product: change stock and price, then save and reopen. The changes stick, and variants show their colour names.
- [ ] **Remove** a product, then add it again from the catalogue. It works.
- [ ] **Orders:** filter chips (New / Being packed / Ready) work, and orders being packed show the packager's name.
- [ ] **Trading hours:** set hours, save, reload. Closing before opening is rejected.
- [ ] **Packagers → Add packager:** the new packager appears with an `eP…` username, and the console shows their welcome email. A duplicate email or phone is rejected.
- [ ] **Deactivate** a signed-in packager: their next action sends them to the login page, and they can't sign in. **Reactivate** and they can sign in again.
- [ ] **Forgot password** on the login page: code from the console → new password → sign in.
- [ ] **Account → Change password:** you're signed out. The old password fails and the new one works.

### Packager (*Packager* tab)
- [ ] Sign in with `eP…` and land on **/packager/orders**. Visiting `/branch` sends you back.
- [ ] **Start** an order. Mark one item packed and **reload**: the order is under *In progress — yours* with that item still packed.
- [ ] *Packing complete* stays disabled until every item is packed, then completes the order.
- [ ] Item lines show the ordered **size and colour**.
- [ ] Starting an **unpaid** order asks for confirmation.
- [ ] **Ready for collection:** *Collected* for collection orders, *Hand to driver* for delivery. Collected orders move to **History**.
- [ ] With a **second packager**: an order started by one shows for the other under *Being packed by a colleague*, without a Start button.

### Cross-cutting
- [ ] **Stock:** a new order (seed script) reduces the product's stock, and for variant products the ordered size's stock.
- [ ] **Sessions:** after 30+ min idle the app still works (silent refresh). Signing out in one tab signs out the others.
- [ ] **Access:** a branch can't see another shop's orders or products (the API returns 403).

---

## 7. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `An Application Control policy has blocked this file` | Windows Smart App Control (see §1). |
| `Could not load assembly 'eMall_API'` from `dotnet ef` | Same cause as above, or the build failed. Run `dotnet build` first. |
| Login says "Too many attempts" (429) | Auth rate limit, 20/min/IP. Wait a minute. |
| "OTP expired or not requested" | Codes are short-lived and single-use. Sign in again for a new one. |
| Can't reach the server / network error in the app | Backend not running, or `BASE_URL` points elsewhere. |
| CORS error in the browser console | Locally CORS is open. In production, `Security:AllowedOrigins` must include the site's origin (§8). |
| Images missing | Azurite not running, or a fresh Azurite with no uploads. Upload images through the Retail app. |
| LocalDB connection error | `sqllocaldb start MSSQLLocalDB`. |

---

## 8. Deploying

- **Frontend → Vercel:** separate Vercel project for this branch. Root Directory `.`, Production Branch `b-develop`, **Framework Preset = Next.js**. With "Other", the build succeeds but every route 404s.
- Don't set `NEXT_PUBLIC_API_URL` on Vercel. The app then uses the production API.
- **Order matters:** this app needs the backend from `emall-api` `feature/branch-packager` (merged to `develop`). **Deploy the backend and its migration first**, then the frontend. Against an older API, branch OTP login and packing items fail.
- **Backend → Azure App Service:** published from Visual Studio (Properties/PublishProfiles). Migrations aren't applied by publishing. Run them yourself: `dotnet ef migrations script <last applied> <new> --idempotent` and run the SQL on the production database. `feature/branch-packager` adds `MapCartVariantToProdVarID`, which drops the unused `Cart.VariantId` column, clears orphaned `ProdVarID` values and adds a foreign key.
- **CORS:** once every frontend is deployed, set App Service configuration `Security__AllowedOrigins__0`, `__1`, … to each site's origin, for example `https://emall-web-retail.vercel.app`. List **all** of them. A partial list blocks the missing apps. Mobile apps are unaffected by CORS.
