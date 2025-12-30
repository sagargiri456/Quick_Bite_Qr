'use client';

import React from 'react';
import { useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw, Clock, ChefHat, CheckCircle, XCircle, Utensils, Package, CreditCard, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { OrderItem, OrderItemStatus } from '@/app/dashboard/orders/LiveOrders';
import { setOrderStatus } from '@/lib/api/orders';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

interface LiveOrdersComponentProps {
  fetchLiveOrders: () => Promise<void>;
  refreshing: boolean;
  liveOrders: OrderItem[] | null;
  filteredOrders: OrderItem[] | null;
  activeStatus: OrderItemStatus | 'All';
  setActiveStatus: (status: OrderItemStatus | 'All') => void;
  formatDate: (dateString: string) => string;
  getTotalPrice: (orders: OrderItem[] | null) => number;
  errorMsg?: string | null;
}

const ETA_PRESETS = [10, 15, 20, 25, 30];

const LiveOrdersComponent: React.FC<LiveOrdersComponentProps> = ({
  fetchLiveOrders,
  refreshing,
  liveOrders,
  filteredOrders,
  activeStatus,
  setActiveStatus,
  formatDate,
  getTotalPrice,
  errorMsg,
}) => {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [etaChoice, setEtaChoice] = useState<Record<string, number>>({});

  const handleUpdate = async (orderId: string, status: OrderItemStatus, eta?: number | null) => {
    try {
      setUpdatingId(orderId);
      await setOrderStatus(orderId, status, eta ?? null);
      await fetchLiveOrders();
    } catch (e: unknown) {
      console.error('[update status]', e);
      const errorMessage = e instanceof Error ? e.message : 'Failed to update status';
      alert(errorMessage);
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusIcon = (status: OrderItemStatus | null) => {
    switch (status) {
      case 'Pending': return <Clock className="h-4 w-4" />;
      case 'Confirmed': return <CheckCircle className="h-4 w-4" />;
      case 'Preparing': return <ChefHat className="h-4 w-4" />;
      case 'Serve': return <CheckCircle className="h-4 w-4" />;
      case 'Cancelled': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusVariant = (status: OrderItemStatus | null) => {
    switch (status) {
      case 'Cancelled': return 'destructive';
      case 'Confirmed':
      case 'Preparing':
      case 'Serve': return 'default';
      case 'Pending':
      default: return 'secondary';
    }
  };

  return (
    <div className="w-full">
      {/* Enhanced Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-blue-50 border border-blue-200">
              <Image
                src="/clock.png"
                alt="Live orders"
                width={20}
                height={20}
                className="h-4 w-4 sm:h-5 sm:w-5"
              />
            </div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Live Orders
              <span className="text-lg sm:text-2xl text-green-500 font-light mx-1 sm:mx-2">•</span>
              <span className="text-gray-500 font-medium text-xs sm:text-sm">
                Real-time Updates
              </span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 ml-8 sm:ml-11">
            Manage and track all incoming orders in real-time
          </p>
        </div>
        <Button 
          onClick={fetchLiveOrders} 
          disabled={refreshing} 
          variant="outline" 
          size="sm"
          className="w-full sm:w-auto flex items-center gap-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {errorMsg && (
        <div className="mb-4 sm:mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 sm:p-4 text-xs sm:text-sm text-destructive flex items-start gap-2 sm:gap-3">
          <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-xs sm:text-sm">Something went wrong</p>
            <p className="text-xs sm:text-sm opacity-90">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Enhanced Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 mb-6 sm:mb-8">
        <Card className="group bg-white border border-gray-200 hover:shadow-md transition-all duration-300 rounded-none">
          <CardHeader className="pb-1.5 sm:pb-2 p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm font-semibold text-gray-600 flex items-center gap-1.5 sm:gap-2">
              <div className="p-1 sm:p-1.5 bg-gray-50">
                <Package className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
              </div>
              <span className="truncate">Total Orders</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold text-gray-900">
              {liveOrders?.length || 0}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">All time orders</p>
          </CardContent>
        </Card>
        
        <Card className="group bg-white border border-gray-200 hover:shadow-md transition-all duration-300 rounded-none">
          <CardHeader className="pb-1.5 sm:pb-2 p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm font-semibold text-gray-600 flex items-center gap-1.5 sm:gap-2">
              <div className="p-1 sm:p-1.5 bg-yellow-50">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-600" />
              </div>
              <span className="truncate">Pending</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold text-yellow-600">
              {liveOrders?.filter(o => o.status === 'Pending').length || 0}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">Awaiting confirmation</p>
          </CardContent>
        </Card>
        
        <Card className="group bg-white border border-gray-200 hover:shadow-md transition-all duration-300 rounded-none col-span-2 sm:col-span-1 lg:col-span-1">
          <CardHeader className="pb-1.5 sm:pb-2 p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm font-semibold text-gray-600 flex items-center gap-1.5 sm:gap-2">
              <div className="p-1 sm:p-1.5 bg-green-50">
                <CreditCard className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
              </div>
              <span className="truncate">Total Value</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold text-green-600">
              ₹{getTotalPrice(liveOrders).toFixed(2)}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">Total revenue</p>
          </CardContent>
        </Card>
      </div>

        {/* Enhanced Tabs */}
          <Tabs value={activeStatus} onValueChange={(v)=>setActiveStatus(v as OrderItemStatus|'All')} className="w-full sticky top-0 z-50 bg-white border-b border-gray-200 pb-2">
        <TabsList className="w-full flex overflow-x-auto mb-6 sm:mb-10 bg-slate-50 p-1 sm:p-1.5 rounded-lg sm:rounded-xl border border-slate-200 shadow-sm [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <TabsTrigger value="All" className="px-3 sm:px-5 py-2 sm:py-2.5 min-w-[60px] sm:min-w-[90px] data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-100 data-[state=inactive]:hover:text-slate-800 font-semibold transition-all duration-300 rounded-md sm:rounded-lg text-xs sm:text-sm h-9 sm:h-10 shadow-sm data-[state=active]:shadow-md">
            <span className="truncate">All</span>
          </TabsTrigger>
          <TabsTrigger value="Pending" className="px-3 sm:px-5 py-2 sm:py-2.5 min-w-[75px] sm:min-w-[110px] data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-100 data-[state=inactive]:hover:text-slate-800 font-semibold transition-all duration-300 rounded-md sm:rounded-lg text-xs sm:text-sm h-9 sm:h-10 shadow-sm data-[state=active]:shadow-md">
            <span className="flex items-center gap-1.5 sm:gap-2">
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-orange-500" />
              <span className="truncate text-orange-500">Pending</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="Confirmed" className="px-3 sm:px-5 py-2 sm:py-2.5 min-w-[85px] sm:min-w-[120px] data-[state=active]:bg-cyan-500 data-[state=active]:text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-100 data-[state=inactive]:hover:text-slate-800 font-semibold transition-all duration-300 rounded-md sm:rounded-lg text-xs sm:text-sm h-9 sm:h-10 shadow-sm data-[state=active]:shadow-md">
            <span className="flex items-center gap-1.5 sm:gap-2">
              <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-800" />
              <span className="truncate text-cyan-800">Confirmed</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="Preparing" className="px-3 sm:px-5 py-2 sm:py-2.5 min-w-[95px] sm:min-w-[130px] data-[state=active]:bg-pink-500 data-[state=active]:text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-100 data-[state=inactive]:hover:text-slate-800 font-semibold transition-all duration-300 rounded-md sm:rounded-lg text-xs sm:text-sm h-9 sm:h-10 shadow-sm data-[state=active]:shadow-md">
            <span className="flex items-center gap-1.5 sm:gap-2">
              <ChefHat className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-violet-500" />
              <span className="truncate text-violet-500">Preparing</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="Serve" className="px-3 sm:px-5 py-2 sm:py-2.5 min-w-[70px] sm:min-w-[100px] data-[state=active]:bg-teal-500 data-[state=active]:text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-100 data-[state=inactive]:hover:text-slate-800 font-semibold transition-all duration-300 rounded-md sm:rounded-lg text-xs sm:text-sm h-9 sm:h-10 shadow-sm data-[state=active]:shadow-md">
            <span className="flex items-center gap-1.5 sm:gap-2">
              <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-500" />
              <span className="truncate text-teal-500">Serve</span>
            </span>
          </TabsTrigger>
        </TabsList>

        <div>
          {filteredOrders && filteredOrders.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
               {filteredOrders.map((order) => {
                const isUpdating = updatingId === order.order.id;
                const eta = etaChoice[order.order.id] ?? 15;
                return (
                  <Card key={order.id} className="group overflow-hidden border border-gray-200 bg-white hover:shadow-lg transition-all duration-300 relative">
                    <div className={cn(
                      "absolute top-0 left-0 h-0.5 w-full rounded-t-lg",
                      order.status === 'Pending' ? 'bg-amber-500' : 
                      order.status === 'Confirmed' ? 'bg-slate-500' :
                      order.status === 'Preparing' ? 'bg-purple-500' :
                      order.status === 'Serve' ? 'bg-emerald-500' : 'bg-red-500'
                    )} />
                    
                    <CardHeader className="pb-1.5 p-2 relative z-10">
                      <div className="flex flex-col gap-1.5">
                        {/* Order ID and Status Row */}
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="outline" className="font-mono text-xs bg-gray-100 border-gray-300 text-gray-700 px-1.5 py-0.5">
                              #{order.order.id.slice(-6)}
                            </Badge>
                            <Link
                              href={`/restaurant/${order.order.restaurant.name.toLowerCase().replace(/\s+/g, '-')}/orders/${order.order.track_code}`}
                              className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 transition-colors"
                              target="_blank"
                            >
                              <span className="hidden sm:inline">Order</span> #{order.order.track_code}
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-0.5">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                <polyline points="15 3 21 3 21 9"></polyline>
                                <line x1="10" y1="14" x2="21" y2="3"></line>
                              </svg>
                            </Link>
                            {order.order.table_number && (
                              <Badge variant="outline" className="text-xs bg-blue-50 border-blue-200 text-blue-700 px-1.5 py-0.5">
                                <span className="hidden sm:inline">Table </span>#{order.order.table_number}
                              </Badge>
                            )}
                          </div>
                          <Badge 
                            variant={getStatusVariant(order.status)} 
                            className={cn(
                              "px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-semibold flex-shrink-0 rounded-full shadow-sm hover:shadow-md transition-all duration-300 w-fit",
                              order.status === 'Pending' && 'bg-amber-100 text-amber-800 border border-amber-200',
                              order.status === 'Confirmed' && 'bg-slate-100 text-slate-800 border border-slate-200',
                              order.status === 'Preparing' && 'bg-purple-100 text-purple-800 border border-purple-200',
                              order.status === 'Serve' && 'bg-emerald-100 text-emerald-800 border border-emerald-200',
                              order.status === 'Cancelled' && 'bg-red-100 text-red-800 border border-red-200',
                              "group-hover:scale-105"
                            )}
                          >
                            <span className="flex items-center gap-1">
                              {getStatusIcon(order.status)}
                              {order.status}
                            </span>
                          </Badge>
                        </div>
                        
                        {/* Restaurant and Payment Info Row */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 text-xs text-gray-600">
                          <span className="flex items-center gap-1 font-medium">
                            <Utensils className="h-3 w-3" />
                            {order.order.restaurant.name}
                          </span>
                          <span className="hidden sm:block w-0.5 h-0.5 bg-gray-400 rounded-full"></span>
                          <span className="font-mono text-xs">{formatDate(order.created_at)}</span>
                          <span className="hidden sm:block w-0.5 h-0.5 bg-gray-400 rounded-full"></span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-semibold w-fit bg-blue-100 text-blue-800 border border-blue-200">
                            Pay on Table
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <Separator className="my-1" />
                    
                    <CardContent className="pt-2 pb-2 p-2">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-1.5">
                            <div className="p-1 rounded-lg bg-gray-50">
                              <Utensils className="h-3 w-3 text-gray-600" />
                            </div>
                            <h3 className="font-bold text-sm sm:text-base text-gray-900">
                              {order.menu_item?.name}
                            </h3>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 text-xs">
                            <span className="flex items-center gap-1 font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-full w-fit">
                              <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                              Qty: {order.quantity}
                            </span>
                            <span className="hidden sm:block w-0.5 h-0.5 bg-gray-400 rounded-full"></span>
                            <span className="font-mono text-gray-600 bg-gray-50 px-2 py-0.5 rounded-full w-fit">
                              ₹{order.price.toFixed(2)} each
                            </span>
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
                            <p className="text-lg sm:text-xl font-bold text-gray-900">
                              ₹{(order.price * order.quantity).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5 font-medium">Total amount</p>
                          </div>
                        </div>
                      </div>

                      {/* Enhanced Order Actions */}
                      <div className="mt-2 pt-2 border-t border-gray-200">
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap items-stretch sm:items-center">
                          {/* Row 1: Confirm and ETA Select */}
                          <div className="grid grid-cols-2 gap-1.5 sm:contents">
                            <Button
                              size="sm"
                              variant={order.status === 'Pending' ? 'default' : 'outline'}
                              className={cn(
                                "h-8 sm:h-7 text-xs font-semibold transition-colors rounded-md sm:flex-none",
                                order.status === 'Pending' 
                                  ? "bg-indigo-600 hover:bg-indigo-700 text-white border-0" 
                                  : "bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700 disabled:bg-indigo-700 disabled:text-white disabled:border-indigo-700"
                              )}
                              disabled={isUpdating || order.status !== 'Pending'}
                              onClick={() => handleUpdate(order.order.id, 'Confirmed')}
                            >
                              {isUpdating && order.status === 'Pending' ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  <span className="text-xs">Updating...</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <CheckCircle className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Confirm Order</span>
                                  <span className="sm:hidden">Confirm</span>
                                </div>
                              )}
                            </Button>
                            <select
                              className={cn(
                                "h-8 sm:h-7 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-gray-900 transition-colors sm:flex-none",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary",
                                "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-100 disabled:text-gray-500",
                                "hover:border-slate-400"
                              )}
                              value={eta}
                              onChange={(e) => setEtaChoice((prev) => ({ ...prev, [order.order.id]: Number(e.target.value) }))}
                              disabled={isUpdating || (order.status !== 'Pending' && order.status !== 'Confirmed')}
                            >
                              {ETA_PRESETS.map((m) => (
                                <option key={m} value={m} className="text-sm">
                                  {m} min{m > 1 ? 's' : ''}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Row 2: Preparing and Serve */}
                          <div className="grid grid-cols-2 gap-1.5 sm:contents">
                            <Button
                              size="sm"
                              variant={order.status === 'Preparing' ? 'default' : 'outline'}
                              className={cn(
                                "h-8 sm:h-7 text-xs font-semibold transition-colors rounded-md sm:flex-none",
                                order.status === 'Preparing' 
                                  ? "bg-purple-600 hover:bg-purple-700 text-white border-0" 
                                  : "bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-700 disabled:bg-purple-700 disabled:text-white disabled:border-purple-700"
                              )}
                              disabled={isUpdating || (order.status !== 'Pending' && order.status !== 'Confirmed')}
                              onClick={() => handleUpdate(order.order.id, 'Preparing', eta)}
                            >
                              {isUpdating && order.status === 'Confirmed' ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  <span className="text-xs">Updating...</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <ChefHat className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Start Preparing ({eta}m)</span>
                                  <span className="sm:hidden">Preparing</span>
                                </div>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant={order.status === 'Serve' ? 'default' : 'outline'}
                              className={cn(
                                "h-8 sm:h-7 text-xs font-semibold transition-colors rounded-md sm:flex-none",
                                order.status === 'Serve' 
                                  ? "bg-emerald-600 hover:bg-emerald-700 text-white border-0" 
                                  : "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700 disabled:bg-emerald-700 disabled:text-white disabled:border-emerald-700"
                              )}
                              disabled={isUpdating || order.status !== 'Preparing'}
                              onClick={() => handleUpdate(order.order.id, 'Serve')}
                            >
                              {isUpdating ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  <span className="text-xs">Updating...</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <Package className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Mark as Serve</span>
                                  <span className="sm:hidden">Serve</span>
                                </div>
                              )}
                            </Button>
                          </div>

                          {/* Row 3: Cancel (full width on mobile) */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 sm:h-7 text-xs font-semibold bg-rose-50 hover:bg-rose-100 border-rose-200 hover:border-rose-300 text-rose-700 transition-colors rounded-md sm:flex-none sm:ml-auto disabled:bg-rose-700 disabled:text-white disabled:border-rose-700 w-full sm:w-auto"
                            disabled={isUpdating || order.status === 'Serve' || order.status === 'Cancelled'}
                            onClick={() => {
                              if (confirm('Are you sure you want to cancel this order?')) {
                                handleUpdate(order.order.id, 'Cancelled');
                              }
                            }}
                          >
                            {order.status === 'Cancelled' ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <XCircle className="h-3.5 w-3.5" />
                                Cancelled
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-1.5">
                                <XCircle className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Cancel Order</span>
                                <span className="sm:hidden">Cancel Order</span>
                              </div>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="bg-gray-50 py-1.5 px-3 border-t border-gray-200">
                       <div className="flex items-center justify-between w-full">
                         <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5">
                           <div className="flex items-center gap-1">
                             <Clock className="h-2.5 w-2.5 text-gray-500" />
                             <p className="text-xs text-gray-600 font-medium">
                               Last updated: {new Date().toLocaleTimeString()}
                             </p>
                           </div>
                           <div className="w-0.5 h-0.5 bg-gray-300 rounded-full"></div>
                            <div className="flex items-center gap-0.5">
                              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                              <span className="text-xs text-green-600 font-semibold">Live</span>
                              <div className="sm:hidden flex items-center gap-0.5 ml-2">
                                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                                <span className="text-xs text-gray-500 font-medium">#{order.order.id.slice(-4)}</span>
                              </div>
                            </div>
                         </div>
                         <div className="hidden sm:flex items-center gap-1.5">
                           <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                           <span className="text-xs text-gray-500 font-medium">#{order.order.id.slice(-4)}</span>
                         </div>
                       </div>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 rounded-2xl border-2 border-dashed border-gray-300 p-12 bg-gray-50">
              <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                <Clock className="h-12 w-12 text-gray-600" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-gray-900">No orders found</h3>
              <p className="text-gray-600 max-w-md mx-auto text-lg leading-relaxed">
                {activeStatus === 'All'
                  ? "You don't have any active orders at the moment. New orders will appear here in real-time."
                  : `You don't have any orders with status "${activeStatus}".`}
              </p>
              {activeStatus !== 'All' && (
                <Button 
                  variant="outline" 
                  className="mt-6 bg-white border-gray-300 hover:bg-gray-50"
                  onClick={() => setActiveStatus('All')}
                >
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    View All Orders
                  </div>
                </Button>
              )}
            </div>
          )}
        </div>
        </Tabs>
     </div>
  );
};

export default LiveOrdersComponent;