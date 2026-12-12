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
  isSuperAdmin?: boolean;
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

// An admin account, as the super admin sees it in the Admins tab.
export interface AdminAccount {
  adminID: number;
  username: string;
  email: string;
  active: boolean;
  isSuperAdmin: boolean;
  isTempPassword: boolean; // true until they replace the emailed temporary password
  lastLoginAt: string | null;
  createdAt: string | null;
}

export type ActivityAction =
  | 'Approved'
  | 'Rejected'
  | 'RequestedInfo'
  | 'AdminAdded'
  | 'AdminDeactivated'
  | 'AdminReactivated'
  | 'AdminPasswordReset'
  | 'AdminSignedOut'
  | 'AdminEmailChanged'
  | 'UserDeactivated'
  | 'UserReactivated';

// One action taken in the Admin app (a registration decision or an admin-account change).
export interface ActivityEntry {
  id: number;
  createdAt: string;
  adminUsername: string;
  action: ActivityAction;
  targetType: 'RetailShop' | 'BranchShop' | 'Deliverer' | 'Customer' | 'Packager' | 'Admin';
  targetId: number;
  targetName: string;
  details: string | null;
}

export type DelivererStatus = 'pending' | 'approved' | 'rejected';
export type DelivererFilter = DelivererStatus | 'all';

// A deliverer's application as the Admin app lists it (GET /api/DelivererReview/Applications).
export interface DelivererApplication {
  deliverID: number;
  fullNames: string;
  email: string;
  phone: string;
  status: DelivererStatus;
  accountActive: boolean;
  vehicle: string | null;
  model: string | null;
  carRegistration: string | null;
  yearsOfExperience: number | null;
  accountCreated: string;
  docTypes: string[]; // e.g. "ID", "Licence", "Ownership", "Car Image"
  missingDocs: string[]; // required docs not uploaded yet; approval is refused while any are missing
}

export type AppUserType = 'Customer' | 'Deliverer' | 'Packager';
export type UserTypeFilter = 'all' | 'customer' | 'deliverer' | 'packager';
export type UserStatusFilter = 'all' | 'active' | 'deactivated';

// An app account as the Users tab lists it (GET /api/UserDirectory/Users).
export interface UserListItem {
  userID: number;
  fullNames: string;
  email: string;
  phone: string;
  type: AppUserType;
  active: boolean;
  accountCreated: string;
  delivererStatus: 'not-submitted' | DelivererStatus | null; // deliverers only
  branchName: string | null; // packagers only
  packagerUsername: string | null; // packagers only
}

export interface UserListPage {
  items: UserListItem[];
  total: number; // all matches, not just this page
}

// Platform-wide counts for the Dashboard tab (GET /api/AdminOverview/Summary). No money figures yet.
export interface AdminOverview {
  pendingRetailShops: number;
  pendingBranchShops: number;
  awaitingApplicant: number; // pending shops whose Request More Info link is still open
  pendingDeliverers: number;
  pendingDeliverersMissingDocs: number;
  malls: number;
  retailShops: number;
  branchShops: number;
  customers: number;
  newCustomersLast7Days: number;
  deliverers: number; // approved, active account
  deliverersAvailable: number;
  packagers: number;
  ordersToday: number; // since midnight SA time
  ordersLast7Days: number;
  ordersBeingPacked: number;
  ordersAwaitingCollection: number;
  generatedAt: string;
}

export type ReportPeriod = '7d' | '30d' | '90d' | '12m';

export interface SalesRanking {
  id: number;
  name: string;
  mallName: string | null; // shops only
  orders: number;
  value: number;
}

// Platform reports (GET /api/AdminReports/Summary). Sales count PayFast-confirmed paid orders only.
export interface AdminReport {
  period: ReportPeriod;
  from: string;
  to: string;
  bucket: 'day' | 'week' | 'month';
  sales: {
    paidOrders: number;
    paidValue: number;
    averageOrderValue: number;
    series: { start: string; orders: number; value: number }[]; // start = SA date yyyy-MM-dd
  };
  topMalls: SalesRanking[];
  topShops: SalesRanking[];
  unpaid: { orders: number; value: number };
  growth: {
    newCustomers: number;
    approvedRetailShops: number; // from the decision history (since 9 Dec 2026)
    approvedBranchShops: number;
    approvedDeliverers: number;
  };
}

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
