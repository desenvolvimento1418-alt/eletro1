export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      budget_events: {
        Row: {
          actor: string
          budget_id: string
          created_at: string
          event_type: string
          id: string
          metadata: Json
          user_id: string
        }
        Insert: {
          actor?: string
          budget_id: string
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json
          user_id: string
        }
        Update: {
          actor?: string
          budget_id?: string
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_events_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_items: {
        Row: {
          budget_id: string
          description: string
          id: string
          item_kind: string
          origin: string | null
          quantity: number
          ref_id: string | null
          sort_order: number
          supplied_by: string
          total: number
          unit: string
          unit_price: number
          user_id: string
        }
        Insert: {
          budget_id: string
          description: string
          id?: string
          item_kind: string
          origin?: string | null
          quantity?: number
          ref_id?: string | null
          sort_order?: number
          supplied_by?: string
          total?: number
          unit?: string
          unit_price?: number
          user_id: string
        }
        Update: {
          budget_id?: string
          description?: string
          id?: string
          item_kind?: string
          origin?: string | null
          quantity?: number
          ref_id?: string | null
          sort_order?: number
          supplied_by?: string
          total?: number
          unit?: string
          unit_price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          approved_at: string | null
          change_request: string | null
          change_requested_at: string | null
          client_id: string | null
          created_at: string
          decided_by: string | null
          discount_type: string | null
          discount_value: number
          extra_cost: number
          extra_cost_label: string | null
          grand_total: number
          id: string
          kind: string
          materials_total: number
          observations: string | null
          parent_budget_id: string | null
          payment_terms: string | null
          project_id: string | null
          rejected_at: string | null
          rejection_reason: string | null
          root_budget_id: string | null
          sent_at: string | null
          services_total: number
          share_token: string | null
          signature_data: string | null
          signature_ip: string | null
          signature_name: string | null
          signature_user_agent: string | null
          signed_at: string | null
          status: string
          title: string
          token_expires_at: string | null
          token_revoked: boolean
          updated_at: string
          user_id: string
          validity_days: number | null
          version: number
          viewed_at: string | null
        }
        Insert: {
          approved_at?: string | null
          change_request?: string | null
          change_requested_at?: string | null
          client_id?: string | null
          created_at?: string
          decided_by?: string | null
          discount_type?: string | null
          discount_value?: number
          extra_cost?: number
          extra_cost_label?: string | null
          grand_total?: number
          id?: string
          kind?: string
          materials_total?: number
          observations?: string | null
          parent_budget_id?: string | null
          payment_terms?: string | null
          project_id?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          root_budget_id?: string | null
          sent_at?: string | null
          services_total?: number
          share_token?: string | null
          signature_data?: string | null
          signature_ip?: string | null
          signature_name?: string | null
          signature_user_agent?: string | null
          signed_at?: string | null
          status?: string
          title: string
          token_expires_at?: string | null
          token_revoked?: boolean
          updated_at?: string
          user_id: string
          validity_days?: number | null
          version?: number
          viewed_at?: string | null
        }
        Update: {
          approved_at?: string | null
          change_request?: string | null
          change_requested_at?: string | null
          client_id?: string | null
          created_at?: string
          decided_by?: string | null
          discount_type?: string | null
          discount_value?: number
          extra_cost?: number
          extra_cost_label?: string | null
          grand_total?: number
          id?: string
          kind?: string
          materials_total?: number
          observations?: string | null
          parent_budget_id?: string | null
          payment_terms?: string | null
          project_id?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          root_budget_id?: string | null
          sent_at?: string | null
          services_total?: number
          share_token?: string | null
          signature_data?: string | null
          signature_ip?: string | null
          signature_name?: string | null
          signature_user_agent?: string | null
          signed_at?: string | null
          status?: string
          title?: string
          token_expires_at?: string | null
          token_revoked?: boolean
          updated_at?: string
          user_id?: string
          validity_days?: number | null
          version?: number
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budgets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          document: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          state: string | null
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      composition_items: {
        Row: {
          id: string
          item_kind: string
          material_id: string | null
          notes: string | null
          quantity_per_point: number
          rule_id: string
          service_id: string | null
          user_id: string
        }
        Insert: {
          id?: string
          item_kind: string
          material_id?: string | null
          notes?: string | null
          quantity_per_point?: number
          rule_id: string
          service_id?: string | null
          user_id: string
        }
        Update: {
          id?: string
          item_kind?: string
          material_id?: string | null
          notes?: string | null
          quantity_per_point?: number
          rule_id?: string
          service_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "composition_items_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "composition_items_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "composition_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "composition_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      composition_rules: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          point_type: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          point_type: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          point_type?: string
          user_id?: string
        }
        Relationships: []
      }
      electrical_points: {
        Row: {
          composition_rule_id: string | null
          created_at: string
          id: string
          name: string | null
          notes: string | null
          point_type: string
          power_w: number | null
          project_id: string
          quantity: number
          room_id: string | null
          user_id: string
          voltage: string | null
        }
        Insert: {
          composition_rule_id?: string | null
          created_at?: string
          id?: string
          name?: string | null
          notes?: string | null
          point_type: string
          power_w?: number | null
          project_id: string
          quantity?: number
          room_id?: string | null
          user_id: string
          voltage?: string | null
        }
        Update: {
          composition_rule_id?: string | null
          created_at?: string
          id?: string
          name?: string | null
          notes?: string | null
          point_type?: string
          power_w?: number | null
          project_id?: string
          quantity?: number
          room_id?: string | null
          user_id?: string
          voltage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "electrical_points_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "electrical_points_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_audit_log: {
        Row: {
          action: string
          actor_name: string | null
          created_at: string
          entity: string
          entity_id: string | null
          field: string | null
          id: string
          metadata: Json
          new_value: string | null
          old_value: string | null
          project_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          actor_name?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          field?: string | null
          id?: string
          metadata?: Json
          new_value?: string | null
          old_value?: string | null
          project_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          actor_name?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          field?: string | null
          id?: string
          metadata?: Json
          new_value?: string | null
          old_value?: string | null
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_audit_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          active: boolean
          brand: string | null
          category: string | null
          code: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          price: number
          supplier: string | null
          unit: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          brand?: string | null
          category?: string | null
          code?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          price?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          brand?: string | null
          category?: string | null
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          price?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pricing_calculations: {
        Row: {
          created_at: string
          estimated_hours: number
          extra_costs: number
          final_price: number | null
          hourly_rate: number
          id: string
          mode: string
          notes: string | null
          profit_margin: number
          service_name: string
          suggested_price: number
          user_id: string
          workers: number
        }
        Insert: {
          created_at?: string
          estimated_hours?: number
          extra_costs?: number
          final_price?: number | null
          hourly_rate?: number
          id?: string
          mode?: string
          notes?: string | null
          profit_margin?: number
          service_name: string
          suggested_price?: number
          user_id: string
          workers?: number
        }
        Update: {
          created_at?: string
          estimated_hours?: number
          extra_costs?: number
          final_price?: number | null
          hourly_rate?: number
          id?: string
          mode?: string
          notes?: string | null
          profit_margin?: number
          service_name?: string
          suggested_price?: number
          user_id?: string
          workers?: number
        }
        Relationships: []
      }
      pricing_settings: {
        Row: {
          costs: Json
          created_at: string
          days_per_month: number
          hourly_rate: number
          hours_per_day: number
          monthly_goal: number
          profit_margin: number
          updated_at: string
          user_id: string
        }
        Insert: {
          costs?: Json
          created_at?: string
          days_per_month?: number
          hourly_rate?: number
          hours_per_day?: number
          monthly_goal?: number
          profit_margin?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          costs?: Json
          created_at?: string
          days_per_month?: number
          hourly_rate?: number
          hours_per_day?: number
          monthly_goal?: number
          profit_margin?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          company_name: string | null
          crea_cft: string | null
          created_at: string
          document: string | null
          email: string | null
          full_name: string | null
          id: string
          logo_url: string | null
          notify_whatsapp_enabled: boolean
          phone: string | null
          updated_at: string
          webhook_url: string | null
        }
        Insert: {
          address?: string | null
          company_name?: string | null
          crea_cft?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          logo_url?: string | null
          notify_whatsapp_enabled?: boolean
          phone?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          address?: string | null
          company_name?: string | null
          crea_cft?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          logo_url?: string | null
          notify_whatsapp_enabled?: boolean
          phone?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      project_history: {
        Row: {
          action: string
          created_at: string
          details: string | null
          id: string
          project_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: string | null
          id?: string
          project_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: string | null
          id?: string
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_photos: {
        Row: {
          budget_id: string | null
          caption: string | null
          category: string
          client_id: string | null
          created_at: string
          draft_key: string | null
          id: string
          photo_url: string
          project_id: string | null
          room_id: string | null
          room_name: string | null
          service_order_id: string | null
          step_key: string | null
          storage_path: string | null
          user_id: string
        }
        Insert: {
          budget_id?: string | null
          caption?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          draft_key?: string | null
          id?: string
          photo_url: string
          project_id?: string | null
          room_id?: string | null
          room_name?: string | null
          service_order_id?: string | null
          step_key?: string | null
          storage_path?: string | null
          user_id: string
        }
        Update: {
          budget_id?: string | null
          caption?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          draft_key?: string | null
          id?: string
          photo_url?: string
          project_id?: string | null
          room_id?: string | null
          room_name?: string | null
          service_order_id?: string | null
          step_key?: string | null
          storage_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_photos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_photos_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_photos_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          address: string | null
          checklist: Json
          client_id: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          notes: string | null
          property_type: string
          service_type: string
          status: string
          supply_type: string | null
          updated_at: string
          user_id: string
          voltage: string | null
        }
        Insert: {
          address?: string | null
          checklist?: Json
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          notes?: string | null
          property_type?: string
          service_type?: string
          status?: string
          supply_type?: string | null
          updated_at?: string
          user_id: string
          voltage?: string | null
        }
        Update: {
          address?: string | null
          checklist?: Json
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          notes?: string | null
          property_type?: string
          service_type?: string
          status?: string
          supply_type?: string | null
          updated_at?: string
          user_id?: string
          voltage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          area: number | null
          created_at: string
          distance_to_panel_m: number | null
          id: string
          length: number | null
          name: string
          notes: string | null
          panel_reference: string | null
          project_id: string
          user_id: string
          width: number | null
        }
        Insert: {
          area?: number | null
          created_at?: string
          distance_to_panel_m?: number | null
          id?: string
          length?: number | null
          name: string
          notes?: string | null
          panel_reference?: string | null
          project_id: string
          user_id: string
          width?: number | null
        }
        Update: {
          area?: number | null
          created_at?: string
          distance_to_panel_m?: number | null
          id?: string
          length?: number | null
          name?: string
          notes?: string | null
          panel_reference?: string | null
          project_id?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rooms_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      service_order_counters: {
        Row: {
          last_number: number
          user_id: string
          year: number
        }
        Insert: {
          last_number?: number
          user_id: string
          year: number
        }
        Update: {
          last_number?: number
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      service_order_events: {
        Row: {
          description: string | null
          event_type: string
          id: string
          metadata: Json
          occurred_at: string
          service_order_id: string
          user_id: string
        }
        Insert: {
          description?: string | null
          event_type: string
          id?: string
          metadata?: Json
          occurred_at?: string
          service_order_id: string
          user_id: string
        }
        Update: {
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json
          occurred_at?: string
          service_order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_order_events_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_orders: {
        Row: {
          budget_id: string | null
          client_id: string | null
          client_signature_data: string | null
          client_signature_name: string | null
          client_signed_at: string | null
          completed_services: Json
          created_at: string
          due_date: string | null
          electrician: string | null
          execution_checklist: Json
          id: string
          issued_at: string
          location: string | null
          occurrences: string | null
          os_number: string
          payment_method: string | null
          pending_items: string | null
          priority: string
          project_id: string | null
          service_description: string | null
          service_types: string | null
          status: string
          team: string | null
          technical_manager: string | null
          technical_notes: string | null
          updated_at: string
          user_id: string
          warranty_months: number
          warranty_terms: string | null
          work_id: string | null
          worker_signature_data: string | null
          worker_signature_name: string | null
          worker_signed_at: string | null
        }
        Insert: {
          budget_id?: string | null
          client_id?: string | null
          client_signature_data?: string | null
          client_signature_name?: string | null
          client_signed_at?: string | null
          completed_services?: Json
          created_at?: string
          due_date?: string | null
          electrician?: string | null
          execution_checklist?: Json
          id?: string
          issued_at?: string
          location?: string | null
          occurrences?: string | null
          os_number: string
          payment_method?: string | null
          pending_items?: string | null
          priority?: string
          project_id?: string | null
          service_description?: string | null
          service_types?: string | null
          status?: string
          team?: string | null
          technical_manager?: string | null
          technical_notes?: string | null
          updated_at?: string
          user_id: string
          warranty_months?: number
          warranty_terms?: string | null
          work_id?: string | null
          worker_signature_data?: string | null
          worker_signature_name?: string | null
          worker_signed_at?: string | null
        }
        Update: {
          budget_id?: string | null
          client_id?: string | null
          client_signature_data?: string | null
          client_signature_name?: string | null
          client_signed_at?: string | null
          completed_services?: Json
          created_at?: string
          due_date?: string | null
          electrician?: string | null
          execution_checklist?: Json
          id?: string
          issued_at?: string
          location?: string | null
          occurrences?: string | null
          os_number?: string
          payment_method?: string | null
          pending_items?: string | null
          priority?: string
          project_id?: string | null
          service_description?: string | null
          service_types?: string | null
          status?: string
          team?: string | null
          technical_manager?: string | null
          technical_notes?: string | null
          updated_at?: string
          user_id?: string
          warranty_months?: number
          warranty_terms?: string | null
          work_id?: string | null
          worker_signature_data?: string | null
          worker_signature_name?: string | null
          worker_signed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_orders_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_orders_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "work_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          price: number
          unit: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          price?: number
          unit?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          price?: number
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      work_expenses: {
        Row: {
          amount: number
          budget_id: string | null
          category: string
          client_id: string | null
          created_at: string
          description: string
          id: string
          notes: string | null
          project_id: string | null
          service_order_id: string | null
          spent_at: string
          updated_at: string
          user_id: string
          work_id: string | null
        }
        Insert: {
          amount?: number
          budget_id?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          project_id?: string | null
          service_order_id?: string | null
          spent_at?: string
          updated_at?: string
          user_id: string
          work_id?: string | null
        }
        Update: {
          amount?: number
          budget_id?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          project_id?: string | null
          service_order_id?: string | null
          spent_at?: string
          updated_at?: string
          user_id?: string
          work_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_expenses_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_expenses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_expenses_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_expenses_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "work_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      work_occurrences: {
        Row: {
          budget_id: string | null
          created_at: string
          description: string
          id: string
          kind: string
          occurred_at: string
          project_id: string | null
          responsible: string | null
          service_order_id: string | null
          updated_at: string
          user_id: string
          work_id: string | null
        }
        Insert: {
          budget_id?: string | null
          created_at?: string
          description: string
          id?: string
          kind?: string
          occurred_at?: string
          project_id?: string | null
          responsible?: string | null
          service_order_id?: string | null
          updated_at?: string
          user_id: string
          work_id?: string | null
        }
        Update: {
          budget_id?: string | null
          created_at?: string
          description?: string
          id?: string
          kind?: string
          occurred_at?: string
          project_id?: string | null
          responsible?: string | null
          service_order_id?: string | null
          updated_at?: string
          user_id?: string
          work_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_occurrences_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_occurrences_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_occurrences_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_occurrences_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "work_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      work_payments: {
        Row: {
          amount: number
          budget_id: string | null
          client_id: string | null
          created_at: string
          id: string
          method: string
          notes: string | null
          paid_at: string
          paid_time: string | null
          project_id: string | null
          service_order_id: string | null
          updated_at: string
          user_id: string
          work_id: string | null
        }
        Insert: {
          amount?: number
          budget_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          paid_time?: string | null
          project_id?: string | null
          service_order_id?: string | null
          updated_at?: string
          user_id: string
          work_id?: string | null
        }
        Update: {
          amount?: number
          budget_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          paid_time?: string | null
          project_id?: string | null
          service_order_id?: string | null
          updated_at?: string
          user_id?: string
          work_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_payments_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_payments_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_payments_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "work_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      work_receivables: {
        Row: {
          amount: number
          budget_id: string | null
          client_id: string | null
          created_at: string
          due_date: string
          id: string
          notes: string | null
          payment_id: string | null
          project_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          budget_id?: string | null
          client_id?: string | null
          created_at?: string
          due_date: string
          id?: string
          notes?: string | null
          payment_id?: string | null
          project_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          budget_id?: string | null
          client_id?: string | null
          created_at?: string
          due_date?: string
          id?: string
          notes?: string | null
          payment_id?: string | null
          project_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_receivables_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receivables_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receivables_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "work_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receivables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      work_schedules: {
        Row: {
          address: string | null
          assignee: string | null
          budget_id: string | null
          checklist: Json
          client_id: string | null
          created_at: string
          end_time: string | null
          finished_at: string | null
          id: string
          notes: string | null
          planned_minutes: number | null
          priority: string
          project_id: string | null
          scheduled_date: string
          service_type: string | null
          start_time: string | null
          started_at: string | null
          status: string
          timer_state: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          assignee?: string | null
          budget_id?: string | null
          checklist?: Json
          client_id?: string | null
          created_at?: string
          end_time?: string | null
          finished_at?: string | null
          id?: string
          notes?: string | null
          planned_minutes?: number | null
          priority?: string
          project_id?: string | null
          scheduled_date: string
          service_type?: string | null
          start_time?: string | null
          started_at?: string | null
          status?: string
          timer_state?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          assignee?: string | null
          budget_id?: string | null
          checklist?: Json
          client_id?: string | null
          created_at?: string
          end_time?: string | null
          finished_at?: string | null
          id?: string
          notes?: string | null
          planned_minutes?: number | null
          priority?: string
          project_id?: string | null
          scheduled_date?: string
          service_type?: string | null
          start_time?: string | null
          started_at?: string | null
          status?: string
          timer_state?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_schedules_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_schedules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_schedules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      work_time_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json
          note: string | null
          occurred_at: string
          reason: string | null
          user_id: string
          work_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json
          note?: string | null
          occurred_at?: string
          reason?: string | null
          user_id: string
          work_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json
          note?: string | null
          occurred_at?: string
          reason?: string | null
          user_id?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_time_events_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "work_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_budget_by_token: { Args: { _token: string }; Returns: Json }
      get_budget_by_token: { Args: { _token: string }; Returns: Json }
      next_service_order_number: { Args: never; Returns: string }
      record_budget_view: { Args: { _token: string }; Returns: undefined }
      reject_budget_by_token: {
        Args: { _reason?: string; _token: string }
        Returns: Json
      }
      request_change_by_token: {
        Args: { _message: string; _token: string }
        Returns: Json
      }
      sign_budget_by_token: {
        Args: {
          _ip?: string
          _name: string
          _signature: string
          _token: string
          _user_agent?: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
