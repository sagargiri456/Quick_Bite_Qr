'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Clock, ChefHat, CheckCircle, XCircle, Package, Loader2, MapPin, Calendar, DollarSign } from 'lucide-react';
import { 
  OrderWithItems, 
  OrderItemStatus, 
  updateOrderItemStatus, 
  getStatusColor
} from '@/lib/api/orderItems';

interface OrderItemManagerProps {
  order: OrderWithItems;
  onOrderUpdate: () => void;
}

const OrderItemManager: React.FC<OrderItemManagerProps> = ({ order, onOrderUpdate }) => {
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [etaChoices, setEtaChoices] = useState<Record<string, number>>({});

  const ETA_PRESETS = [5, 10, 15, 20, 25, 30];

  const handleItemStatusUpdate = async (itemId: string, status: OrderItemStatus, eta?: number) => {
    setUpdatingItems(prev => new Set(prev).add(itemId));
    
    try {
      const result = await updateOrderItemStatus(order.order.id, itemId, {
        status,
        etaMinutes: eta,
        notes: `Updated to ${status}${eta ? ` (ETA: ${eta}min)` : ''}`
      });

      if (result.success) {
        onOrderUpdate(); // Refresh the order data
      } else {
        console.error('Failed to update item status:', result.error);
        // You could show a toast notification here
      }
    } catch (error) {
      console.error('Error updating item status:', error);
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };


  const getStatusIcon = (status: OrderItemStatus) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'confirmed': return <CheckCircle className="h-4 w-4" />;
      case 'preparing': return <ChefHat className="h-4 w-4" />;
      case 'ready': return <Package className="h-4 w-4" />;
      case 'served': return <CheckCircle className="h-4 w-4" />;
      case 'cancelled': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColorClass = (status: OrderItemStatus): string => {
    switch (status) {
      case 'pending': return 'bg-amber-500';
      case 'confirmed': return 'bg-blue-500';
      case 'preparing': return 'bg-purple-500';
      case 'ready': return 'bg-green-500';
      case 'served': return 'bg-gray-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getNextStatus = (currentStatus: OrderItemStatus): OrderItemStatus | null => {
    switch (currentStatus) {
      case 'pending': return 'confirmed';
      case 'confirmed': return 'preparing';
      case 'preparing': return 'ready';
      case 'ready': return 'served';
      default: return null;
    }
  };

  const getStatusButtonText = (status: OrderItemStatus): string => {
    switch (status) {
      case 'pending': return 'Confirm Order';
      case 'confirmed': return 'Start Preparing';
      case 'preparing': return 'Mark Ready';
      case 'ready': return 'Mark Served';
      case 'served': return 'Served';
      case 'cancelled': return 'Cancelled';
      default: return 'Update';
    }
  };

  const getStatusButtonClass = (status: OrderItemStatus): string => {
    switch (status) {
      case 'pending': return 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700';
      case 'confirmed': return 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700';
      case 'preparing': return 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700';
      case 'ready': return 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const orderStatus = order.order.status || 'pending';
  const statusColorClass = getStatusColorClass(orderStatus as OrderItemStatus);

  return (
    <Card className="w-full overflow-hidden border-2 border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300">
      {/* Status Accent Bar */}
      <div className={`h-1.5 w-full ${statusColorClass}`} />
      
      <CardHeader className="pb-4 bg-gradient-to-br from-white to-gray-50">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          {/* Order Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-xl font-bold text-gray-900">
                Order #{order.order.track_code}
              </h3>
              <Badge 
                variant="outline" 
                className={`${getStatusColor(orderStatus as OrderItemStatus)} border-2 font-semibold`}
              >
                {getStatusIcon(orderStatus as OrderItemStatus)}
                <span className="ml-1.5 capitalize">{orderStatus}</span>
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              {order.order.table?.table_number && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  <span>Table {order.order.table.table_number}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4" />
                <span>{order.stats.totalItems} item{order.stats.totalItems !== 1 ? 's' : ''}</span>
              </div>
              {order.order.created_at && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDate(order.order.created_at)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Total Amount */}
          <div className="flex items-center gap-2 bg-white px-4 py-3 rounded-lg border-2 border-gray-200">
            <DollarSign className="h-5 w-5 text-gray-600" />
            <div>
              <div className="text-xs text-gray-500 font-medium">Total</div>
              <div className="text-2xl font-bold text-gray-900">
                ₹{order.order.total_amount.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Order Statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-amber-700 mb-1">{order.stats.statusCounts.pending || 0}</div>
            <div className="text-xs font-medium text-amber-600">Pending</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-purple-700 mb-1">{order.stats.statusCounts.preparing || 0}</div>
            <div className="text-xs font-medium text-purple-600">Preparing</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-green-700 mb-1">{order.stats.statusCounts.ready || 0}</div>
            <div className="text-xs font-medium text-green-600">Ready</div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-gray-700 mb-1">{order.stats.statusCounts.served || 0}</div>
            <div className="text-xs font-medium text-gray-600">Served</div>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-6">
        {/* Individual Items */}
        <div className="space-y-3">
          {order.items?.length > 0 ? order.items.map((item) => {
            const isUpdating = updatingItems.has(item.id);
            const nextStatus = getNextStatus(item.status);
            const eta = etaChoices[item.id] ?? 15;
            const itemTotal = item.quantity * item.price;

            return (
              <div 
                key={item.id} 
                className="border-2 border-gray-200 rounded-xl p-4 bg-white hover:border-gray-300 hover:shadow-md transition-all"
              >
                {/* Item Header */}
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-bold text-gray-900 text-lg">
                        {item.menu_item?.name || 'Unknown Item'}
                      </h4>
                      <Badge className={`${getStatusColor(item.status)} text-xs font-semibold`}>
                        {getStatusIcon(item.status)}
                        <span className="ml-1.5 capitalize">{item.status}</span>
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                      <span className="font-medium">
                        Quantity: <span className="text-gray-900">{item.quantity}</span>
                      </span>
                      <span className="font-medium">
                        Price: <span className="text-gray-900">₹{item.price.toFixed(2)}</span>
                      </span>
                      <span className="font-semibold text-gray-900">
                        Total: ₹{itemTotal.toFixed(2)}
                      </span>
                    </div>
                    {item.notes && (
                      <p className="text-xs text-gray-500 mt-2 italic bg-gray-50 px-2 py-1 rounded">
                        &ldquo;{item.notes}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* ETA Selection for confirmed items */}
                {item.status === 'confirmed' && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      Estimated Preparation Time:
                    </label>
                    <select
                      value={eta}
                      onChange={(e) => setEtaChoices(prev => ({ ...prev, [item.id]: Number(e.target.value) }))}
                      className="w-full sm:w-auto text-sm border-2 border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {ETA_PRESETS.map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes} minute{minutes > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200">
                  {nextStatus && (
                    <Button
                      size="sm"
                      onClick={() => handleItemStatusUpdate(item.id, nextStatus, eta)}
                      disabled={isUpdating}
                      className={`${getStatusButtonClass(item.status)} text-white font-semibold shadow-sm hover:shadow-md transition-all`}
                    >
                      {isUpdating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          {getStatusIcon(nextStatus)}
                          <span className="ml-2">{getStatusButtonText(nextStatus)}</span>
                        </>
                      )}
                    </Button>
                  )}

                  {item.status !== 'cancelled' && item.status !== 'served' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleItemStatusUpdate(item.id, 'cancelled')}
                      disabled={isUpdating}
                      className="text-red-600 border-red-300 hover:bg-red-50 hover:border-red-400 font-semibold"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Cancel Item
                    </Button>
                  )}
                </div>
              </div>
            );
          }) : (
            <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 font-medium">No items found for this order.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderItemManager;
