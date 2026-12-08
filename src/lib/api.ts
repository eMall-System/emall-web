// import axios, { AxiosError } from 'axios';
// import { AuthResponse, RegisterManagerData, Shop, Mall, UserResponse } from './authTypes';

// const api = axios.create({
//   baseURL: 'https://emall-h0cja4cpepgkhpcc.southafricanorth-01.azurewebsites.net',
//   timeout: 10000,
// });

// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem('token');
//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// export const authAPI = {
//   login: async (email: string, password: string, endpoint: string = '/api/Authentication/LoginManager'): Promise<AuthResponse> => {
//     try {
//       const response = await api.post(endpoint, { email, password });
//       console.log('[authAPI.login] Response:', JSON.stringify(response.data, null, 2));
//       return {
//         statusCode: response.data.statusCode,
//         message: response.data.message,
//         token: response.data.token,
//         data: response.data,
//       };
//     } catch (error: unknown) {
//       console.error('[authAPI.login] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Login failed');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   changePassword: async (email: string, currPass: string, newPass: string): Promise<AuthResponse> => {
//     try {
//       const response = await api.post('/api/Authentication/ChangePassword', { email, currPass, newPass });
//       console.log('[authAPI.changePassword] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.changePassword] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to change password');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   registerManager: async (data: RegisterManagerData): Promise<AuthResponse> => {
//     try {
//       const response = await api.post('/api/Authentication/RegisterManager', data);
//       console.log('[authAPI.registerManager] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.registerManager] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to register manager');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   registerPacManager: async (data: RegisterManagerData & { mallManagerId: number }): Promise<AuthResponse> => {
//     try {
//       const response = await api.post(
//         '/api/Authentication/RegisterPacManager',
//         {
//           name: data.name,
//           surname: data.surname,
//           gender: data.gender,
//           contacts: data.contacts,
//           email: data.email,
//           password: data.password,
//           type: data.type,
//           username: data.email,
//         },
//         {
//           params: { ID: data.mallManagerId },
//         }
//       );
//       console.log('[authAPI.registerPacManager] Response:', JSON.stringify(response.data, null, 2));
//       return {
//         statusCode: response.data.statusCode,
//         message: response.data.message,
//         data: response.data,
//       };
//     } catch (error: unknown) {
//       console.error('[authAPI.registerPacManager] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to register PAC manager');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   updateManager: async (data: RegisterManagerData & { id: number }): Promise<AuthResponse> => {
//     try {
//       const response = await api.put(`/api/Authentication/UpdateManager/${data.id}`, data);
//       console.log('[authAPI.updateManager] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.updateManager] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to update manager');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   deleteManager: async (id: number): Promise<AuthResponse> => {
//     try {
//       const response = await api.delete(`/api/Authentication/DeleteManager/${id}`);
//       console.log('[authAPI.deleteManager] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.deleteManager] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to delete manager');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   deleteShop: async (id: number): Promise<AuthResponse> => {
//     try {
//       const response = await api.delete(`/api/Shop/DeleteShop/${id}`);
//       console.log('[authAPI.deleteShop] Response:', JSON.stringify(response.data, null, 2));
//       return {
//         statusCode: response.data.statusCode || 200,
//         message: response.data.message || 'Shop deleted successfully',
//         data: response.data,
//       };
//     } catch (error: unknown) {
//       console.error('[authAPI.deleteShop] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to delete shop');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   forgotPassword: async (username: string): Promise<AuthResponse> => {
//     try {
//       const response = await api.post('/api/Authentication/ForgotPassword', { username });
//       console.log('[authAPI.forgotPassword] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.forgotPassword] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to request password reset');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getUserById: async (id: number): Promise<UserResponse> => {
//     try {
//       const response = await api.get(`/api/UserManagement/getUserByUsrID?id=${id}`);
//       console.log('[authAPI.getUserById] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.getUserById] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch user');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getShops: async (mallID: number): Promise<{ dto: Shop; imageBase64?: string }[]> => {
//     try {
//       const response = await api.get(`/api/Shop/GetShopsByMallID?id=${mallID}`);
//       console.log('[authAPI.getShops] Response:', JSON.stringify(response.data, null, 2));
//       return response.data.map((s: any) => ({
//         dto: {
//           id: s.dto.shopId || s.dto.id,
//           shopName: s.dto.shopName,
//           shopType: s.dto.shopType,
//           mangrID: s.dto.mangrID || 0,
//           mallID,
//           managerName: s.dto.managerName || '',
//           shopImage: s.dto.shopImage,
//         },
//         imageBase64: s.imageBase64,
//       }));
//     } catch (error: unknown) {
//       console.error('[authAPI.getShops] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch shops');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   addShop: async (shop: {
//     ShopName: string;
//     ShopType: string;
//     MangrID: number;
//     MallID: number;
//     image?: File;
//   }): Promise<AuthResponse> => {
//     try {
//       const formData = new FormData();
//       formData.append('ShopName', shop.ShopName);
//       formData.append('ShopType', shop.ShopType);
//       formData.append('MangrID', shop.MangrID.toString());
//       formData.append('MallID', shop.MallID.toString());
//       if (shop.image) {
//         formData.append('image', shop.image);
//       }

//       const response = await api.post('/api/Shop/AddShop', formData, {
//         headers: { 'Content-Type': 'multipart/form-data' },
//       });
//       console.log('[authAPI.addShop] Response:', JSON.stringify(response.data, null, 2));
//       return {
//         statusCode: response.data.statusCode,
//         message: response.data.message,
//         data: response.data,
//       };
//     } catch (error: unknown) {
//       console.error('[authAPI.addShop] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to add shop');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getMallIdByManagerId: async (roleID: number): Promise<{ mallID: number }> => {
//     try {
//       const response = await api.get(`/api/Mall/GetMallidByMngrID/${roleID}`);
//       console.log('[authAPI.getMallIdByManagerId] Response:', JSON.stringify(response.data, null, 2));
//       return { mallID: response.data };
//     } catch (error: unknown) {
//       console.error('[authAPI.getMallIdByManagerId] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         console.error('[authAPI.getMallIdByManagerId] Status:', error.response.status);
//         console.error('[authAPI.getMallIdByManagerId] Data:', JSON.stringify(error.response.data, null, 2));
//         throw new Error(error.response.data.message || 'Failed to fetch mall ID');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getMallById: async (id: number): Promise<{ dto: Mall; imageBase64?: string }> => {
//     try {
//       const response = await api.get(`/api/Mall/GetMallByID/${id}`);
//       console.log('[authAPI.getMallById] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.getMallById] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch mall details');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getShopManagers: async (mallID: number): Promise<{ userID: number; roleID: number; uName: string; uSurname: string; uGender: string; uPhone: string; uEmail: string; uType: string }[]> => {
//     try {
//       const response = await api.get(`/api/UserManagement/GetShopManagers?mallID=${mallID}`);
//       console.log('[authAPI.getShopManagers] Response:', JSON.stringify(response.data, null, 2));
//       return response.data.map((m: any) => ({
//         userID: m.userID,
//         roleID: m.roleID,
//         uName: m.user.uName,
//         uSurname: m.user.uSurname,
//         uGender: m.user.uGender,
//         uPhone: m.user.uPhone,
//         uEmail: m.user.uEmail,
//         uType: m.user.uType,
//       }));
//     } catch (error: unknown) {
//       console.error('[authAPI.getShopManagers] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch shop managers');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getShopByMngrID: async (roleID: number): Promise<number> => {
//     try {
//       const response = await api.get(`/api/Shop/GetShopByMngrID/${roleID}`);
//       console.log('[authAPI.getShopByMngrID] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.getShopByMngrID] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch shop ID');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getShopByID: async (id: number): Promise<{ dto: Shop; imageBase64?: string }> => {
//     try {
//       const response = await api.get(`/api/Shop/GetShopByID/${id}`);
//       console.log('[authAPI.getShopByID] Response:', JSON.stringify(response.data, null, 2));
//       return {
//         dto: {
//           id: response.data.dto.shopId || response.data.dto.id,
//           shopName: response.data.dto.shopName,
//           shopType: response.data.dto.shopType,
//           mangrID: response.data.dto.mangrID || 0,
//           mallID: response.data.dto.mallID,
//           managerName: response.data.dto.managerName || '',
//           shopImage: response.data.dto.shopImage,
//         },
//         imageBase64: response.data.imageBase64,
//       };
//     } catch (error: unknown) {
//       console.error('[authAPI.getShopByID] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch shop details');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },

//   getPackagers: async (shopID: number): Promise<{ roleID: number; user: { userID: number; uName: string; uSurname: string; uGender: string; uPhone: string; uEmail: string; uType: string } }[]> => {
//     try {
//       const response = await api.get(`/api/UserManagement/GetPackagers?shopID=${shopID}`);
//       console.log('[authAPI.getPackagers] Response:', JSON.stringify(response.data, null, 2));
//       return response.data;
//     } catch (error: unknown) {
//       console.error('[authAPI.getPackagers] Error:', error);
//       if (error instanceof AxiosError && error.response) {
//         throw new Error(error.response.data.message || 'Failed to fetch packagers');
//       }
//       throw new Error('An unexpected error occurred');
//     }
//   },
// };

import axios, { AxiosError } from "axios";
import axiosRetry from "axios-retry";
import {
  AuthResponse,
  RegistrationUpdateDetails,
  RegisterManagerData,
  Shop,
  Mall,
  UserResponse,
  Product,
  RetailLoginResponse,
  RetailProduct,
  CategoryWithSubs,
  RetailShopProfile,
  BranchShop,
  DashboardSummary,
  SalesTrend,
  TopProduct,
  RecentOrder,
  DashboardAlerts,
  SalesSummary,
  RevenueTrend,
  BestSeller,
  InventorySummary,
  StockDistribution,
  StockHistory,
  CustomerSummary,
  CustomerAcquisition,
  TopCustomer,
  OrderSummary,
  OrderStatusBreakdown,
  FulfillmentTime,
  FinancialSummary,
  RevenueExpense,
  PaymentMethodBreakdown,
  ReportRange,
} from "./authTypes";

// Friendlier labels for backend field names, used when turning ASP.NET Core's
// validation errors into readable messages (see extractErrorMessage below).
const FIELD_LABELS: Record<string, string> = {
  Prod_Name: "Product Name",
  Prod_Desc: "Description",
  Prod_Categ: "Category",
  Prod_Subcateg: "Sub-Category",
  Prod_Weight: "Weight",
  Price: "Price",
  DiscPerc: "Discount %",
  DiscAmount: "Discount Amount",
  RShopId: "Shop",
  image: "Product Image",
  ShopName: "Shop Name",
  Email: "Email",
  Tellphone: "Phone Number",
};

// Turns a failed request into a message worth showing the user directly,
// instead of a generic "failed" toast. Handles the two shapes the backend
// actually returns - ASP.NET Core's automatic field validation errors
// ({ errors: { Field: [msgs] } }) and the app's own ApiResponse ({ message }) -
// plus a plain-string body, falling back to the given default otherwise.
// Only ever surfaces messages the backend itself already intended as
// user-facing (field validation text), never stack traces or internals.
function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError && error.response) {
    const data = error.response.data;
    if (data && typeof data === "object" && data.errors) {
      const messages = Object.entries(
        data.errors as Record<string, string[]>,
      ).map(
        ([field, msgs]) => `${FIELD_LABELS[field] || field}: ${msgs.join(" ")}`,
      );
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

// Logs only the status and message of a failed request. A raw AxiosError also
// carries the request body, query params and Authorization header: the JWT on
// every call, and passwords and OTPs on the auth calls.
function logApiError(label: string, error: unknown): void {
  if (error instanceof AxiosError) {
    console.error(`[authAPI.${label}] Error:`, {
      status: error.response?.status,
      message: error.message,
    });
  } else {
    console.error(`[authAPI.${label}] Error:`, error);
  }
}

// Production API by default. For local development put NEXT_PUBLIC_API_URL=http://localhost:5150
// in .env.local (gitignored), so a push can never ship a localhost URL.
const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    "https://emall-h0cja4cpepgkhpcc.southafricanorth-01.azurewebsites.net",
  timeout: 30000, // Increased timeout to 30 seconds
});

axiosRetry(api, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000, // 1s, 2s, 3s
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

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      typeof window !== "undefined" &&
      error instanceof AxiosError &&
      error.response?.status === 401 &&
      !error.config?.url?.includes("/Login")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login?reason=session-expired");
      }
    }

    return Promise.reject(error);
  },
);

export const authAPI = {
  login: async (
    email: string,
    password: string,
    endpoint: string = "/api/Authentication/LoginManager",
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post(endpoint, { email, password });
      return {
        statusCode: response.data.statusCode,
        message: response.data.message,
        token: response.data.token,
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("login", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Login failed");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  changePassword: async (
    email: string,
    currPass: string,
    newPass: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post("/api/Authentication/ChangePassword", {
        email,
        currPass,
        newPass,
      });
      return response.data;
    } catch (error: unknown) {
      logApiError("changePassword", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to change password",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  registerRetail: async (formData: FormData): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/RegisterRetailShop",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.registerRetail] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("registerRetail", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to submit registration",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  // "Update your registration" link from Admin's Request More Info email. The token is
  // sent in the body, never the URL, so it stays out of server request logs.
  getRegistrationUpdate: async (
    token: string,
  ): Promise<RegistrationUpdateDetails> => {
    try {
      const response = await api.post("/api/RegistrationUpdate/Details", {
        token,
      });
      return response.data;
    } catch (error: unknown) {
      logApiError("getRegistrationUpdate", error);
      if (error instanceof AxiosError && error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw new Error(
        "We couldn't load your registration. Please check your connection and try again.",
      );
    }
  },

  // formData: Token, the requested text fields, and "image" / "document" files.
  submitRegistrationUpdate: async (
    formData: FormData,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/RegistrationUpdate/Submit",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("submitRegistrationUpdate", error);
      if (error instanceof AxiosError && error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw new Error("Failed to submit your changes. Please try again.");
    }
  },

  retailLogin: async (
    username: string,
    password: string,
  ): Promise<RetailLoginResponse> => {
    try {
      const response = await api.post("/api/Authentication/RetailBranchLogin", {
        username,
        password,
      });
      return response.data;
    } catch (error: unknown) {
      logApiError("retailLogin", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Login failed");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  verifyOtp: async (
    username: string,
    otp: string,
  ): Promise<RetailLoginResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/VerifyRetailBranchOtp",
        null,
        {
          params: { username, otp },
        },
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("verifyOtp", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "OTP verification failed",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  changeRetailPassword: async (
    username: string,
    currPass: string,
    newPass: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/ChangeRetailBranchPassword",
        { username, currPass, newPass },
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("changeRetailPassword", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to change password",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  registerManager: async (data: RegisterManagerData): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/RegisterManager",
        data,
      );
      console.log(
        "[authAPI.registerManager] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("registerManager", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to register manager",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  registerPacManager: async (
    data: RegisterManagerData & { mallManagerId: number },
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/RegisterPacManager",
        {
          name: data.name,
          surname: data.surname,
          gender: data.gender,
          contacts: data.contacts,
          email: data.email,
          password: data.password,
          type: data.type,
          username: data.email,
        },
        {
          params: { ID: data.mallManagerId },
        },
      );
      console.log(
        "[authAPI.registerPacManager] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode,
        message: response.data.message,
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("registerPacManager", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to register PAC manager",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  updateManager: async (
    data: RegisterManagerData & { id: number },
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        `/api/Authentication/UpdateManager/${data.id}`,
        data,
      );
      console.log(
        "[authAPI.updateManager] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("updateManager", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to update manager",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  deleteManager: async (id: number): Promise<AuthResponse> => {
    try {
      const response = await api.delete(
        `/api/Authentication/DeleteManager/${id}`,
      );
      console.log(
        "[authAPI.deleteManager] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("deleteManager", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to delete manager",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  deleteShop: async (id: number): Promise<AuthResponse> => {
    try {
      const response = await api.delete(`/api/Shop/DeleteShop/${id}`);
      console.log(
        "[authAPI.deleteShop] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode || 200,
        message: response.data.message || "Shop deleted successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("deleteShop", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Failed to delete shop");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  forgotPassword: async (username: string): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/ForgotRetailBranchPass",
        null,
        {
          params: { username },
        },
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("forgotPassword", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to request password reset",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  resetForgottenPassword: async (
    username: string,
    otp: string,
    newPass: string,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        "/api/Authentication/SaveNewRetailBranchPass",
        null,
        {
          params: { username, otp, newPass },
        },
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("resetForgottenPassword", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to reset password",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getUserById: async (id: number): Promise<UserResponse> => {
    try {
      const response = await api.get(
        `/api/UserManagement/getUserByUsrID?id=${id}`,
      );
      console.log(
        "[authAPI.getUserById] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("getUserById", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Failed to fetch user");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getShops: async (
    mallID: number,
  ): Promise<{ dto: Shop; imageBase64?: string }[]> => {
    try {
      const response = await api.get(`/api/Shop/GetShopsByMallID?id=${mallID}`);
      console.log(
        "[authAPI.getShops] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data.map((s: any) => ({
        dto: {
          id: s.dto.shopId || s.dto.id,
          shopName: s.dto.shopName,
          shopType: s.dto.shopType,
          mangrID: s.dto.mangrID || 0,
          mallID,
          managerName: s.dto.managerName || "",
          shopImage: s.dto.shopImage,
        },
        imageBase64: s.imageBase64,
      }));
    } catch (error: unknown) {
      logApiError("getShops", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Failed to fetch shops");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  addShop: async (shop: {
    ShopName: string;
    ShopType: string;
    MangrID: number;
    MallID: number;
    image?: File;
  }): Promise<AuthResponse> => {
    try {
      const formData = new FormData();
      formData.append("ShopName", shop.ShopName);
      formData.append("ShopType", shop.ShopType);
      formData.append("MangrID", shop.MangrID.toString());
      formData.append("MallID", shop.MallID.toString());
      if (shop.image) {
        formData.append("image", shop.image);
      }

      const response = await api.post("/api/Shop/AddShop", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      console.log(
        "[authAPI.addShop] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode,
        message: response.data.message,
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("addShop", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(error.response.data.message || "Failed to add shop");
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getMallIdByManagerId: async (roleID: number): Promise<{ mallID: number }> => {
    try {
      const response = await api.get(`/api/Mall/GetMallidByMngrID/${roleID}`);
      console.log(
        "[authAPI.getMallIdByManagerId] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return { mallID: response.data };
    } catch (error: unknown) {
      logApiError("getMallIdByManagerId", error);
      if (error instanceof AxiosError && error.response) {
        console.error(
          "[authAPI.getMallIdByManagerId] Data:",
          JSON.stringify(error.response.data, null, 2),
        );
        throw new Error(
          error.response.data.message || "Failed to fetch mall ID",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getMallById: async (
    id: number,
  ): Promise<{ dto: Mall; imageBase64?: string }> => {
    try {
      const response = await api.get(`/api/Mall/GetMallByID/${id}`);
      console.log(
        "[authAPI.getMallById] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("getMallById", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch mall details",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getMalls: async (): Promise<Mall[]> => {
    try {
      const response = await api.get("/api/Mall/GetMalls");
      console.log(
        "[authAPI.getMalls] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return (response.data as any[]).map((m) => ({
        mallID: m.dto.mallID,
        mallName: m.dto.mallName,
        mallAddr: m.dto.mallAddr,
        mallContacts: m.dto.mallContacts,
        mallImage: m.dto.mallImage,
        imageBase64: m.image,
      }));
    } catch (error: unknown) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        return [];
      }
      throw new Error(extractErrorMessage(error, "Failed to fetch malls"));
    }
  },

  getShopManagers: async (
    mallID: number,
  ): Promise<
    {
      userID: number;
      roleID: number;
      uName: string;
      uSurname: string;
      uGender: string;
      uPhone: string;
      uEmail: string;
      uType: string;
    }[]
  > => {
    try {
      const response = await api.get(
        `/api/UserManagement/GetShopManagers?mallID=${mallID}`,
      );
      console.log(
        "[authAPI.getShopManagers] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data.map((m: any) => ({
        userID: m.userID,
        roleID: m.roleID,
        uName: m.user.uName,
        uSurname: m.user.uSurname,
        uGender: m.user.uGender,
        uPhone: m.user.uPhone,
        uEmail: m.user.uEmail,
        uType: m.user.uType,
      }));
    } catch (error: unknown) {
      logApiError("getShopManagers", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch shop managers",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getShopByMngrID: async (roleID: number): Promise<number> => {
    try {
      const response = await api.get(`/api/Shop/GetShopByMngrID/${roleID}`);
      console.log(
        "[authAPI.getShopByMngrID] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("getShopByMngrID", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch shop ID",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getBranchesByRShopID: async (rShopId: number): Promise<BranchShop[]> => {
    try {
      const response = await api.get("/api/Shop/GetBranchesByRShopID", {
        params: { id: rShopId },
      });
      console.log(
        "[authAPI.getBranchesByRShopID] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return (response.data as any[]).map((b) => ({
        id: b.dto.shopId,
        shopName: b.dto.shopName,
        email: b.dto.email,
        tellphone: b.dto.tellphone,
        regStatus: b.dto.regStatus,
        active: b.dto.active === 1,
        mallId: b.dto.mallID,
        mallName: b.dto.mallName,
        imageBase64: b.image,
      }));
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to fetch branches"));
    }
  },

  activateBranch: async (branchId: number): Promise<AuthResponse> => {
    try {
      const response = await api.put(`/api/Shop/ActivateBranch/${branchId}`);
      console.log(
        "[authAPI.activateBranch] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to activate branch"));
    }
  },

  deactivateBranch: async (branchId: number): Promise<AuthResponse> => {
    try {
      const response = await api.put(`/api/Shop/DeactivateBranch/${branchId}`);
      console.log(
        "[authAPI.deactivateBranch] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to deactivate branch"),
      );
    }
  },

  editBranch: async (
    branchId: number,
    formData: FormData,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        `/api/Shop/EditBranch/${branchId}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.editBranch] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to update branch"));
    }
  },

  registerBranch: async (formData: FormData): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Authentication/RegisterBranchShop",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.registerBranch] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to register branch"));
    }
  },

  getRetailShopById: async (id: number): Promise<RetailShopProfile> => {
    try {
      const response = await api.get("/api/Shop/GetRetailShopById", {
        params: { id },
      });
      console.log(
        "[authAPI.getRetailShopById] Response:",
        JSON.stringify(response.data, null, 2),
      );
      const dto = response.data.dto;
      return {
        rShopId: dto.rShop_ID ?? dto.rshopId ?? id,
        shopName: dto.shopName || "",
        username: dto.username || "",
        email: dto.email || "",
        tellphone: dto.tellphone || "",
        shopType: dto.shopType || "",
        imageBase64: response.data.image,
      };
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch shop profile"),
      );
    }
  },

  getShopByID: async (
    id: number,
  ): Promise<{ dto: Shop; imageBase64?: string }> => {
    try {
      const response = await api.get(`/api/Shop/GetShopByID/${id}`);
      console.log(
        "[authAPI.getShopByID] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        dto: {
          id: response.data.dto.shopId || response.data.dto.id,
          shopName: response.data.dto.shopName,
          shopType: response.data.dto.shopType,
          mangrID: response.data.dto.mangrID || 0,
          mallID: response.data.dto.mallID,
          managerName: response.data.dto.managerName || "",
          shopImage: response.data.dto.shopImage,
        },
        imageBase64: response.data.imageBase64,
      };
    } catch (error: unknown) {
      logApiError("getShopByID", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch shop details",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getPackagers: async (
    shopID: number,
  ): Promise<
    {
      roleID: number;
      user: {
        userID: number;
        uName: string;
        uSurname: string;
        uGender: string;
        uPhone: string;
        uEmail: string;
        uType: string;
      };
    }[]
  > => {
    try {
      const response = await api.get(
        `/api/UserManagement/GetPackagers?shopID=${shopID}`,
      );
      console.log(
        "[authAPI.getPackagers] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data;
    } catch (error: unknown) {
      logApiError("getPackagers", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch packagers",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  getProducts: async (shopID: number): Promise<Product[]> => {
    try {
      const response = await api.get(
        `/api/Products/GetProductsByShopID/${shopID}`,
      );
      console.log(
        "[authAPI.getProducts] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data.map((p: any) => ({
        id: p.dto.prod_ID,
        prod_Name: p.dto.prod_Name,
        prod_Desc: p.dto.prod_Desc,
        prod_Categ:
          p.dto.prod_Categ === "Health & Pharmarcy"
            ? "Health & Pharmacy"
            : p.dto.prod_Categ, // Fix typo
        prod_Subcateg: p.dto.prod_Subcateg,
        price: p.dto.price,
        prod_Weight: p.dto.prod_Weight,
        quantity: p.dto.quantity,
        shopId: shopID, // Derive from input parameter
        imageUrl: p.imageBase64
          ? `data:image/jpeg;base64,${p.imageBase64}`
          : p.dto.prod_Image,
        onSaleOffer: p.dto.onSaleOffer || undefined,
        type:
          p.dto.prod_Categ === "Health & Pharmarcy"
            ? "Pharmacy"
            : p.dto.prod_Categ || "General",
        variants: p.dto.variants || undefined,
      }));
    } catch (error: unknown) {
      console.error("[authAPI.getProducts] Error:", {
        message: error instanceof Error ? error.message : "Unknown error",
        code: error instanceof AxiosError ? error.code : undefined,
        response:
          error instanceof AxiosError && error.response
            ? {
                status: error.response.status,
                data: error.response.data,
              }
            : undefined,
      });
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to fetch products",
        );
      }
      throw new Error(
        error instanceof Error ? error.message : "An unexpected error occurred",
      );
    }
  },

  getRProductsByRShopID: async (rShopID: number): Promise<RetailProduct[]> => {
    try {
      const response = await api.get(
        `/api/Products/GetRProductsByRShopID/${rShopID}`,
      );
      console.log(
        "[authAPI.getRProductsByRShopID] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data.map((p: any) => ({
        id: p.dto.rProd_ID,
        prod_Name: p.dto.prod_Name,
        prod_Desc: p.dto.prod_Desc,
        prod_Categ:
          p.dto.prod_Categ === "Health & Pharmarcy"
            ? "Health & Pharmacy"
            : p.dto.prod_Categ, // Fix typo
        prod_Subcateg: p.dto.prod_Subcateg,
        price: p.dto.price,
        prod_Weight: p.dto.prod_Weight,
        hasVariant: p.dto.hasVariant ?? false,
        discPerc: p.dto.discPerc ?? undefined,
        discAmount: p.dto.discAmount ?? undefined,
        shopId: rShopID,
        imageUrl: p.image
          ? `data:image/jpeg;base64,${p.image}`
          : p.dto.prod_Image,
        variants: Array.isArray(p.dto.variants)
          ? p.dto.variants.map((v: any) => ({
              id: v.id ?? undefined,
              colorName: v.colorName,
              colorPicture: v.colorPicture
                ? `data:image/jpeg;base64,${v.colorPicture}`
                : undefined,
              sizes: Array.isArray(v.sizes) ? v.sizes : [],
            }))
          : undefined,
      }));
    } catch (error: unknown) {
      console.error("[authAPI.getRProductsByRShopID] Error:", {
        message: error instanceof Error ? error.message : "Unknown error",
        code: error instanceof AxiosError ? error.code : undefined,
        response:
          error instanceof AxiosError && error.response
            ? {
                status: error.response.status,
                data: error.response.data,
              }
            : undefined,
      });
      throw new Error(extractErrorMessage(error, "Failed to fetch products"));
    }
  },

  getCategoriesWithSubs: async (): Promise<CategoryWithSubs[]> => {
    try {
      const response = await api.get("/api/Products/GetAllCatandSubs");
      console.log(
        "[authAPI.getCategoriesWithSubs] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return response.data.map((c: any) => ({
        id: c.id,
        catName: c.catName,
        subs: Array.isArray(c.subs)
          ? c.subs.map((s: any) => ({
              catId: s.catId,
              subcatName: s.subcatName,
            }))
          : [],
      }));
    } catch (error: unknown) {
      logApiError("getCategoriesWithSubs", error);
      throw new Error(extractErrorMessage(error, "Failed to fetch categories"));
    }
  },

  addCategory: async (categoryName: string): Promise<AuthResponse> => {
    try {
      const response = await api.post("/api/Products/AddCategory", null, {
        params: { categ: categoryName },
      });
      return {
        statusCode: response.data?.statusCode || 200,
        message: response.data?.message || "Category added successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("addCategory", error);
      throw new Error(extractErrorMessage(error, "Failed to add category"));
    }
  },

  addSubCategory: async (
    subcategoryName: string,
    categoryId: number,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post("/api/Products/AddSubCategory", null, {
        params: { subCateg: subcategoryName, catID: categoryId },
      });
      return {
        statusCode: response.data?.statusCode || 200,
        message: response.data?.message || "Sub-category added successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("addSubCategory", error);
      throw new Error(
        extractErrorMessage(error, "Failed to add sub-category"),
      );
    }
  },

  uploadRProduct: async (formData: FormData): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Products/UploadRProductInfo",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.uploadRProduct] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode || 200,
        message: response.data.message || "Product uploaded successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("uploadRProduct", error);
      throw new Error(extractErrorMessage(error, "Failed to upload product"));
    }
  },

  deleteRProduct: async (id: number): Promise<AuthResponse> => {
    try {
      const response = await api.delete(`/api/Products/DeleteRProduct/${id}`);
      console.log(
        "[authAPI.deleteRProduct] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode || 200,
        message: response.data.message || "Product deleted successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("deleteRProduct", error);
      throw new Error(extractErrorMessage(error, "Failed to delete product"));
    }
  },

  editRProduct: async (
    id: number,
    formData: FormData,
  ): Promise<AuthResponse> => {
    try {
      const response = await api.put(
        `/api/Products/UpdateRProductInfo/${id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.editRProduct] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode || 200,
        message: response.data.message || "Product updated successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("editRProduct", error);
      throw new Error(extractErrorMessage(error, "Failed to update product"));
    }
  },

  uploadProduct: async (formData: FormData): Promise<AuthResponse> => {
    try {
      const response = await api.post(
        "/api/Products/UploadProductInfo",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      console.log(
        "[authAPI.uploadProduct] Response:",
        JSON.stringify(response.data, null, 2),
      );
      return {
        statusCode: response.data.statusCode || 200,
        message: response.data.message || "Product uploaded successfully",
        data: response.data,
      };
    } catch (error: unknown) {
      logApiError("uploadProduct", error);
      if (error instanceof AxiosError && error.response) {
        throw new Error(
          error.response.data.message || "Failed to upload product",
        );
      }
      throw new Error("An unexpected error occurred");
    }
  },

  // ---------------- Dashboard ----------------

  getDashboardSummary: async (shopId: number): Promise<DashboardSummary> => {
    try {
      const response = await api.get(`/api/dashboard/summary/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch dashboard summary"),
      );
    }
  },

  getWeeklySales: async (shopId: number): Promise<SalesTrend[]> => {
    try {
      const response = await api.get(`/api/dashboard/weekly-sales/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch weekly sales"),
      );
    }
  },

  getDashboardTopProducts: async (shopId: number): Promise<TopProduct[]> => {
    try {
      const response = await api.get(`/api/dashboard/top-products/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch top products"),
      );
    }
  },

  getRecentOrders: async (shopId: number): Promise<RecentOrder[]> => {
    try {
      const response = await api.get(`/api/dashboard/recent-orders/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch recent orders"),
      );
    }
  },

  getDashboardAlerts: async (shopId: number): Promise<DashboardAlerts> => {
    try {
      const response = await api.get(`/api/dashboard/alerts/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(extractErrorMessage(error, "Failed to fetch alerts"));
    }
  },

  // ---------------- Reports: Sales ----------------

  getSalesSummary: async (
    shopId: number,
    range: ReportRange = "thisMonth",
  ): Promise<SalesSummary> => {
    try {
      const response = await api.get(`/api/reports/sales/summary/${shopId}`, {
        params: { range },
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch sales summary"),
      );
    }
  },

  getRevenueTrend: async (
    shopId: number,
    range: ReportRange = "thisMonth",
  ): Promise<RevenueTrend[]> => {
    try {
      const response = await api.get(`/api/reports/sales/trend/${shopId}`, {
        params: { range },
      });
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch revenue trend"),
      );
    }
  },

  getTopProductsByRevenue: async (
    shopId: number,
    range: ReportRange = "thisMonth",
  ): Promise<TopProduct[]> => {
    try {
      const response = await api.get(
        `/api/reports/sales/top-products/${shopId}`,
        { params: { range } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch top products by revenue"),
      );
    }
  },

  getBestSellers: async (
    shopId: number,
    range: ReportRange = "thisMonth",
  ): Promise<BestSeller[]> => {
    try {
      const response = await api.get(
        `/api/reports/sales/best-sellers/${shopId}`,
        { params: { range } },
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch best sellers"),
      );
    }
  },

  // ---------------- Reports: Inventory ----------------

  getInventorySummary: async (shopId: number): Promise<InventorySummary> => {
    try {
      const response = await api.get(
        `/api/reports/inventory/summary/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch inventory summary"),
      );
    }
  },

  getStockDistribution: async (shopId: number): Promise<StockDistribution> => {
    try {
      const response = await api.get(
        `/api/reports/inventory/distribution/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch stock distribution"),
      );
    }
  },

  getStockHistory: async (shopId: number): Promise<StockHistory[]> => {
    try {
      const response = await api.get(
        `/api/reports/inventory/history/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch stock history"),
      );
    }
  },

  // ---------------- Reports: Customers ----------------

  getCustomerSummary: async (shopId: number): Promise<CustomerSummary> => {
    try {
      const response = await api.get(
        `/api/reports/customers/summary/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch customer summary"),
      );
    }
  },

  getCustomerAcquisitionTrend: async (
    shopId: number,
  ): Promise<CustomerAcquisition[]> => {
    try {
      const response = await api.get(
        `/api/reports/customers/acquisition/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(
          error,
          "Failed to fetch customer acquisition trend",
        ),
      );
    }
  },

  getTopCustomers: async (shopId: number): Promise<TopCustomer[]> => {
    try {
      const response = await api.get(`/api/reports/customers/top/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch top customers"),
      );
    }
  },

  // ---------------- Reports: Orders ----------------

  getOrderSummary: async (shopId: number): Promise<OrderSummary> => {
    try {
      const response = await api.get(`/api/reports/orders/summary/${shopId}`);
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch order summary"),
      );
    }
  },

  getOrderStatusBreakdown: async (
    shopId: number,
  ): Promise<OrderStatusBreakdown> => {
    try {
      const response = await api.get(
        `/api/reports/orders/status-breakdown/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch order status breakdown"),
      );
    }
  },

  getFulfillmentTime: async (shopId: number): Promise<FulfillmentTime[]> => {
    try {
      const response = await api.get(
        `/api/reports/orders/fulfillment-time/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch fulfillment time"),
      );
    }
  },

  // ---------------- Reports: Financial ----------------

  getFinancialSummary: async (shopId: number): Promise<FinancialSummary> => {
    try {
      const response = await api.get(
        `/api/reports/financial/summary/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch financial summary"),
      );
    }
  },

  getRevenueVsExpenses: async (shopId: number): Promise<RevenueExpense[]> => {
    try {
      const response = await api.get(
        `/api/reports/financial/revenue-expenses/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch revenue vs expenses"),
      );
    }
  },

  getPaymentMethodBreakdown: async (
    shopId: number,
  ): Promise<PaymentMethodBreakdown[]> => {
    try {
      const response = await api.get(
        `/api/reports/financial/payment-methods/${shopId}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        extractErrorMessage(error, "Failed to fetch payment method breakdown"),
      );
    }
  },
};
