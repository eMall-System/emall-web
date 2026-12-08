"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Building2,
  ExternalLink,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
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
import type { MallRecord } from "@/lib/authTypes";
import { mallAPI } from "@/lib/api";

export default function ShopsMallsSection() {
  const [malls, setMalls] = useState<MallRecord[]>([]);
  const [isLoadingMalls, setIsLoadingMalls] = useState(true);
  const [mallLoadError, setMallLoadError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Shops &amp; Malls
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage the malls in your eMall directory.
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
          <Button onClick={() => setDialogOpen(true)} className="shrink-0">
            <Plus className="h-4 w-4" />
            Add mall
          </Button>
        </div>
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
        ) : (
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {malls.map((mall) => {
              const imageSrc = mall.imageBase64
                ? mall.imageBase64.startsWith("data:")
                  ? mall.imageBase64
                  : `data:image/png;base64,${mall.imageBase64}`
                : null;

              return (
                <Card
                  key={mall.id}
                  className="overflow-hidden border-gray-200 bg-white shadow-sm"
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
                        {mall.shopCount}{" "}
                        {mall.shopCount === 1 ? "shop" : "shops"}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                        <span>{mall.address || "Address not provided"}</span>
                      </p>
                      <a
                        href={`mailto:${mall.email}`}
                        className="flex items-center gap-2 hover:text-green-700"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="break-all">{mall.email}</span>
                      </a>
                      <a
                        href={`tel:${mall.contacts}`}
                        className="flex items-center gap-2 hover:text-green-700"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                        <span>{mall.contacts}</span>
                      </a>
                    </div>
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
                </Card>
              );
            })}
          </div>
        )}
      </Card>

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
