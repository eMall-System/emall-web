"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CheckCircle2, AlertTriangle, Store, Phone, Tag } from "lucide-react";
import { authAPI } from "@/lib/api";
import { RegistrationUpdateDetails } from "@/lib/authTypes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Stage =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "form"; details: RegistrationUpdateDetails }
  | { kind: "done"; message: string };

function formatExpiry(iso: string): string {
  // The API returns UTC without a "Z"; add it so the browser converts to local time.
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return date.toLocaleString("en-ZA", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Opened from the "More Information Required" email. The token is in the URL fragment
// (#token=...), which browsers never send to a server, and is posted in the request body.
export default function RegistrationUpdatePage() {
  const [token, setToken] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "loading" });
  const [submitting, setSubmitting] = useState(false);

  const [shopName, setShopName] = useState("");
  const [tellphone, setTellphone] = useState("");
  const [shopType, setShopType] = useState("");
  const [hasBranches, setHasBranches] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [document, setDocument] = useState<File | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!t) {
      setStage({
        kind: "error",
        message:
          "This link is incomplete. Please open the link from your eMall email again, or copy the whole link into your browser.",
      });
      return;
    }
    setToken(t);
    authAPI
      .getRegistrationUpdate(t)
      .then((details) => {
        setShopName(details.shopName);
        setTellphone(details.tellphone);
        setShopType(details.shopType ?? "");
        setHasBranches(!!details.hasBranches);
        setStage({ kind: "form", details });
      })
      .catch((e: Error) => setStage({ kind: "error", message: e.message }));
  }, []);

  if (stage.kind !== "form") {
    return (
      <Shell>
        <Card className="backdrop-blur-md bg-white/90 shadow-xl border-none">
          <CardContent className="pt-6 text-center space-y-4">
            {stage.kind === "loading" ? (
              <>
                <div className="animate-spin h-8 w-8 border-4 border-green-600 border-t-transparent rounded-full mx-auto" />
                <p className="text-gray-600">Loading your registration...</p>
              </>
            ) : stage.kind === "done" ? (
              <>
                <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto" />
                <h1 className="text-xl font-semibold text-gray-900">Changes received</h1>
                <p className="text-gray-600">{stage.message}</p>
                <p className="text-sm text-gray-500">
                  We&apos;ve emailed you a confirmation. You can close this page.
                </p>
              </>
            ) : (
              <>
                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto" />
                <h1 className="text-xl font-semibold text-gray-900">This link can&apos;t be used</h1>
                <p className="text-gray-600">{stage.message}</p>
                <Link href="/login" className="inline-block text-sm text-green-600 hover:text-green-700 hover:underline">
                  Go to eMall login
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      </Shell>
    );
  }

  const { details } = stage;
  const wants = (field: RegistrationUpdateDetails["fields"][number]) => details.fields.includes(field);
  const docLabel = details.documentType === "CIPC" ? "CIPC document" : "Lease agreement";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (wants("ShopName") && shopName.trim().length < 2) {
      toast.error("Please enter your shop name.");
      return;
    }
    if (wants("Tellphone") && !/^\d{10}$/.test(tellphone.trim())) {
      toast.error("Please enter a 10-digit phone number, e.g. 0821234567.");
      return;
    }
    if (wants("ShopType") && !shopType.trim()) {
      toast.error("Please enter your business type.");
      return;
    }
    if (wants("Image") && !image) {
      toast.error("Please choose a new shop image.");
      return;
    }
    if (wants("Document") && !document) {
      toast.error(`Please choose your ${docLabel.toLowerCase()}.`);
      return;
    }

    // Only the requested fields: the API rejects anything else.
    const formData = new FormData();
    formData.append("Token", token!);
    if (wants("ShopName")) formData.append("ShopName", shopName.trim());
    if (wants("Tellphone")) formData.append("Tellphone", tellphone.trim());
    if (wants("ShopType")) formData.append("ShopType", shopType.trim());
    if (wants("HasBranches")) formData.append("HasBranches", String(hasBranches));
    if (wants("Image") && image) formData.append("image", image);
    if (wants("Document") && document) formData.append("document", document);

    setSubmitting(true);
    try {
      const response = await authAPI.submitRegistrationUpdate(formData);
      setStage({ kind: "done", message: response.message });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to submit your changes.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Shell>
      <Card className="backdrop-blur-md bg-white/90 shadow-xl border-none">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Update Your Registration</CardTitle>
          <CardDescription>
            {details.shopName} ({details.kind === "retail" ? "retail shop" : "branch"})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
            <p className="font-medium mb-1">Message from eMall</p>
            <p className="whitespace-pre-line">{details.message}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {wants("ShopName") && (
              <div>
                <Label htmlFor="shopName">{details.kind === "retail" ? "Retail Name" : "Branch Name"}</Label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="shopName"
                    className="pl-10"
                    value={shopName}
                    maxLength={100}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                </div>
              </div>
            )}

            {wants("Tellphone") && (
              <div>
                <Label htmlFor="tellphone">Telephone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="tellphone"
                    inputMode="tel"
                    className="pl-10"
                    placeholder="0821234567"
                    value={tellphone}
                    maxLength={10}
                    onChange={(e) => setTellphone(e.target.value)}
                  />
                </div>
              </div>
            )}

            {wants("ShopType") && (
              <div>
                <Label htmlFor="shopType">Business Type</Label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="shopType"
                    className="pl-10"
                    placeholder="e.g. Grocery, Electronics"
                    value={shopType}
                    maxLength={100}
                    onChange={(e) => setShopType(e.target.value)}
                  />
                </div>
              </div>
            )}

            {wants("HasBranches") && (
              <div className="flex items-center gap-2">
                <input
                  id="hasBranches"
                  type="checkbox"
                  checked={hasBranches}
                  onChange={(e) => setHasBranches(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-600"
                />
                <Label htmlFor="hasBranches" className="cursor-pointer">
                  Does your business have branches?
                </Label>
              </div>
            )}

            {wants("Image") && (
              <div>
                <Label htmlFor="shopImage">New Shop Image</Label>
                <Input
                  id="shopImage"
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-gray-500 mt-1">JPG or PNG.</p>
              </div>
            )}

            {wants("Document") && (
              <div>
                <Label htmlFor="document">New {docLabel}</Label>
                <Input
                  id="document"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setDocument(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-gray-500 mt-1">PDF, JPG or PNG.</p>
              </div>
            )}

            <p className="text-xs text-gray-500">
              This link can be used once and expires on {formatExpiry(details.expiresAt)}. To change your email
              address, please contact eMall support.
            </p>

            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {children}
      </motion.div>
    </div>
  );
}
