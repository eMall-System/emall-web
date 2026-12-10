export interface AuthResponse {
  statusCode: number;
  message: string;
  token?: string;
  data?: any;
}

export interface AdminLoginResponse {
  statusCode: number;
  message: string;
  token?: string;
  adminID?: number;
  username?: string;
  email?: string;
  isTempPassword?: boolean;
}

export interface PendingRetailShop {
  id: number;
  shopName: string;
  username: string;
  email: string;
  tellphone: string;
  shopType: string;
  hasBranches: boolean;
  regStatus: string;
  imageBase64?: string;
}

export interface PendingBranchShop {
  id: number;
  shopName: string;
  username: string;
  email: string;
  tellphone: string;
  regStatus: string;
  mallName: string;
  retailShopId: number;
  retailShopName: string;
  imageBase64?: string;
}

export interface MallRecord {
  id: number;
  name: string;
  address: string;
  contacts: string;
  email: string;
  link: string;
  imageBase64: string | null;
  shopCount: number;
}

export interface MallShopRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  shopType: string;
  retailShopId: number | null;
  retailShopName: string;
  mallId: number | null;
  mallName: string;
  imageBase64: string | null;
}

export interface RetailShopRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  shopType: string;
}

// A document uploaded at registration (CIPC / Lease Agreement) or by a deliverer
// (ID / Licence / Ownership). content is base64, or null if the file is missing.
export interface UploadedDocument {
  docId: number;
  docType: string;
  fileName: string;
  contentType: string;
  content: string | null;
}

export type ShopKind = 'retail' | 'branch';
