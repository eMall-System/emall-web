// Shapes returned by emall-api (ASP.NET serialises properties as camelCase of the C# names,
// so `Order_ID` arrives as `order_ID`). Mirror backend DTO changes here by hand.

export type Role = "Branch Shop" | "Packager";

export interface ApiResponse {
  statusCode: number;
  message: string;
  token?: string;
  refreshToken?: string;
}

/** UserLogin response (Models/UserModel.cs UserDto). */
export interface UserLoginResponse extends ApiResponse {
  userID: number;
  uFullnames: string;
  uPhone: string;
  uEmail: string;
  uType: string;
  packager?: { pacID: number; username: string; shopId: number } | null;
}

/** VerifyRetailBranchOtp response (Models/ApiResponse.cs RetailBranchLoginResponse). */
export interface BranchLoginResponse extends ApiResponse {
  rShop_ID?: number | null;
  shop_ID?: number | null;
  shopName: string;
  username: string;
  email: string;
  isTempPassword: boolean;
}

export interface ShopTime {
  id: number;
  weekday: string;
  /** "HH:mm:ss" */
  start: string;
  closing: string;
}

export interface ShopDto {
  shopId: number;
  shopName: string;
  shopImage: string;
  username: string;
  email: string;
  tellphone: string;
  shopType: string;
  regStatus: string;
  active: number;
  mallID: number;
  mallName: string;
  rShop_ID: number;
  retailShopName: string;
}

/** GetShopByID response (Models/ShopModel.cs ShopMdl). `dto` is null if the shop isn't approved+active. */
export interface ShopDetails {
  dto: ShopDto | null;
  times: ShopTime[];
  isOpen: boolean;
  image?: string | null;
}

export interface RetailVariant {
  id?: number | null;
  colorName: string;
  picname: string;
  rProd_ID: number;
  colorPicture?: string | null;
  sizes: string[];
}

export interface RetailProductDto {
  rProd_ID: number;
  prod_Image: string;
  prod_Name: string;
  prod_Desc: string;
  prod_Categ: string;
  prod_Subcateg: string;
  prod_Weight?: string | null;
  hasVariant: boolean;
  variants: RetailVariant[];
  price: number;
  discPerc?: number | null;
  discAmount?: number | null;
}

export interface RetailProduct {
  dto: RetailProductDto | null;
  image?: string | null;
}

export interface BranchVariant {
  id: number;
  size: string;
  quantity: number;
  rVarient?: RetailVariant | null;
}

export interface BranchProductDto {
  prod_ID: number;
  prod_Image: string;
  prod_Name: string;
  prod_Desc: string;
  prod_Categ: string;
  prod_Subcateg: string;
  prod_Weight?: string | null;
  hasVariant: boolean;
  variants: BranchVariant[];
  price: number;
  discPerc?: number | null;
  discAmount?: number | null;
  quantity: number;
  /** The retail catalogue product this listing stocks. */
  rProd_ID: number;
}

export interface BranchProduct {
  dto: BranchProductDto | null;
  image?: string | null;
}

/** Body of AddBProduct / UpdateBProductInfo (sent as multipart form fields). */
export interface BranchProductInput {
  rProdId: number;
  shopId: number;
  price: number | null;
  discPerc: number | null;
  discAmount: number | null;
  quantity: number;
  /** Variant stock rows: `colorId` is the retail variant (colour) id. `id` only when editing. */
  variants: { id?: number; size: string; colorId: number; quantity: number }[];
}

export interface CartLine {
  cartID: number;
  product: BranchProduct | null;
  /** The variant the customer actually ordered (size + colour), if any. */
  variants?: BranchVariant | null;
  quantity: number;
  /** Ticked off by the packager. */
  isPackaged?: boolean;
}

export interface Packager {
  /** PacID */
  roleID: number;
  user: { uFullnames: string; uPhone: string; uEmail: string; uType: string; accountCreated?: string } | null;
  /** eP… login name */
  username?: string;
  active?: boolean;
}

export interface NewPackager {
  fullnames: string;
  phone: string;
  email: string;
  password: string;
}

export type PackagingStatus = "Not Started" | "Started" | "Packaging Complete" | string;

export interface Order {
  order_ID: number;
  order_Type: string;
  order_Date: string;
  order_Price: number;
  order_Status: string;
  packaging_Status: PackagingStatus;
  pacID?: number | null;
  isPaid: boolean;
  carts: CartLine[];
}
