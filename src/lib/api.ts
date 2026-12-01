import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import axiosRetry from "axios-retry";
import { readSession, writeSession } from "./session";
import type {
  ApiResponse,
  BranchLoginResponse,
  BranchProduct,
  BranchProductInput,
  NewPackager,
  Order,
  Packager,
  RetailProduct,
  ShopDetails,
  ShopTime,
  UserLoginResponse,
} from "./types";

// Production API by default. For local development put NEXT_PUBLIC_API_URL=http://localhost:5150
// in .env.local (gitignored), so a push can never ship a localhost URL.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://emall-h0cja4cpepgkhpcc.southafricanorth-01.azurewebsites.net";

const api = axios.create({ baseURL: BASE_URL, timeout: 30000 });

// Only GETs are retried: retrying a POST/PUT after a 5xx could add a product or start packing twice.
axiosRetry(api, {
  retries: 2,
  retryDelay: (n) => n * 1000,
  retryCondition: (error) =>
    error.config?.method === "get" &&
    (!error.response || error.code === "ECONNABORTED" || error.response.status >= 500),
});

api.interceptors.request.use((config) => {
  const token = readSession()?.token;
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Token refresh ────────────────────────────────────────────────────────────────────────────
// The backend rotates refresh tokens and treats a reused one as stolen (it ends the session).
// So only one refresh may run at a time, across every open tab: a Web Lock serialises them,
// and whoever gets the lock second sees the already-rotated token and skips its own refresh.

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(staleToken: string): Promise<string | null> {
  const run = async () => {
    const current = readSession();
    if (!current) return null;
    if (current.token !== staleToken) return current.token; // another tab already refreshed

    try {
      const { data } = await axios.post<ApiResponse>(`${BASE_URL}/api/Authentication/RefreshToken`, {
        refreshToken: current.refreshToken,
      });
      if (data.statusCode !== 200 || !data.token || !data.refreshToken) throw new Error();
      writeSession({ ...current, token: data.token, refreshToken: data.refreshToken });
      return data.token;
    } catch {
      writeSession(null);
      return null;
    }
  };

  refreshing ??= (async () =>
    typeof navigator !== "undefined" && navigator.locks ? await navigator.locks.request("emall-token-refresh", run) : await run())().finally(() => {
    refreshing = null;
  });

  return refreshing;
}

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  const sentToken = config?.headers?.Authorization?.toString().replace(/^Bearer /, "");

  if (error.response?.status === 401 && config && !config._retried && sentToken && !config.url?.includes("/Authentication/")) {
    config._retried = true;
    const fresh = await refreshAccessToken(sentToken);
    if (fresh) {
      config.headers.Authorization = `Bearer ${fresh}`;
      return api(config);
    }
  }
  return Promise.reject(error);
});

// ── Error handling ───────────────────────────────────────────────────────────────────────────
// Many endpoints answer HTTP 200 with a body like { statusCode: 400, message }, others answer a
// real 4xx with the same body. Both become an ApiError carrying the server's message.

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

function toApiError(error: unknown, fallback: string): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const body = error.response?.data as { message?: string; Message?: string } | string | undefined;
    const msg = typeof body === "string" ? body : (body?.message ?? body?.Message);
    if (status === 429) return new ApiError(msg || "Too many attempts. Please wait a minute and try again.", 429);
    if (status === 401) return new ApiError("Your session has expired. Please log in again.", 401);
    if (status === 403) return new ApiError(msg || "You do not have access to this.", 403);
    if (!error.response) return new ApiError("Can't reach the server. Check your connection and try again.");
    return new ApiError(msg || fallback, status);
  }
  return new ApiError(fallback);
}

async function call<T>(request: Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const { data } = await request;
    const code = (data as { statusCode?: number } | null)?.statusCode;
    if (typeof code === "number" && code >= 400) {
      throw new ApiError((data as { message?: string }).message || fallback, code);
    }
    return data;
  } catch (e) {
    throw toApiError(e, fallback);
  }
}

const list = <T>(data: T[] | null | undefined) => (Array.isArray(data) ? data : []);

// ── Authentication ───────────────────────────────────────────────────────────────────────────

export const authAPI = {
  /** Packager login (username starts with "eP"). One step, no OTP. */
  packagerLogin: (username: string, password: string) =>
    call(api.post<UserLoginResponse>("/api/Authentication/UserLogin", { emailorphone: username, password }), "Login failed."),

  /** Branch login step 1: password. A 202 means an OTP was emailed; the returned token is OTP-only. */
  branchLogin: (username: string, password: string) =>
    call(api.post<ApiResponse>("/api/Authentication/RetailBranchLogin", { username, password }), "Login failed."),

  /** Branch login step 2: OTP. Returns the real session. (Sent in the body to keep codes out of URLs/logs.) */
  verifyBranchOtp: (username: string, otp: string) =>
    call(api.post<BranchLoginResponse>("/api/Authentication/VerifyRetailBranchOtp", { username, otp }), "OTP verification failed."),

  changeBranchPassword: (username: string, currPass: string, newPass: string) =>
    call(api.put<ApiResponse>("/api/Authentication/ChangeRetailBranchPassword", { username, currPass, newPass }), "Could not change password."),

  forgotBranchPassword: (username: string) =>
    call(api.post<ApiResponse>("/api/Authentication/ForgotRetailBranchPass", null, { params: { username } }), "Could not send reset code."),

  resetBranchPassword: (username: string, otp: string, newPass: string) =>
    call(api.put<ApiResponse>("/api/Authentication/SaveNewRetailBranchPass", { username, otp, newPass }), "Could not reset password."),

  /** Packagers change/reset by email or phone (the backend looks them up as users, not by eP username). */
  changePackagerPassword: (emailorphone: string, currPass: string, newPass: string) =>
    call(api.put<ApiResponse>("/api/Authentication/ChangeUserPassword", { emailorphone, currPass, newPass }), "Could not change password."),

  forgotPackagerPassword: (emailorphone: string) =>
    call(api.post<ApiResponse>("/api/Authentication/ForgotUserPass", null, { params: { emailorphone } }), "Could not send reset code."),

  resetPackagerPassword: (emailorphone: string, otp: string, newPass: string) =>
    call(api.put<ApiResponse>("/api/Authentication/SaveNewUserPass", { emailorphone, otp, newPass }), "Could not reset password."),

  /** Revokes the refresh token server-side. Best effort: local sign-out happens regardless. */
  logout: async (refreshToken: string) => {
    try {
      await api.post("/api/Authentication/Logout", { refreshToken });
    } catch {
      /* ignore */
    }
  },
};

// ── Shop (branch profile + trading hours) ────────────────────────────────────────────────────

export const shopAPI = {
  getShop: (shopId: number) => call(api.get<ShopDetails>(`/api/Shop/GetShopByID/${shopId}`), "Could not load shop."),

  /** The shop's packagers, active and inactive (branch/retail accounts only). */
  getPackagers: async (shopId: number) =>
    list(await call(api.get<Packager[]>("/api/UserManagement/GetPackagers", { params: { shopID: shopId } }), "Could not load packagers.")),

  /** Creates a packager for this shop. Their eP… username and the password are emailed to them. */
  addPackager: (shopId: number, p: NewPackager) =>
    call(
      api.post<ApiResponse>("/api/Authentication/UserRegister", { ...p, type: "Packager" }, { params: { id: shopId } }),
      "Could not add the packager.",
    ),

  /** Deactivating signs the packager out everywhere and blocks login; reactivating restores it. */
  setPackagerActive: (pacID: number, active: boolean) =>
    call(api.put<ApiResponse>(`/api/UserManagement/SetPackagerActive/${pacID}`, null, { params: { active } }), "Could not update the packager."),

  /** Replaces all of the shop's trading hours. */
  updateShopTimes: (shopId: number, times: Omit<ShopTime, "id">[]) =>
    call(api.put<ApiResponse>("/api/Shop/UpdateShopTimes", times, { params: { shopid: shopId } }), "Could not save trading hours."),
};

// ── Branch products ──────────────────────────────────────────────────────────────────────────

function productForm(p: BranchProductInput) {
  const fd = new FormData();
  fd.append("RProd_ID", String(p.rProdId));
  fd.append("ShopId", String(p.shopId));
  fd.append("Quantity", String(p.quantity));
  if (p.price != null) fd.append("Price", String(p.price));
  // Always send both discounts: on add, an omitted one falls back to the retailer's discount.
  fd.append("DiscPerc", String(p.discPerc ?? 0));
  fd.append("DiscAmount", String(p.discAmount ?? 0));
  if (p.variants.length) {
    fd.append(
      "varientsJson",
      JSON.stringify(p.variants.map((v) => ({ Id: v.id, Size: v.size, ColorId: v.colorId, Quantity: v.quantity }))),
    );
  }
  return fd;
}

export const productAPI = {
  getBranchProducts: async (shopId: number) =>
    list(await call(api.get<BranchProduct[]>(`/api/Products/GetBProductsByShopID/${shopId}`), "Could not load products.")).filter(
      (p) => p.dto,
    ),

  /** The parent retail shop's catalogue: the products a branch can stock. */
  getRetailCatalogue: async (rShopId: number) =>
    list(await call(api.get<RetailProduct[]>(`/api/Products/GetRProductsByRShopID/${rShopId}`), "Could not load the catalogue.")).filter(
      (p) => p.dto,
    ),

  add: (p: BranchProductInput) => call(api.post<ApiResponse>("/api/Products/AddBProduct", productForm(p)), "Could not add product."),

  update: (prodId: number, p: BranchProductInput) =>
    call(api.put<ApiResponse>(`/api/Products/UpdateBProductInfo/${prodId}`, productForm(p)), "Could not update product."),

  remove: (prodId: number) => call(api.delete<ApiResponse>(`/api/Products/DeleteBProduct/${prodId}`), "Could not remove product."),
};

// ── Orders & packing ─────────────────────────────────────────────────────────────────────────

const PM = "/api/PackageManegament"; // (sic) — the backend controller's spelling

export const orderAPI = {
  /** All active orders of the shop (any packaging status), with who is packing each (pacID). */
  getShopOrders: async (shopId: number) =>
    list(await call(api.get<Order[]>(`${PM}/GetShopOrders`, { params: { shopID: shopId } }), "Could not load orders.")),

  /** Packed, waiting to be collected. */
  getPackagedOrders: async (shopId: number) =>
    list(await call(api.get<Order[]>(`${PM}/GetPackagedOrders`, { params: { shopID: shopId } }), "Could not load packed orders.")),

  getCollectedOrders: async (shopId: number) =>
    list(await call(api.get<Order[]>(`${PM}/GetCollectedOrders`, { params: { shopID: shopId } }), "Could not load order history.")),

  startPacking: (orderId: number, pacID: number) =>
    call(api.put<ApiResponse>(`${PM}/InitiatePack/${orderId}/${pacID}`), "Could not start packing."),

  packLine: (orderId: number, cartId: number) =>
    call(api.put<ApiResponse>(`${PM}/PackProduct/${orderId}/${cartId}`), "Could not mark item as packed."),

  completePacking: (orderId: number, pacID: number) =>
    call(api.put<ApiResponse>(`${PM}/PackagingComplete/${orderId}/${pacID}`), "Could not complete packing."),

  markCollected: (orderId: number) =>
    call(api.get<ApiResponse>(`${PM}/CollectOrder`, { params: { oID: orderId } }), "Could not mark order as collected."),
};
