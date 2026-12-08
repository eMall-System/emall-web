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
  infoRequest: InfoRequest | null;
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
  infoRequest: InfoRequest | null;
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

// Details an admin can ask an applicant to correct through the emailed update link.
// Email is deliberately not one of them (approval credentials are sent to it).
export type RegistrationField =
  | 'ShopName'
  | 'Tellphone'
  | 'ShopType'
  | 'HasBranches'
  | 'Image'
  | 'Document';

export const REGISTRATION_FIELDS: Record<ShopKind, { field: RegistrationField; label: string }[]> = {
  retail: [
    { field: 'ShopName', label: 'Shop name' },
    { field: 'Tellphone', label: 'Phone number' },
    { field: 'ShopType', label: 'Shop type' },
    { field: 'HasBranches', label: 'Has branches' },
    { field: 'Image', label: 'Shop image' },
    { field: 'Document', label: 'CIPC document' },
  ],
  branch: [
    { field: 'ShopName', label: 'Shop name' },
    { field: 'Tellphone', label: 'Phone number' },
    { field: 'Image', label: 'Shop image' },
    { field: 'Document', label: 'Lease agreement' },
  ],
};

// The latest "request more info" on a pending registration:
// awaiting = link sent, applicant hasn't responded; updated = applicant submitted changes;
// expired = link ran out unused.
export interface InfoRequest {
  status: 'awaiting' | 'updated' | 'expired';
  requestedAt: string;
  updatedAt: string | null;
}
