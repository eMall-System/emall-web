"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  MallRecord,
  MallShopRecord,
  RetailShopRecord,
} from "@/lib/authTypes";
import { mallAPI, shopAPI } from "@/lib/api";

interface RetailDirectoryCard extends RetailShopRecord {
  branchCount: number;
  mallCount: number;
  mallIds: number[];
}

export default function ShopsMallsSection() {
  const [activeDirectory, setActiveDirectory] = useState<"malls" | "retailers">(
    "malls",
  );
  const [mallSearch, setMallSearch] = useState("");
  const [mallShopFilter, setMallShopFilter] = useState<
    "all" | "with-shops" | "without-shops"
  >("all");
  const [retailerSearch, setRetailerSearch] = useState("");
  const [retailerCategoryFilter, setRetailerCategoryFilter] = useState("all");
  const [retailerMallFilter, setRetailerMallFilter] = useState("all");
  const [malls, setMalls] = useState<MallRecord[]>([]);
  const [isLoadingMalls, setIsLoadingMalls] = useState(true);
  const [mallLoadError, setMallLoadError] = useState<string | null>(null);
  const [mallShopCounts, setMallShopCounts] = useState<Record<number, number>>(
    {},
  );
  const [branchMallLocations, setBranchMallLocations] = useState<
    Record<number, { mallId: number; mallName: string }>
  >({});
  const [retailDirectory, setRetailDirectory] = useState<RetailDirectoryCard[]>(
    [],
  );
  const [isLoadingRetailDirectory, setIsLoadingRetailDirectory] =
    useState(false);
  const [retailDirectoryError, setRetailDirectoryError] = useState<
    string | null
  >(null);
  const [retailDirectoryRetry, setRetailDirectoryRetry] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMall, setSelectedMall] = useState<MallRecord | null>(null);
  const [mallShops, setMallShops] = useState<MallShopRecord[]>([]);
  const [isLoadingMallShops, setIsLoadingMallShops] = useState(false);
  const [mallShopsError, setMallShopsError] = useState<string | null>(null);
  const [mallShopRetry, setMallShopRetry] = useState(0);
  const [selectedRetailShop, setSelectedRetailShop] =
    useState<RetailShopRecord | null>(null);
  const [retailBranches, setRetailBranches] = useState<MallShopRecord[]>([]);
  const [isLoadingRetailBranches, setIsLoadingRetailBranches] = useState(false);
  const [retailBranchesError, setRetailBranchesError] = useState<string | null>(
    null,
  );
  const [retailBranchesRetry, setRetailBranchesRetry] = useState(0);

  const fetchMalls = useCallback(async () => {
    setIsLoadingMalls(true);
    setMallLoadError(null);

    try {
      // setMalls(await mallAPI.getMalls());
      const response = await mallAPI.getMalls();
      console.log("Malls from API: ", response);
      setMalls(response);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to fetch malls.";
      console.error("[ShopsMallsSection] Failed to fetch malls:", error);
      setMallLoadError(message);
      toast.error(message);
    } finally {
      setIsLoadingMalls(false);
    }
  }, []);

  useEffect(() => {
    void fetchMalls();
  }, [fetchMalls]);

  useEffect(() => {
    if (malls.length === 0) {
      setRetailDirectory([]);
      setRetailDirectoryError(null);
      setMallShopCounts({});
      setBranchMallLocations({});
      setIsLoadingRetailDirectory(false);
      return;
    }

    let active = true;
    setRetailDirectoryError(null);
    setIsLoadingRetailDirectory(true);

    void Promise.all(
      malls.map((mall) => shopAPI.getShopsByMallId(mall.id, mall.name)),
    )
      .then(async (shopsByMall) => {
        const retailers = new Map<
          number,
          {
            id: number;
            name: string;
            branchIds: Set<number>;
            mallIds: Set<number>;
          }
        >();

        const countsByMallId: Record<number, number> = {};
        const locationsByBranchId: Record<
          number,
          { mallId: number; mallName: string }
        > = {};

        shopsByMall.forEach((shops, index) => {
          const mall = malls[index];
          countsByMallId[mall.id] = shops.length;

          for (const shop of shops) {
            locationsByBranchId[shop.id] = {
              mallId: mall.id,
              mallName: mall.name,
            };

            if (shop.retailShopId === null || !shop.retailShopName.trim()) {
              continue;
            }

            const retailer = retailers.get(shop.retailShopId) ?? {
              id: shop.retailShopId,
              name: shop.retailShopName,
              branchIds: new Set<number>(),
              mallIds: new Set<number>(),
            };
            retailer.branchIds.add(shop.id);
            retailer.mallIds.add(mall.id);
            retailers.set(shop.retailShopId, retailer);
          }
        });

        const retailerDetails = await Promise.all(
          Array.from(retailers.values()).map((retailer) =>
            shopAPI.getRetailShopById(retailer.id),
          ),
        );
        const retailerDetailsById = new Map(
          retailerDetails.map((retailer) => [retailer.id, retailer]),
        );

        if (active) {
          setMallShopCounts(countsByMallId);
          setBranchMallLocations(locationsByBranchId);
          setRetailDirectory(
            Array.from(retailers.values()).map((retailer) => {
              const details = retailerDetailsById.get(retailer.id);
              return {
                id: retailer.id,
                name: details?.name || retailer.name,
                email: details?.email || "",
                phone: details?.phone || "",
                shopType: details?.shopType || "",
                branchCount: retailer.branchIds.size,
                mallCount: retailer.mallIds.size,
                mallIds: Array.from(retailer.mallIds),
              };
            }),
          );
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch retail shops.";
        setRetailDirectoryError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setIsLoadingRetailDirectory(false);
      });

    return () => {
      active = false;
    };
  }, [malls, retailDirectoryRetry]);

  useEffect(() => {
    if (!selectedMall) return;

    let active = true;
    setMallShops([]);
    setMallShopsError(null);
    setIsLoadingMallShops(true);

    void shopAPI
      .getShopsByMallId(selectedMall.id, selectedMall.name)
      .then(async (shops) => {
        const retailerIds = Array.from(
          new Set(
            shops
              .filter(
                (shop) => !shop.shopType.trim() && shop.retailShopId !== null,
              )
                .map((shop) => shop.retailShopId)
                .filter((retailerId): retailerId is number => retailerId !== null),
          ),
        );
        const categoryEntries = await Promise.all(
          retailerIds.map(async (retailerId) => ({
            retailerId,
            category: (await shopAPI.getRetailShopById(retailerId)).shopType,
          })),
        );
        const categoriesByRetailerId = new Map(
          categoryEntries.map(({ retailerId, category }) => [
            retailerId,
            category,
          ]),
        );
        const shopsWithCategories = shops.map((shop) => ({
          ...shop,
          shopType:
            shop.shopType ||
            (shop.retailShopId !== null
              ? categoriesByRetailerId.get(shop.retailShopId)
              : undefined) ||
            "",
        }));

        if (!active) return;
        setMallShops(shopsWithCategories);
        setMallShopCounts((counts) => ({
          ...counts,
          [selectedMall.id]: shopsWithCategories.length,
        }));
        setBranchMallLocations((locations) => {
          const updated = { ...locations };
          for (const shop of shopsWithCategories) {
            updated[shop.id] = {
              mallId: selectedMall.id,
              mallName: selectedMall.name,
            };
          }
          return updated;
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch shops for this mall.";
        setMallShopsError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setIsLoadingMallShops(false);
      });

    return () => {
      active = false;
    };
  }, [selectedMall, mallShopRetry]);

  useEffect(() => {
    if (!selectedRetailShop) return;

    let active = true;
    setRetailBranches([]);
    setRetailBranchesError(null);
    setIsLoadingRetailBranches(true);

    void shopAPI
      .getBranchesByRetailShopId(selectedRetailShop.id)
      .then((branches) => {
        if (active) setRetailBranches(branches);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch branches for this shop.";
        setRetailBranchesError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setIsLoadingRetailBranches(false);
      });

    return () => {
      active = false;
    };
  }, [selectedRetailShop, retailBranchesRetry]);

  const getMallShopCount = (mall: MallRecord) =>
    mallShopCounts[mall.id] ?? mall.shopCount;

  const getBranchMallName = (branch: MallShopRecord) =>
    branch.mallName.trim() ||
    (branch.mallId !== null
      ? malls.find((mall) => mall.id === branch.mallId)?.name
      : undefined) ||
    branchMallLocations[branch.id]?.mallName ||
    "Mall not provided";

  const normalizedMallSearch = mallSearch.trim().toLowerCase();
  const filteredMalls = malls.filter((mall) => {
    const matchesSearch = [
      mall.name,
      mall.address,
      mall.email,
      mall.contacts,
    ].some((value) => value.toLowerCase().includes(normalizedMallSearch));
    const shopCount = getMallShopCount(mall);
    const matchesShopCount =
      mallShopFilter === "all" ||
      (mallShopFilter === "with-shops" && shopCount > 0) ||
      (mallShopFilter === "without-shops" && shopCount === 0);

    return matchesSearch && matchesShopCount;
  });

  const normalizedRetailerSearch = retailerSearch.trim().toLowerCase();
  const filteredRetailers = retailDirectory.filter((retailer) => {
    const matchesSearch = [
      retailer.name,
      retailer.email,
      retailer.phone,
      retailer.shopType,
    ].some((value) => value.toLowerCase().includes(normalizedRetailerSearch));
    const matchesCategory =
      retailerCategoryFilter === "all" ||
      retailer.shopType.trim() === retailerCategoryFilter;
    const matchesMall =
      retailerMallFilter === "all" ||
      retailer.mallIds.includes(Number(retailerMallFilter));

    return matchesSearch && matchesCategory && matchesMall;
  });
  const retailerCategories = Array.from(
    new Set(
      retailDirectory
        .map((retailer) => retailer.shopType.trim())
        .filter(Boolean),
    ),
  ).sort((first, second) => first.localeCompare(second));

  const handleAddMall = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsSubmitting(true);

    try {
      const formData = new FormData(form);
      const image = formData.get("image");
      if (image instanceof File && image.name === "") {
        formData.delete("image");
      }

      const response = await mallAPI.addMall(formData);
      if (response.statusCode !== 200) {
        toast.error(response.message || "Failed to add mall.");
        return;
      }

      toast.success(response.message || "Mall added successfully.");
      form.reset();
      setDialogOpen(false);
      await fetchMalls();
    } catch (error: unknown) {
      console.error("[ShopsMallsSection] Failed to add mall:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to add mall.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (selectedRetailShop) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Button
          variant="ghost"
          onClick={() => setSelectedRetailShop(null)}
          className="-ml-3 text-gray-600"
        >
          <ArrowLeft className="h-4 w-4" />
          {selectedMall
            ? `Back to ${selectedMall.name}`
            : "Back to shops & malls"}
        </Button>

        <div>
          <p className="text-sm font-medium text-green-700">Retailer</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            {selectedRetailShop.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Retailer stores and the malls where they are located.
          </p>
        </div>

        {isLoadingRetailBranches ? (
          <div
            className="rounded-xl border border-gray-200 bg-white py-12 text-center"
            role="status"
          >
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-green-700" />
            <p className="mt-3 text-sm text-gray-500">Loading branches…</p>
          </div>
        ) : retailBranchesError ? (
          <div
            className="rounded-xl border border-gray-200 bg-white py-10 text-center"
            role="alert"
          >
            <p className="text-sm text-red-700">{retailBranchesError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRetailBranchesRetry((retry) => retry + 1)}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        ) : retailBranches.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-10 text-center">
            <Building2 className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No retailer stores are listed for this retailer.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {retailBranches.map((branch) => (
              <Card
                key={branch.id}
                className="flex h-full flex-col overflow-hidden border-gray-200 bg-white shadow-sm"
              >
                <div className="flex h-24 items-center justify-between bg-green-50 px-5">
                  <span className="rounded-xl bg-white p-3 text-green-700 shadow-sm">
                    <Building2 className="h-5 w-5" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Mall
                    </p>
                    <p className="mt-1 flex items-center gap-2 font-medium text-gray-800">
                      <MapPin className="h-4 w-4 shrink-0 text-green-700" />
                      {getBranchMallName(branch)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Retailer
                    </p>
                    <p className="mt-1 font-medium text-gray-800">
                      {selectedRetailShop.name}
                    </p>
                  </div>
                  <div className="mt-auto rounded-lg border border-gray-100 bg-gray-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Retailer Store
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {branch.name}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (selectedMall) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Button
          variant="ghost"
          onClick={() => setSelectedMall(null)}
          className="-ml-3 text-gray-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to malls
        </Button>

        <div>
          <p className="text-sm font-medium text-green-700">Mall</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedMall.name}'s Available Shops
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800">
              <Store className="h-3.5 w-3.5" />
              {getMallShopCount(selectedMall)}{" "}
              {getMallShopCount(selectedMall) === 1 ? "shop" : "shops"}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Retailers and their retailer stores located in this mall.
          </p>
        </div>

        {isLoadingMallShops ? (
          <div
            className="rounded-xl border border-gray-200 bg-white py-12 text-center"
            role="status"
          >
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-green-700" />
            <p className="mt-3 text-sm text-gray-500">Loading shops…</p>
          </div>
        ) : mallShopsError ? (
          <div
            className="rounded-xl border border-gray-200 bg-white py-10 text-center"
            role="alert"
          >
            <p className="text-sm text-red-700">{mallShopsError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMallShopRetry((retry) => retry + 1)}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        ) : mallShops.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-10 text-center">
            <Store className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No retailer stores are listed for this mall yet.
            </p>
          </div>
        ) : (
          <Card className="overflow-hidden rounded-lg border bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Retailer store directory
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Retailer stores located at {selectedMall.name}.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800">
                {mallShops.length}{" "}
                {mallShops.length === 1
                  ? "retailer store"
                  : "retailer stores"}
              </span>
            </div>
            <Table aria-label={`Shops at ${selectedMall.name}`}>
              <TableHeader className="bg-gray-50">
                <TableRow className="hover:bg-gray-50">
                  <TableHead className="h-11 px-4 text-xs uppercase tracking-wide">
                    Retailer Store
                  </TableHead>
                  <TableHead className="h-11 px-4 text-xs uppercase tracking-wide">
                    Retailer
                  </TableHead>
                  <TableHead className="h-11 px-4 text-xs uppercase tracking-wide">
                    Retailer Category
                  </TableHead>
                  <TableHead className="h-11 px-4 text-xs uppercase tracking-wide">
                    Contacts
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mallShops.map((branch) => (
                  <TableRow key={branch.id} className="hover:bg-green-50/40">
                    <TableCell className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span className="rounded-lg bg-green-50 p-2 text-green-700">
                          <Store className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900">
                            {branch.name}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      <span className="font-medium text-gray-700">
                        {branch.retailShopName || "Not linked"}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      {branch.shopType ? (
                        <span className="inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800">
                          {branch.shopType}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">
                          Not provided
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      <div className="space-y-2">
                        {branch.email ? (
                          <a
                            href={`mailto:${branch.email}`}
                            className="flex items-center gap-2 break-all text-sm text-gray-600 hover:text-green-700"
                          >
                            <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                            {branch.email}
                          </a>
                        ) : (
                          <p className="flex items-center gap-2 text-sm text-gray-400">
                            <Mail className="h-4 w-4 shrink-0" />
                            Email not provided
                          </p>
                        )}
                        {branch.phone ? (
                          <a
                            href={`tel:${branch.phone}`}
                            className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700"
                          >
                            <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                            {branch.phone}
                          </a>
                        ) : (
                          <p className="flex items-center gap-2 text-sm text-gray-400">
                            <Phone className="h-4 w-4 shrink-0" />
                            Phone not provided
                          </p>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Shops &amp; Malls
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage the malls and retail shops in your eMall directory.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => void fetchMalls()}
            disabled={isLoadingMalls}
            aria-label="Refresh mall list"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingMalls ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          {activeDirectory === "malls" && (
            <Button onClick={() => setDialogOpen(true)} className="shrink-0">
              <Plus className="h-4 w-4" />
              Add mall
            </Button>
          )}
        </div>
      </div>

      <div
        className="inline-flex w-full rounded-lg border border-gray-200 bg-gray-100 p-1 sm:w-auto"
        role="group"
        aria-label="Choose directory"
      >
        <button
          type="button"
          onClick={() => setActiveDirectory("malls")}
          aria-pressed={activeDirectory === "malls"}
          className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2 sm:flex-none ${
            activeDirectory === "malls"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Malls
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            {malls.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveDirectory("retailers")}
          aria-pressed={activeDirectory === "retailers"}
          className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2 sm:flex-none ${
            activeDirectory === "retailers"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Store className="h-4 w-4" />
          Retailers
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            {retailDirectory.length}
          </span>
        </button>
      </div>

      {activeDirectory === "malls" ? (
      <section aria-label="Mall directory" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            value={mallSearch}
            onChange={(event) => setMallSearch(event.target.value)}
            placeholder="Search malls by name, address, email or phone"
            aria-label="Search malls"
            className="bg-white pl-9"
          />
        </div>
        <select
          value={mallShopFilter}
          onChange={(event) => {
            const value = event.target.value;
            setMallShopFilter(
              value === "with-shops" || value === "without-shops"
                ? value
                : "all",
            );
          }}
          aria-label="Filter malls by retailer stores"
          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <option value="all">All malls</option>
          <option value="with-shops">Malls with stores</option>
          <option value="without-shops">Malls without stores</option>
        </select>
      </div>

      <Card className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-gray-100 px-5 py-4">
          <div className="rounded-lg bg-green-50 p-2.5 text-green-700">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Mall directory</h2>
            <p className="mt-1 text-sm text-gray-500">
              Add mall contact details and a link for shoppers and retailers.
            </p>
          </div>
        </div>
        {isLoadingMalls ? (
          <div className="px-5 py-10 text-center" role="status">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-green-700" />
            <p className="mt-3 text-sm text-gray-500">Loading malls…</p>
          </div>
        ) : mallLoadError ? (
          <div className="px-5 py-10 text-center" role="alert">
            <p className="text-sm text-red-700">{mallLoadError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchMalls()}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        ) : malls.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Building2 className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No malls yet. Use “Add mall” to create the first one.
            </p>
          </div>
        ) : filteredMalls.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Search className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No malls match these filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMallSearch("");
                setMallShopFilter("all");
              }}
              className="mt-4"
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMalls.map((mall) => {
              const imageSrc = mall.imageBase64
                ? mall.imageBase64.startsWith("data:")
                  ? mall.imageBase64
                  : `data:image/png;base64,${mall.imageBase64}`
                : null;

              return (
                <Card
                  key={mall.id}
                  className="flex h-full flex-col overflow-hidden border-gray-200 bg-white shadow-sm"
                >
                  <div className="flex h-40 items-center justify-center bg-gray-50">
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={`${mall.name} mall`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Building2 className="h-10 w-10 text-gray-300" />
                    )}
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-gray-900">
                        {mall.name}
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800">
                        <Store className="h-3.5 w-3.5" />
                        {getMallShopCount(mall)}{" "}
                        {getMallShopCount(mall) === 1 ? "shop" : "shops"}
                      </span>
                    </div>
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                      <span>{mall.address || "Address not provided"}</span>
                    </p>
                    <a
                      href={`mailto:${mall.email}`}
                      className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="break-all">{mall.email}</span>
                    </a>
                    <a
                      href={`tel:${mall.contacts}`}
                      className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                      <span>{mall.contacts}</span>
                    </a>
                    {mall.link && (
                      <a
                        href={mall.link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:text-green-800"
                      >
                        Visit website
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="mt-auto px-4 pb-4">
                    <Button
                      type="button"
                      onClick={() => setSelectedMall(mall)}
                      className="w-full justify-between"
                    >
                      View shops
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Card>
      </section>
      ) : (
      <section aria-label="Retailer directory" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(160px,220px)_minmax(160px,220px)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            value={retailerSearch}
            onChange={(event) => setRetailerSearch(event.target.value)}
            placeholder="Search retailers by name or contact"
            aria-label="Search retailers"
            className="bg-white pl-9"
          />
        </div>
        <select
          value={retailerCategoryFilter}
          onChange={(event) => setRetailerCategoryFilter(event.target.value)}
          aria-label="Filter retailers by category"
          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <option value="all">All categories</option>
          {retailerCategories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          value={retailerMallFilter}
          onChange={(event) => setRetailerMallFilter(event.target.value)}
          aria-label="Filter retailers by mall"
          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <option value="all">All malls</option>
          {malls.map((mall) => (
            <option key={mall.id} value={mall.id}>
              {mall.name}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-gray-100 px-5 py-4">
          <div className="rounded-lg bg-green-50 p-2.5 text-green-700">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Retailers</h2>
            <p className="mt-1 text-sm text-gray-500">
              Browse retailers, their stores, and mall locations.
            </p>
          </div>
        </div>
        {isLoadingRetailDirectory ? (
          <div className="px-5 py-10 text-center" role="status">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-green-700" />
            <p className="mt-3 text-sm text-gray-500">Loading retail shops…</p>
          </div>
        ) : retailDirectoryError ? (
          <div className="px-5 py-10 text-center" role="alert">
            <p className="text-sm text-red-700">{retailDirectoryError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRetailDirectoryRetry((retry) => retry + 1)}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        ) : retailDirectory.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Store className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No retailers with mall stores were found.
            </p>
          </div>
        ) : filteredRetailers.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Search className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm text-gray-600">
              No retailers match these filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRetailerSearch("");
                setRetailerCategoryFilter("all");
                setRetailerMallFilter("all");
              }}
              className="mt-4"
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRetailers.map((retailShop) => (
              <Card
                key={retailShop.id}
                className="flex h-full flex-col overflow-hidden border-gray-200 bg-white shadow-sm"
              >
                <div className="flex h-40 items-center justify-center bg-green-50">
                  <Store className="h-12 w-12 text-green-700" />
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-green-700">
                      Retailer
                    </p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug text-gray-900">
                      {retailShop.name}
                    </h3>
                  </div>
                  <div className="space-y-2 border-t border-gray-100 pt-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Retailer Category
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {retailShop.shopType || "Not provided"}
                      </p>
                    </div>
                    {retailShop.email ? (
                      <a
                        href={`mailto:${retailShop.email}`}
                        className="flex items-center gap-2 break-all text-sm text-gray-600 hover:text-green-700"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                        {retailShop.email}
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-gray-400">
                        <Mail className="h-4 w-4 shrink-0" />
                        Email not provided
                      </p>
                    )}
                    {retailShop.phone ? (
                      <a
                        href={`tel:${retailShop.phone}`}
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                        {retailShop.phone}
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-gray-400">
                        <Phone className="h-4 w-4 shrink-0" />
                        Phone not provided
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Retailer Stores
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-gray-800">
                        <Building2 className="h-4 w-4 shrink-0 text-gray-400" />
                        {retailShop.branchCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Malls
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-gray-800">
                        <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                        {retailShop.mallCount}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-auto px-4 pb-4">
                  <Button
                    type="button"
                    onClick={() => setSelectedRetailShop(retailShop)}
                    className="w-full justify-between"
                  >
                    View retailer stores
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
      </section>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) setDialogOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-white">
          <DialogHeader>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
              <Building2 className="h-5 w-5" />
            </div>
            <DialogTitle className="text-gray-900">Add a mall</DialogTitle>
            <DialogDescription>
              Enter the mall’s details. They’ll be sent to the mall directory.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddMall} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="mall-name">Mall name</Label>
                <Input
                  id="mall-name"
                  name="MallName"
                  placeholder="e.g. Riverside Mall"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mall-address">Address</Label>
                <Input
                  id="mall-address"
                  name="MallAddr"
                  placeholder="Street address, city"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mall-contacts">Contact number</Label>
                <Input
                  id="mall-contacts"
                  name="MallContacts"
                  type="tel"
                  placeholder="e.g. +27 11 123 4567"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mall-email">Email address</Label>
                <Input
                  id="mall-email"
                  name="MallEmail"
                  type="email"
                  placeholder="info@mall.co.za"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="mall-link">Mall website</Label>
                <Input
                  id="mall-link"
                  name="MallLink"
                  type="url"
                  placeholder="https://www.mall.co.za"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="mall-image">
                  Mall image{" "}
                  <span className="font-normal text-gray-500">(optional)</span>
                </Label>
                <div className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 px-3 py-3 focus-within:border-green-600">
                  <ImagePlus className="h-5 w-5 shrink-0 text-gray-400" />
                  <Input
                    id="mall-image"
                    name="image"
                    type="file"
                    accept="image/*"
                    className="h-auto border-0 p-0 shadow-none file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-green-800 hover:file:bg-green-100"
                    disabled={isSubmitting}
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Choose an image file to represent the mall.
                </p>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding mall…" : "Add mall"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
