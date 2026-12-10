import type { Metadata } from "next";
import { BottomNav } from "@/components/BottomNav/BottomNav";
import { HomeScreen } from "@/features/owner/home/HomeScreen";

export const metadata: Metadata = { title: "사장님 홈" };

export default function OwnerHomePage() {
  return (
    <>
      <HomeScreen />
      <BottomNav current="home" />
    </>
  );
}
