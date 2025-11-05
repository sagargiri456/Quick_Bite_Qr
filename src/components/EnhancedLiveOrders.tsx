'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw, Clock, ChefHat, CheckCircle, Package, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { OrderWithItems, getRestaurantOrders } from '@/lib/api/orderItems';
import OrderItemManager from './OrderItemManager';

type OrderStatus = 'all' | 'pending' | 'preparing' | 'ready' | 'complete';

const ITEMS_PER_PAGE = 10;

const EnhancedLiveOrders: React.FC = () => {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<OrderStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  } | null>(null);

  const fetchOrders = useCallback(async (page: number = currentPage) => {
    setRefreshing(true);
    setError(null);
    
    try {
      console.log('[EnhancedLiveOrders] Fetching orders for page:', page);
      const result = await getRestaurantOrders(page, ITEMS_PER_PAGE);
      console.log('[EnhancedLiveOrders] Fetch result:', result);
      
      if (result.success && result.data) {
        // Log the raw data to see what we're getting
        console.log('[EnhancedLiveOrders] Raw data received:', result.data);
        console.log('[EnhancedLiveOrders] Number of orders in response:', result.data.length);
        
        // Filter out only truly invalid orders (missing required fields)
        // Allow orders with empty items array
        const validOrders = result.data.filter((order) => {
          if (!order || !order.order) {
            console.warn('[EnhancedLiveOrders] Invalid order structure:', order);
            return false;
          }
          // Ensure items is an array (even if empty)
          if (!Array.isArray(order.items)) {
            console.warn('[EnhancedLiveOrders] Order items is not an array:', order.order.id);
            // Set items to empty array if missing
            order.items = [];
          }
          return true;
        });
        
        console.log('[EnhancedLiveOrders] Valid orders after filtering:', validOrders.length);
        console.log('[EnhancedLiveOrders] Sample order:', validOrders[0]);
        setOrders(validOrders);
        
        // Update pagination metadata
        if (result.pagination) {
          setPagination(result.pagination);
          setCurrentPage(result.pagination.page);
        }
      } else {
        console.error('[EnhancedLiveOrders] Fetch failed:', result.error);
        setError(result.error || 'Failed to fetch orders');
        setOrders([]);
      }
    } catch (err) {
      console.error('[EnhancedLiveOrders] Error fetching orders:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage]);

  useEffect(() => {
    fetchOrders(currentPage);
  }, [currentPage, fetchOrders]);

  // Reset to page 1 when status filter changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchOrders(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStatus]);

  const filteredOrders = orders.filter(order => {
    if (!order || !order.order) return false;
    if (activeStatus === 'all') return true;
    // Add safety check for order structure
    return order.order.status === activeStatus;
  });

  const getStatusCounts = () => {
    return orders.reduce((acc, order) => {
      // Add safety check for order structure
      if (order && order.order && order.order.status) {
        const status = order.order.status;
        acc[status] = (acc[status] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
  };

  const statusCounts = getStatusCounts();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-800 mb-2">Error Loading Orders</h3>
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={() => fetchOrders(currentPage)} variant="outline" className="border-red-300 text-red-700">
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Live Orders</h1>
          <p className="text-gray-600">Manage individual items in each order</p>
        </div>
        <Button 
          onClick={() => fetchOrders(currentPage)} 
          disabled={refreshing}
          variant="outline"
          className="border-gray-300"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Order Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">{pagination?.total || orders.length}</div>
            <div className="text-sm text-gray-600">Total Orders</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{statusCounts.pending || 0}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{statusCounts.preparing || 0}</div>
            <div className="text-sm text-gray-600">Preparing</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{statusCounts.ready || 0}</div>
            <div className="text-sm text-gray-600">Ready</div>
          </CardContent>
        </Card>
      </div>

      {/* Status Filter Tabs */}
      <Tabs value={activeStatus} onValueChange={(value) => setActiveStatus(value as OrderStatus)}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            All ({orders.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Pending ({statusCounts.pending || 0})
          </TabsTrigger>
          <TabsTrigger value="preparing" className="flex items-center gap-2">
            <ChefHat className="h-4 w-4" />
            Preparing ({statusCounts.preparing || 0})
          </TabsTrigger>
          <TabsTrigger value="ready" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Ready ({statusCounts.ready || 0})
          </TabsTrigger>
          <TabsTrigger value="complete" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Complete ({statusCounts.complete || 0})
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-600">
                {activeStatus === 'all' 
                  ? "No orders have been placed yet." 
                  : `No orders with status "${activeStatus}".`}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <OrderItemManager
                    key={order.order.id}
                    order={order}
                    onOrderUpdate={() => fetchOrders(currentPage)}
                  />
                ))}
              </div>

              {/* Pagination Controls */}
              {pagination && pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={!pagination.hasPreviousPage || loading}
                      className="border-gray-300"
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => prev + 1)}
                      disabled={!pagination.hasNextPage || loading}
                      className="border-gray-300"
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                  <div className="text-sm text-gray-600">
                    Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} orders
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </Tabs>
    </div>
  );
};

export default EnhancedLiveOrders;
