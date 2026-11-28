import type {
  CouponType,
  OrderLookupItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductOption,
  ShippingAddress,
  UserRole
} from "@/types/store";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          role: UserRole;
          default_address: ShippingAddress | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          default_address?: ShippingAddress | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          default_address?: ShippingAddress | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          image: string | null;
          parent_id: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          image?: string | null;
          parent_id?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          image?: string | null;
          parent_id?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          price: number;
          compare_at_price: number | null;
          sku: string;
          stock: number;
          category_id: string | null;
          images: string[];
          is_active: boolean;
          is_featured: boolean;
          meta_title: string | null;
          meta_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string;
          price: number;
          compare_at_price?: number | null;
          sku: string;
          stock?: number;
          category_id?: string | null;
          images?: string[];
          is_active?: boolean;
          is_featured?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string;
          price?: number;
          compare_at_price?: number | null;
          sku?: string;
          stock?: number;
          category_id?: string | null;
          images?: string[];
          is_active?: boolean;
          is_featured?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          option_name: string;
          option_value: string;
          price_override: number | null;
          stock: number;
          sku: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          option_name: string;
          option_value: string;
          price_override?: number | null;
          stock?: number;
          sku?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          option_name?: string;
          option_value?: string;
          price_override?: number | null;
          stock?: number;
          sku?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          session_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          product_id: string;
          variant_id: string | null;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          cart_id: string;
          product_id: string;
          variant_id?: string | null;
          quantity: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          cart_id?: string;
          product_id?: string;
          variant_id?: string | null;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          email: string;
          phone: string | null;
          shipping_address: ShippingAddress;
          shipping_method: string | null;
          subtotal: number;
          shipping_fee: number;
          discount: number;
          total: number;
          payment_method: PaymentMethod;
          payment_status: PaymentStatus;
          order_status: OrderStatus;
          coupon_code: string | null;
          notes: string | null;
          lookup_token_hash: string | null;
          lookup_token_expires_at: string | null;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id?: string | null;
          email: string;
          phone?: string | null;
          shipping_address: ShippingAddress;
          shipping_method?: string | null;
          subtotal: number;
          shipping_fee?: number;
          discount?: number;
          total: number;
          payment_method: PaymentMethod;
          payment_status?: PaymentStatus;
          order_status?: OrderStatus;
          coupon_code?: string | null;
          notes?: string | null;
          lookup_token_hash?: string | null;
          lookup_token_expires_at?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string | null;
          email?: string;
          phone?: string | null;
          shipping_address?: ShippingAddress;
          shipping_method?: string | null;
          subtotal?: number;
          shipping_fee?: number;
          discount?: number;
          total?: number;
          payment_method?: PaymentMethod;
          payment_status?: PaymentStatus;
          order_status?: OrderStatus;
          coupon_code?: string | null;
          notes?: string | null;
          lookup_token_hash?: string | null;
          lookup_token_expires_at?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          name: string;
          sku: string | null;
          price: number;
          quantity: number;
          image: string | null;
          options: ProductOption;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          name: string;
          sku?: string | null;
          price: number;
          quantity: number;
          image?: string | null;
          options?: ProductOption;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          name?: string;
          sku?: string | null;
          price?: number;
          quantity?: number;
          image?: string | null;
          options?: ProductOption;
          created_at?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          type: CouponType;
          value: number;
          min_order: number;
          usage_limit: number | null;
          used_count: number;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          type: CouponType;
          value: number;
          min_order?: number;
          usage_limit?: number | null;
          used_count?: number;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          type?: CouponType;
          value?: number;
          min_order?: number;
          usage_limit?: number | null;
          used_count?: number;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          order_id: string;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          order_id: string;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          coupon_id?: string;
          order_id?: string;
          user_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      shipping_zones: {
        Row: {
          id: string;
          name: string;
          regions: string[];
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          regions?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          regions?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shipping_rates: {
        Row: {
          id: string;
          zone_id: string;
          name: string;
          flat_fee: number;
          free_shipping_threshold: number | null;
          estimated_days: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zone_id: string;
          name: string;
          flat_fee?: number;
          free_shipping_threshold?: number | null;
          estimated_days?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zone_id?: string;
          name?: string;
          flat_fee?: number;
          free_shipping_threshold?: number | null;
          estimated_days?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: boolean;
          store_name: string;
          logo_url: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          address: ShippingAddress | null;
          currency: string;
          tax_rate: number;
          cod_enabled: boolean;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          store_name?: string;
          logo_url?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          address?: ShippingAddress | null;
          currency?: string;
          tax_rate?: number;
          cod_enabled?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          store_name?: string;
          logo_url?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          address?: ShippingAddress | null;
          currency?: string;
          tax_rate?: number;
          cod_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          id: string;
          order_id: string;
          order_status: OrderStatus | null;
          payment_status: PaymentStatus | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          order_status?: OrderStatus | null;
          payment_status?: PaymentStatus | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          order_status?: OrderStatus | null;
          payment_status?: PaymentStatus | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      generate_order_number: {
        Args: Record<string, never>;
        Returns: string;
      };
      generate_order_lookup_token: {
        Args: Record<string, never>;
        Returns: string;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      place_order: {
        Args: {
          p_idempotency_key: string;
          p_email: string;
          p_shipping_address: ShippingAddress;
          p_user_id?: string | null;
          p_session_id_hash?: string | null;
          p_phone?: string | null;
          p_shipping_method?: string | null;
          p_payment_method?: PaymentMethod;
          p_coupon_code?: string | null;
          p_notes?: string | null;
        };
        Returns: Array<{
          order_id: string;
          order_number: string;
          total: number;
          lookup_token: string | null;
          lookup_token_expires_at: string | null;
          duplicate: boolean;
        }>;
      };
      validate_coupon: {
        Args: { p_code: string; p_subtotal: number };
        Returns: Array<{ valid: boolean; discount: number; message: string }>;
      };
      merge_guest_cart: {
        Args: { p_user_id: string; p_session_id_hash: string };
        Returns: undefined;
      };
      restore_stock: {
        Args: { p_order_id: string; p_status?: OrderStatus };
        Returns: undefined;
      };
      get_order_by_number: {
        Args: { p_order_number: string };
        Returns: Array<{
          order_number: string;
          subtotal: number;
          shipping_fee: number;
          discount: number;
          total: number;
          payment_method: PaymentMethod;
          payment_status: PaymentStatus;
          order_status: OrderStatus;
          created_at: string;
          items: OrderLookupItem[];
        }>;
      };
      get_order_by_lookup_token: {
        Args: { p_order_number: string; p_lookup_token: string };
        Returns: Array<{
          order_number: string;
          subtotal: number;
          shipping_fee: number;
          discount: number;
          total: number;
          payment_method: PaymentMethod;
          payment_status: PaymentStatus;
          order_status: OrderStatus;
          created_at: string;
          items: OrderLookupItem[];
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      payment_method: PaymentMethod;
      coupon_type: CouponType;
    };
    CompositeTypes: Record<string, never>;
  };
}
