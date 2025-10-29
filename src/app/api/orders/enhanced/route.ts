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
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the restaurant for this user
    const { data: restaurant, error: restaurantError } = await supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (restaurantError || !restaurant) {
      return NextResponse.json({ error: "Restaurant not found for this user" }, { status: 404 });
    }

    // Get orders with all related data
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        track_code,
        status,
        total_amount,
        created_at,
        updated_at,
        table:tables(table_number),
        restaurant:restaurants(id, restaurant_name)
      `)
      .eq("restaurant_id", restaurant.id)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Error fetching orders:", ordersError);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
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

        ordersWithItems.push({
          order: {
            id: order.id,
            track_code: order.track_code || '',
            status: order.status || 'pending',
            total_amount: order.total_amount || 0,
            created_at: order.created_at,
            updated_at: order.updated_at || order.created_at,
            table: order.table || null,
            restaurant: order.restaurant || { id: '', restaurant_name: '' },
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
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
