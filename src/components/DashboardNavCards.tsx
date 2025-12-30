// src->components->DashboardNavCards.tsx - "use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { logout } from "@/lib/auth/logout";

interface DashboardNavCardsProps {
  onClose?: () => void;
}

export function DashboardNavCards({ onClose }: DashboardNavCardsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logout(); 
      router.push("/login"); 
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLinkClick = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="w-56 h-full bg-white/90 backdrop-blur-md rounded-none lg:rounded-none border border-gray-200 shadow-lg p-2 sm:p-3 flex flex-col gap-2 sm:gap-3 overflow-y-auto lg:overflow-y-hidden">
      {/* Home / Brand Card */}
      <Link
        href="/dashboard"
        onClick={handleLinkClick}
        className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-slate-100 rounded-xl border-slate-500 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3"
      >
        <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-md">
          <Image src="/scanner.png" alt="Dashboard" width={24} height={24} className="w-6 h-6 sm:w-7 sm:h-7 brightness-0 invert" />
        </div>
        <div>
          <div className="text-slate-900 font-bold text-sm sm:text-base tracking-wide">
            QuickBite QR
          </div>
          <div className="text-slate-600 text-xs">Dashboard Home</div>
        </div>
      </Link>

      {/* Menus */}
      <Link
        href="/dashboard/menu"
        onClick={handleLinkClick}
        className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-slate-100 rounded-xl border-slate-500 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3"
      >
        <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-purple-600 to-purple-500 text-white shadow-md">
          <Image src="/fork.png" alt="Menu" width={24} height={24} className="w-6 h-6 sm:w-7 sm:h-7 brightness-0 invert" />
        </div>
        <div>
          <div className="text-slate-800 font-semibold text-xs sm:text-sm">Menu</div>
          <div className="text-slate-600 text-xs">Collections & sets</div>
        </div>
      </Link>

      {/* Tables */}
      <Link
        href="/dashboard/tables"
        onClick={handleLinkClick}
        className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-slate-100 rounded-xl border-slate-500 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3"
      >
        <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-md">
          <Image src="/dinner-table.png" alt="Tables" width={24} height={24} className="w-6 h-6 sm:w-7 sm:h-7 brightness-0 invert" />
        </div>
        <div>
          <div className="text-slate-800 font-semibold text-xs sm:text-sm">Tables</div>
          <div className="text-slate-600 text-xs">Table Number & QR</div>
        </div>
      </Link>

      {/* Orders */}
      <Link
        href="/dashboard/orders"
        onClick={handleLinkClick}
        className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-slate-100 rounded-xl border-slate-500 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3"
      >
        <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-slate-800 to-slate-700 text-white shadow-md">
          <Image src="/order-food.png" alt="Orders" width={24} height={24} className="w-6 h-6 sm:w-7 sm:h-7 brightness-0 invert" />
        </div>
        <div>
          <div className="text-slate-800 font-semibold text-xs sm:text-sm">Orders</div>
          <div className="text-slate-600 text-xs">Orders data</div>
        </div>
      </Link>

      {/* Analytics */}
      <Link
        href="/dashboard/analytics"
        onClick={handleLinkClick}
        className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-slate-100 rounded-xl  border-slate-500 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3"
      >
        <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-orange-600 to-orange-500 text-white shadow-md">
          <Image src="/monitor.png" alt="Analytics" width={24} height={24} className="w-6 h-6 sm:w-7 sm:h-7 brightness-0 invert" />
        </div>
        <div>
          <div className="text-slate-800 font-semibold text-xs sm:text-sm">Analytics</div>
          <div className="text-slate-600 text-xs">Insights & reports</div>
        </div>
      </Link>

      {/* Logout - Positioned at bottom */}
      <div className="mt-auto">
        <button
          onClick={handleLogout}
          disabled={loading}
          className="group relative flex items-center gap-2 sm:gap-3 overflow-hidden bg-gradient-to-br from-red-50 to-red-100 rounded-xl border border-red-200 shadow hover:shadow-lg transition-all duration-300 p-2 sm:p-3 text-left disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="p-2 sm:p-2.5 rounded-lg bg-gradient-to-br from-red-600 to-red-500 text-white shadow-md">
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div>
            <div className="text-slate-800 font-semibold text-xs sm:text-sm">
              {loading ? "Logging out..." : "Logout"}
            </div>
            <div className="text-slate-600 text-xs">End your session</div>
          </div>
        </button>
      </div>
    </div>
  );
}