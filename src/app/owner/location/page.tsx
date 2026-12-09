import type { Metadata } from "next";
import { BottomNav } from "@/components/BottomNav/BottomNav";
import { LocationScreen } from "@/features/owner/location/LocationScreen";

export const metadata: Metadata = { title: "위치 정하기" };

export default function OwnerLocationPage() {
  return (
    <>
      <LocationScreen />
      <BottomNav current="location" />
    </>
  );
}
