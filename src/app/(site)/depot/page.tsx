import type { Metadata } from "next";
import Depot from "@/features/depot/Depot";

// A trial. Nothing links to it, and it is in neither the directory nor the sitemap.
export const metadata: Metadata = {
  title: "The parcel depot",
  description: "Store 100,000 parcels, open the doors and see which way of keeping them copes with the day.",
  robots: { index: false, follow: false },
};

export default function DepotPage() {
  return <div className="bk-wrap"><Depot /></div>;
}
