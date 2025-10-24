  // src/app/dashboard/orders/page.tsx
import React from 'react';
import LiveOrders from './LiveOrders';
import OrderHistory from './OrderHistory';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Clock, History, TrendingUp, Activity } from 'lucide-react';

export default function Orders() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 lg:px-8">
        {/* Enhanced Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-white border border-gray-200 shadow-sm">
              <Activity className="h-6 w-6 text-gray-700" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                Orders Dashboard
              </h1>
              <p className="text-gray-600 mt-1">
                Monitor live orders and browse historical activity in real-time
              </p>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8">
          <Card className="group bg-white/90 backdrop-blur-md border border-slate-200 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <CardContent className="p-5 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                    Live Orders
                  </p>
                  <p className="text-3xl font-bold text-gray-900">Active</p>
                  <p className="text-xs text-gray-500 font-medium">Real-time monitoring</p>
                </div>
                <div className="p-4 rounded-2xl bg-blue-50">
                  <Clock className="h-7 w-7 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group bg-white/90 backdrop-blur-md border border-slate-200 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <CardContent className="p-5 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                    Order History
                  </p>
                  <p className="text-3xl font-bold text-gray-900">Complete</p>
                  <p className="text-xs text-gray-500 font-medium">Historical data</p>
                </div>
                <div className="p-4 rounded-2xl bg-green-50">
                  <History className="h-7 w-7 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group bg-white/90 backdrop-blur-md border border-slate-200 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <CardContent className="p-5 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                    Performance
                  </p>
                  <p className="text-3xl font-bold text-gray-900">Real-time</p>
                  <p className="text-xs text-gray-500 font-medium">Live analytics</p>
                </div>
                <div className="p-4 rounded-2xl bg-purple-50">
                  <TrendingUp className="h-7 w-7 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Separator className="mb-8 bg-gray-200" />

        {/* Enhanced Content grid */}
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          {/* Live Orders */}
          <Card className="group bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300">
            <CardHeader className="pb-4 bg-gray-50 rounded-t-lg border-b border-gray-200">
              <CardTitle className="text-xl font-bold flex items-center gap-3">
                <div className="p-3 rounded-xl bg-blue-50">
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <span className="text-gray-900">Live Orders</span>
                  <p className="text-sm text-gray-600 font-normal">Real-time order management</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 font-semibold">Live</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[75vh] overflow-auto">
                <div className="p-6">
                  <LiveOrders />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order History */}
          <Card className="group bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300">
            <CardHeader className="pb-4 bg-gray-50 rounded-t-lg border-b border-gray-200">
              <CardTitle className="text-xl font-bold flex items-center gap-3">
                <div className="p-3 rounded-xl bg-green-50">
                  <History className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <span className="text-gray-900">Order History</span>
                  <p className="text-sm text-gray-600 font-normal">Completed order records</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-green-600 font-semibold">Archive</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[75vh] overflow-auto">
                <div className="p-6">
                  <OrderHistory />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
