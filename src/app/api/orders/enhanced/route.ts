// src/app/api/orders/enhanced/route.ts
import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createServerClient();

    // Check if Supabase environment variables are available
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    
    if (userError) {
      console.error("Error getting user:", userError);
      return NextResponse.json({ error: "Authentication error: " + userError.message }, { status: 401 });
    }
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the restaurant for this user
    const { data: restaurant, error: restaurantError } = await supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (restaurantError) {
      console.error("Restaurant query error:", restaurantError);
      return NextResponse.json({ 
        error: "Restaurant lookup failed: " + restaurantError.message 
      }, { status: 404 });
    }
    
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found for this user" }, { status: 404 });
    }

    // Get orders with all related data
    // Using the same format as other working routes
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        track_code,
        status,
        total_amount,
        created_at,
        updated_at,
        tables(table_number),
        restaurants(id, restaurant_name)
      `)
      .eq("restaurant_id", restaurant.id)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Error fetching orders:", ordersError);
      return NextResponse.json({ 
        error: "Failed to fetch orders: " + ordersError.message 
      }, { status: 500 });
    }

    // Return empty array if no orders found (this is valid, not an error)
    if (!orders || orders.length === 0) {
      return NextResponse.json([]);
    }

    // For each order, get the items
    const ordersWithItems = [];
    
    for (const order of orders || []) {
      try {
        const { data: items, error: itemsError } = await supabase
          .from("order_items")
          .select(`
            id,
            quantity,
            price,
            status,
            estimated_time,
            notes,
            created_at,
            updated_at,
            menu_item:menu_items(id, name, description, image_url)
          `)
          .eq("order_id", order.id)
          .order("created_at", { ascending: true });

        if (itemsError) {
          console.error(`Error fetching items for order ${order.id}:`, itemsError);
          continue;
        }

        // Filter out items with null menu_item (in case menu item was deleted)
        const validItems = items?.filter(item => item.menu_item != null) || [];

        // Calculate order statistics
        const totalItems = validItems.length;
        const statusCounts = validItems.reduce((acc: Record<string, number>, item: { status: string }) => {
          acc[item.status] = (acc[item.status] || 0) + 1;
          return acc;
        }, {});

        const orderStats = {
          totalItems,
          statusCounts,
          allItemsReady: validItems.every((item: { status: string }) => item.status === "ready" || item.status === "served") || false,
          allItemsServed: validItems.every((item: { status: string }) => item.status === "served") || false,
          hasPreparingItems: validItems.some((item: { status: string }) => item.status === "preparing") || false,
        };

        // Handle restaurant data (Supabase returns as object or array)
        let restaurantData: { id: string; restaurant_name: string } = { id: '', restaurant_name: '' };
        if (order.restaurants) {
          if (Array.isArray(order.restaurants) && order.restaurants.length > 0) {
            restaurantData = order.restaurants[0];
          } else if (typeof order.restaurants === 'object' && order.restaurants !== null && !Array.isArray(order.restaurants)) {
            restaurantData = order.restaurants as { id: string; restaurant_name: string };
          }
        }

        // Handle table data (Supabase returns as object or array)
        let tableData: { table_number: string } | null = null;
        if (order.tables) {
          if (Array.isArray(order.tables) && order.tables.length > 0) {
            tableData = order.tables[0];
          } else if (typeof order.tables === 'object' && order.tables !== null && !Array.isArray(order.tables)) {
            tableData = order.tables as { table_number: string };
          }
        }

        ordersWithItems.push({
          order: {
            id: order.id,
            track_code: order.track_code || '',
            status: order.status || 'pending',
            total_amount: order.total_amount || 0,
            created_at: order.created_at,
            updated_at: order.updated_at || order.created_at,
            table: tableData,
            restaurant: restaurantData,
          },
          items: validItems,
          stats: orderStats,
        });
      } catch (error) {
        console.error(`Error processing order ${order.id}:`, error);
        // Continue with other orders
      }
    }

    return NextResponse.json(ordersWithItems);
  } catch (error) {
    console.error("Enhanced orders API error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ 
      error: "Internal server error: " + errorMessage 
    }, { status: 500 });
  }
}
