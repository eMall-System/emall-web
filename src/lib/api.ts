import axios, { AxiosError } from "axios";
import axiosRetry from "axios-retry";
import {
  AuthResponse,
  AdminLoginResponse,
  PendingRetailShop,
  PendingBranchShop,
  MallRecord,
  MallShopRecord,
  RetailShopRecord,
  UploadedDocument,
  ShopKind,
  InfoRequest,
  DelivererApplication,
  DelivererFilter,
  UserListPage,
  AdminOverview,
  AdminReport,
  ReportPeriod,
  UserTypeFilter,
  UserStatusFilter,
  RegistrationField,
  AdminAccount,
  ActivityEntry,
} from "./authTypes";

interface MallListItemResponse {
  dto: {
    mallID: number;
    mallName: string;
    mallAddr: string;
    mallContacts: string;
    mallEmail: string;
    mallLink: string;
  };
  image: string | null;
  numShops: number;
}

interface ShopListItemResponse {
  dto?: {
    shopId?: number;
    shopID?: number;
    shopName?: string;
    shopType?: string | null;
    email?: string | null;
    tellphone?: string | null;
    rShop_ID?: number;
    retailShopId?: number;
    retailShopName?: string | null;
    retailShopType?: string | null;
    mallID?: number;
    mallId?: number;
    mallName?: string | null;
  };
  image?: string | null;
}

interface RetailShopDetailsResponse {
  dto?: {
    rShop_ID?: number;
    shopName?: string | null;
    email?: string | null;
    tellphone?: string | null;
    shopType?: string | null;
  };
  rShop_ID?: number;
  shopName?: string | null;
  email?: string | null;
  tellphone?: string | null;
  shopType?: string | null;
}

function mapShopListItem(
  item: ShopListItemResponse,
  fallbackMall?: { id: number; name: string },
): MallShopRecord {
  const dto = item.dto;
  const id = dto?.shopId ?? dto?.shopID;
  if (!dto || typeof id !== "number" || typeof dto.shopName !== "string") {
    throw new Error("The shop API returned an invalid shop record.");
  }

  return {
    id,
    name: dto.shopName,
    email: dto.email ?? "",
    phone: dto.tellphone ?? "",
    shopType: dto.retailShopType || dto.shopType || "",
    retailShopId: dto.rShop_ID ?? dto.retailShopId ?? null,
    retailShopName: dto.retailShopName || "",
    mallId: dto.mallID ?? dto.mallId ?? fallbackMall?.id ?? null,
    mallName: dto.mallName || fallbackMall?.name || "",
    imageBase64: item.image ?? null,
  };
}

// Turns a failed request into a message worth showing the user directly,
// instead of a generic "failed" toast. Handles the two shapes the backend
// actually returns - ASP.NET Core's automatic field validation errors
// ({ errors: { Field: [msgs] } }) and the app's own ApiResponse ({ message }) -
// plus a plain-string body, falling back to the given default otherwise.
function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError && error.response) {
    const data = error.response.data;
    if (data && typeof data === "object" && data.errors) {
      const messages = Object.entries(
        data.errors as Record<string, string[]>,
      ).map(([field, msgs]) => `${field}: ${msgs.join(" ")}`);
      if (messages.length > 0) {
        return messages.join(" ");
      }
    }
    if (
      data &&
      typeof data === "object" &&
      typeof data.message === "string" &&
      data.message
    ) {
      return data.message;
    }
    if (typeof data === "string" && data.trim()) {
      return data;
    }
  }
  return fallback;
}

// Production API by default. For local development put NEXT_PUBLIC_API_URL=http://localhost:5150
// in .env.local (gitignored), so a push can never ship a localhost URL.
// Keep the fallback: Vercel has no NEXT_PUBLIC_API_URL set, so without it every call goes to
// the Vercel site itself and 404s.
const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://emall-h0cja4cpepgkhpcc.southafricanorth-01.azurewebsites.net";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

axiosRetry(api, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000,
  retryCondition: (error) => {
    return (
      axios.isAxiosError(error) &&
      (!error.response ||
        error.code === "ECONNABORTED" ||
        error.response.status >= 500)
    );
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or rejected token (tokens last 30 minutes) would otherwise leave the
// dashboard showing "Failed to fetch..." errors forever, because AuthContext trusts
// whatever is in localStorage. On a 401, drop the session and go back to login.
// Admin login/change-password are excluded: a wrong password there is a normal
// form error, not an expired session.
let redirectingToLogin = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error?.config?.url ?? "";
    const isAuthCall = url.includes("/api/Authentication/Admin");
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !isAuthCall &&
      typeof window !== "undefined" &&
      !redirectingToLogin
    ) {
      redirectingToLogin = true; // several requests usually fail at once; redirect only once
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?expired=1";
    }
    return Promise.reject(error);
  },
);

// The latest "request more info" on a pending registration, if any.
function mapInfoRequest(dto: any): InfoRequest | null {
  if (!dto?.infoRequestStatus) return null;
  return {
    status: dto.infoRequestStatus,
    requestedAt: dto.infoRequestedAt,
    updatedAt: dto.applicantUpdatedAt ?? null,
  };
}

export const authAPI = {
  adminLogin: async (
    username: string,
    password: string,
  ): Promise<AdminLoginResponse> => {
    try {
      const response = await api.post("/api/Authentication/AdminLogin", {
        username,
        password,
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Login failed"));
    }
  },

  adminChangePassword: async (
    username: string,
    currPass: string,
    newPass: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/AdminChangePassword",
        { username, currPass, newPass },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to update password."));
    }
  },

  getPendingRetailShops: async (): Promise<PendingRetailShop[]> => {
    try {
      const response = await api.get("/api/Shop/GetPendingRetailShops");
      return (response.data as any[]).map((s) => ({
        id: s.dto.rShop_ID,
        shopName: s.dto.shopName,
        username: s.dto.username,
        email: s.dto.email,
        tellphone: s.dto.tellphone,
        shopType: s.dto.shopType || "",
        hasBranches: !!s.dto.hasBranches,
        regStatus: s.dto.regStatus || "Pending",
        infoRequest: mapInfoRequest(s.dto),
        imageBase64: s.image,
      }));
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch pending retail shops"),
      );
    }
  },

  getPendingBranchShops: async (): Promise<PendingBranchShop[]> => {
    try {
      const response = await api.get("/api/Shop/GetPendingBranchShops");
      return (response.data as any[]).map((s) => ({
        id: s.dto.shopId,
        shopName: s.dto.shopName,
        username: s.dto.username,
        email: s.dto.email,
        tellphone: s.dto.tellphone,
        regStatus: s.dto.regStatus || "Pending",
        mallName: s.dto.mallName || "",
        retailShopId: s.dto.rShop_ID,
        retailShopName: s.dto.retailShopName || "",
        infoRequest: mapInfoRequest(s.dto),
        imageBase64: s.image,
      }));
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch pending branch shops"),
      );
    }
  },

  approveRetailShop: async (rShopId: number): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/ApproveRetailBranchShop",
        null,
        { params: { r: rShopId } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to approve retail shop"),
      );
    }
  },

  rejectRetailShop: async (
    rShopId: number,
    reason?: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/RejectRetailBranchShop",
        null,
        { params: { r: rShopId, reason } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to reject retail shop"),
      );
    }
  },

  approveBranch: async (branchId: number): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/ApproveRetailBranchShop",
        null,
        { params: { b: branchId } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to approve branch"));
    }
  },

  rejectBranch: async (
    branchId: number,
    reason?: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/RejectRetailBranchShop",
        null,
        { params: { b: branchId, reason } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to reject branch"));
    }
  },

  // r = retail shop id, b = branch id; the backend takes exactly one.
  getShopRegistrationDocs: async (
    kind: ShopKind,
    id: number,
  ): Promise<UploadedDocument[]> => {
    try {
      const params = kind === "retail" ? { r: id } : { b: id };
      const response = await api.get("/api/Shop/GetShopRegistrationDocs", {
        params,
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load registration documents"),
      );
    }
  },

  // Emails the applicant a single-use link (valid 7 days) to correct only `fields`;
  // the registration stays Pending.
  requestMoreInfo: async (
    kind: ShopKind,
    id: number,
    message: string,
    fields: RegistrationField[],
  ): Promise<AuthResponse> => {
    try {
      const params = kind === "retail" ? { r: id } : { b: id };
      const response = await api.put(
        "/api/Authentication/RequestMoreInfoRetailBranchShop",
        { message, fields },
        { params },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(
          error,
          "Failed to send request for more information",
        ),
      );
    }
  },
  // Who approved / rejected / requested more info on one registration (any admin).
  getRegistrationHistory: async (
    kind: ShopKind,
    id: number,
  ): Promise<ActivityEntry[]> => {
    try {
      const params = kind === "retail" ? { r: id } : { b: id };
      const response = await api.get(
        "/api/AdminManagement/RegistrationHistory",
        { params },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load the decision history"),
      );
    }
  },
};

export const mallAPI = {
  addMall: async (formData: FormData): Promise<AuthResponse> => {
    try {
      const response = await api.post("/api/Mall/AddMall", formData);
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to add mall"));
    }
  },
  getMalls: async (): Promise<MallRecord[]> => {
    try {
      const response = await api.get("/api/Mall/GetMalls");
      return (response.data as MallListItemResponse[]).map((mall) => ({
        id: mall.dto.mallID,
        name: mall.dto.mallName,
        address: mall.dto.mallAddr,
        contacts: mall.dto.mallContacts,
        email: mall.dto.mallEmail,
        link: mall.dto.mallLink,
        imageBase64: mall.image,
        shopCount: mall.numShops,
      }));
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to fetch malls"));
    }
  },
};

// Super admin only: the API refuses these for every other admin.
async function adminAction(
  call: () => Promise<{ data: AuthResponse }>,
  fallback: string,
): Promise<AuthResponse> {
  try {
    return (await call()).data;
  } catch (error: unknown) {
    throw new Error(extractErrorMessage(error, fallback));
  }
}

export const delivererAPI = {
  getApplications: async (
    status: DelivererFilter,
  ): Promise<DelivererApplication[]> => {
    try {
      return (
        await api.get("/api/DelivererReview/Applications", {
          params: { status },
        })
      ).data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load deliverer applications"),
      );
    }
  },

  getDocuments: async (id: number): Promise<UploadedDocument[]> => {
    try {
      return (await api.get(`/api/DelivererReview/${id}/Documents`)).data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to load documents"));
    }
  },

  getHistory: async (id: number): Promise<ActivityEntry[]> => {
    try {
      return (
        await api.get("/api/AdminManagement/RegistrationHistory", {
          params: { d: id },
        })
      ).data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load the decision history"),
      );
    }
  },

  approve: (id: number) =>
    adminAction(
      () => api.put(`/api/DelivererReview/${id}/Approve`),
      "Failed to approve deliverer",
    ),

  // Final: a rejected deliverer can't reapply. The reason is emailed to them.
  reject: (id: number, reason: string) =>
    adminAction(
      () => api.put(`/api/DelivererReview/${id}/Reject`, { reason }),
      "Failed to reject deliverer",
    ),
};

export const overviewAPI = {
  getSummary: async (): Promise<AdminOverview> => {
    try {
      return (await api.get("/api/AdminOverview/Summary")).data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load the dashboard"),
      );
    }
  },
};

export const reportsAPI = {
  getSummary: async (period: ReportPeriod): Promise<AdminReport> => {
    try {
      return (
        await api.get("/api/AdminReports/Summary", { params: { period } })
      ).data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to load reports"));
    }
  },
};

// App accounts (customers, deliverers, packagers). Packagers are view-only: their branch controls them.
export const userAPI = {
  getUsers: async (
    type: UserTypeFilter,
    status: UserStatusFilter,
    q: string,
    skip = 0,
    take = 50,
  ): Promise<UserListPage> => {
    try {
      const params = { type, status, q: q.trim() || undefined, skip, take };
      return (await api.get("/api/UserDirectory/Users", { params })).data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to load users"));
    }
  },

  getHistory: async (id: number): Promise<ActivityEntry[]> => {
    try {
      return (await api.get(`/api/UserDirectory/Users/${id}/History`)).data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to load the account history"),
      );
    }
  },

  // Signs them out everywhere; the reason is emailed to them.
  deactivate: (id: number, reason: string) =>
    adminAction(
      () => api.put(`/api/UserDirectory/Users/${id}/Deactivate`, { reason }),
      "Failed to deactivate account",
    ),

  reactivate: (id: number) =>
    adminAction(
      () => api.put(`/api/UserDirectory/Users/${id}/Reactivate`),
      "Failed to reactivate account",
    ),
};

export const adminAPI = {
  getAdmins: async (): Promise<AdminAccount[]> => {
    try {
      return (await api.get("/api/AdminManagement/Admins")).data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to load admins"));
    }
  },

  getActivity: async (skip = 0, take = 50): Promise<ActivityEntry[]> => {
    try {
      return (
        await api.get("/api/AdminManagement/Activity", {
          params: { skip, take },
        })
      ).data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to load activity"));
    }
  },

  addAdmin: (username: string, email: string) =>
    adminAction(
      () => api.post("/api/AdminManagement/Admins", { username, email }),
      "Failed to add admin",
    ),

  deactivate: (id: number) =>
    adminAction(
      () => api.put(`/api/AdminManagement/Admins/${id}/Deactivate`),
      "Failed to deactivate admin",
    ),

  reactivate: (id: number) =>
    adminAction(
      () => api.put(`/api/AdminManagement/Admins/${id}/Reactivate`),
      "Failed to reactivate admin",
    ),

  resetPassword: (id: number) =>
    adminAction(
      () => api.put(`/api/AdminManagement/Admins/${id}/ResetPassword`),
      "Failed to reset password",
    ),

  signOut: (id: number) =>
    adminAction(
      () => api.put(`/api/AdminManagement/Admins/${id}/SignOut`),
      "Failed to sign admin out",
    ),

  updateEmail: (id: number, email: string) =>
    adminAction(
      () => api.put(`/api/AdminManagement/Admins/${id}/Email`, { email }),
      "Failed to change email",
    ),
};

export const shopAPI = {
  getRetailShopById: async (
    retailShopId: number,
  ): Promise<RetailShopRecord> => {
    try {
      const response = await api.get<RetailShopDetailsResponse>(
        "/api/Shop/GetRetailShopById",
        { params: { id: retailShopId } },
      );
      const retailer = response.data.dto ?? response.data;
      return {
        id: retailer.rShop_ID ?? retailShopId,
        name: retailer.shopName ?? "",
        email: retailer.email ?? "",
        phone: retailer.tellphone ?? "",
        shopType: retailer.shopType ?? "",
      };
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch retailer details"),
      );
    }
  },
  getShopsByMallId: async (
    mallId: number,
    mallName: string,
  ): Promise<MallShopRecord[]> => {
    try {
      const response = await api.get("/api/Shop/GetShopsByMallID", {
        params: { id: mallId },
      });
      if (!Array.isArray(response.data)) {
        throw new Error("The shop API returned an invalid shop list.");
      }
      return (response.data as ShopListItemResponse[]).map((shop) =>
        mapShopListItem(shop, { id: mallId, name: mallName }),
      );
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch shops for this mall"),
      );
    }
  },
  getBranchesByRetailShopId: async (
    retailShopId: number,
  ): Promise<MallShopRecord[]> => {
    try {
      const response = await api.get("/api/Shop/GetBranchesByRShopID", {
        params: { id: retailShopId },
      });
      if (!Array.isArray(response.data)) {
        throw new Error("The shop API returned an invalid branch list.");
      }
      return (response.data as ShopListItemResponse[]).map((branch) =>
        mapShopListItem(branch),
      );
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch branches for this shop"),
      );
    }
  },
};
