
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "alerts": {
                  Row: {
                    "area_id": string | null,"created_at": string,"expires_at": string | null,"id": string,"message": string,"severity": Database["public"]['Enums']["alert_severity"],"status": Database["public"]['Enums']["content_status"],"title": string,"topic_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"message": string,"severity"?: Database["public"]['Enums']["alert_severity"],"status"?: Database["public"]['Enums']["content_status"],"title": string,"topic_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "area_id"?: string | null,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"message"?: string,"severity"?: Database["public"]['Enums']["alert_severity"],"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"topic_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alerts_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alerts_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"areas": {
                  Row: {
                    "created_at": string,"description": string | null,"display_order": number,"id": string,"image_path": string | null,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"display_order"?: number,"id"?: string,"image_path"?: string | null,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"display_order"?: number,"id"?: string,"image_path"?: string | null,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "category_type": Database["public"]['Enums']["category_type"],"created_at": string,"id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_type": Database["public"]['Enums']["category_type"],"created_at"?: string,"id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "category_type"?: Database["public"]['Enums']["category_type"],"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"enquiries": {
                  Row: {
                    "area_id": string | null,"created_at": string,"email": string,"enquiry_type": Database["public"]['Enums']["enquiry_type"],"event_date": string | null,"event_time": string | null,"id": string,"links": (string)[],"message": string | null,"name": string,"phone": string | null,"status": Database["public"]['Enums']["enquiry_status"],"subject": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"created_at"?: string,"email": string,"enquiry_type"?: Database["public"]['Enums']["enquiry_type"],"event_date"?: string | null,"event_time"?: string | null,"id"?: string,"links"?: (string)[],"message"?: string | null,"name": string,"phone"?: string | null,"status"?: Database["public"]['Enums']["enquiry_status"],"subject"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "area_id"?: string | null,"created_at"?: string,"email"?: string,"enquiry_type"?: Database["public"]['Enums']["enquiry_type"],"event_date"?: string | null,"event_time"?: string | null,"id"?: string,"links"?: (string)[],"message"?: string | null,"name"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["enquiry_status"],"subject"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiries_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    }
                  ]
                },"event_categories": {
                  Row: {
                    "category_id": string,"category_type": Database["public"]['Enums']["category_type"],"event_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"category_type"?: Database["public"]['Enums']["category_type"],"event_id": string
                  }
                  Update: {
                    "category_id"?: string,"category_type"?: Database["public"]['Enums']["category_type"],"event_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_categories_category_id_category_type_fkey"
      columns: ["category_id","category_type"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","category_type"]
    },{
      foreignKeyName: "event_categories_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "address": string | null,"area_id": string | null,"body": string | null,"created_at": string,"description": string | null,"end_time": string | null,"google_maps_url": string | null,"id": string,"image_path": string | null,"slug": string,"start_time": string,"status": Database["public"]['Enums']["content_status"],"ticket_url": string | null,"title": string,"updated_at": string,"venue_id": string | null,"venue_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"area_id"?: string | null,"body"?: string | null,"created_at"?: string,"description"?: string | null,"end_time"?: string | null,"google_maps_url"?: string | null,"id"?: string,"image_path"?: string | null,"slug": string,"start_time": string,"status"?: Database["public"]['Enums']["content_status"],"ticket_url"?: string | null,"title": string,"updated_at"?: string,"venue_id"?: string | null,"venue_name"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"area_id"?: string | null,"body"?: string | null,"created_at"?: string,"description"?: string | null,"end_time"?: string | null,"google_maps_url"?: string | null,"id"?: string,"image_path"?: string | null,"slug"?: string,"start_time"?: string,"status"?: Database["public"]['Enums']["content_status"],"ticket_url"?: string | null,"title"?: string,"updated_at"?: string,"venue_id"?: string | null,"venue_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_venue_id_fkey"
      columns: ["venue_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_categories": {
                  Row: {
                    "category_id": string,"category_type": Database["public"]['Enums']["category_type"],"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"category_type"?: Database["public"]['Enums']["category_type"],"place_id": string
                  }
                  Update: {
                    "category_id"?: string,"category_type"?: Database["public"]['Enums']["category_type"],"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_categories_category_id_category_type_fkey"
      columns: ["category_id","category_type"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","category_type"]
    },{
      foreignKeyName: "place_categories_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "address": string | null,"area_id": string,"body": string | null,"created_at": string,"description": string | null,"google_maps_url": string | null,"id": string,"image_path": string | null,"name": string,"noise_level": Database["public"]['Enums']["place_noise_level"] | null,"open_late_note": string | null,"pet_friendly": boolean | null,"plugs": boolean | null,"price_range": Database["public"]['Enums']["place_price_range"] | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"step_free": boolean | null,"updated_at": string,"wifi": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"area_id": string,"body"?: string | null,"created_at"?: string,"description"?: string | null,"google_maps_url"?: string | null,"id"?: string,"image_path"?: string | null,"name": string,"noise_level"?: Database["public"]['Enums']["place_noise_level"] | null,"open_late_note"?: string | null,"pet_friendly"?: boolean | null,"plugs"?: boolean | null,"price_range"?: Database["public"]['Enums']["place_price_range"] | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"step_free"?: boolean | null,"updated_at"?: string,"wifi"?: boolean | null
                  }
                  Update: {
                    "address"?: string | null,"area_id"?: string,"body"?: string | null,"created_at"?: string,"description"?: string | null,"google_maps_url"?: string | null,"id"?: string,"image_path"?: string | null,"name"?: string,"noise_level"?: Database["public"]['Enums']["place_noise_level"] | null,"open_late_note"?: string | null,"pet_friendly"?: boolean | null,"plugs"?: boolean | null,"price_range"?: Database["public"]['Enums']["place_price_range"] | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"step_free"?: boolean | null,"updated_at"?: string,"wifi"?: boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string,"singleton": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"id": string,"singleton"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string,"singleton"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"reset_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits": number,"key": string,"reset_at": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"reset_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stories": {
                  Row: {
                    "area_id": string | null,"author_id": string | null,"content": string,"cover_image_path": string | null,"created_at": string,"excerpt": string | null,"id": string,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"title": string,"topic_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"author_id"?: string | null,"content"?: string,"cover_image_path"?: string | null,"created_at"?: string,"excerpt"?: string | null,"id"?: string,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"topic_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "area_id"?: string | null,"author_id"?: string | null,"content"?: string,"cover_image_path"?: string | null,"created_at"?: string,"excerpt"?: string | null,"id"?: string,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"topic_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stories_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stories_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stories_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"topics": {
                  Row: {
                    "created_at": string,"display_order": number,"id": string,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_order"?: number,"id"?: string,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_order"?: number,"id"?: string,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_save_tagged_item":
{ Args: { "p_category_ids": (string)[],"p_id": string,"p_table": string,"p_values": Json }; Returns: string
                           },
"rate_limit_hit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: {
              "allowed": boolean,"retry_after_seconds": number
            }[]
                           }
          }
          Enums: {
            "alert_severity": "info"|"warning"|"critical","category_type": "place"|"event","content_status": "draft"|"published"|"archived","enquiry_status": "new"|"in_review"|"closed","enquiry_type": "place"|"event"|"news"|"other","place_noise_level": "quiet"|"buzzy"|"loud","place_price_range": "Free"|"Under ₹200"|"₹200-500"|"₹500+"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "alert_severity": ["info", "warning", "critical"],"category_type": ["place", "event"],"content_status": ["draft", "published", "archived"],"enquiry_status": ["new", "in_review", "closed"],"enquiry_type": ["place", "event", "news", "other"],"place_noise_level": ["quiet", "buzzy", "loud"],"place_price_range": ["Free", "Under ₹200", "₹200-500", "₹500+"]
          }
        }
} as const
