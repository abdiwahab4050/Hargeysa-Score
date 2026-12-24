
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activity_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_name": string,"actor_role": string,"affected_record": string,"category": Database["public"]['Enums']["activity_category"],"created_at": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_name": string,"actor_role": string,"affected_record": string,"category": Database["public"]['Enums']["activity_category"],"created_at"?: string,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_name"?: string,"actor_role"?: string,"affected_record"?: string,"category"?: Database["public"]['Enums']["activity_category"],"created_at"?: string,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "author_name": string,"category": Database["public"]['Enums']["announcement_category"],"competition_id": string,"content": string,"created_at": string,"fixture_id": string | null,"id": string,"published_at": string | null,"status": Database["public"]['Enums']["announcement_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"category": Database["public"]['Enums']["announcement_category"],"competition_id": string,"content": string,"created_at"?: string,"fixture_id"?: string | null,"id"?: string,"published_at"?: string | null,"status"?: Database["public"]['Enums']["announcement_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_name"?: string,"category"?: Database["public"]['Enums']["announcement_category"],"competition_id"?: string,"content"?: string,"created_at"?: string,"fixture_id"?: string | null,"id"?: string,"published_at"?: string | null,"status"?: Database["public"]['Enums']["announcement_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcements_fixture_id_fkey"
      columns: ["fixture_id"]
isOneToOne: false
      referencedRelation: "fixtures"
      referencedColumns: ["id"]
    }
                  ]
                },"coaches": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"phone": string | null,"role": Database["public"]['Enums']["coach_role"],"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"phone"?: string | null,"role": Database["public"]['Enums']["coach_role"],"team_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["coach_role"],"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coaches_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"competition_districts": {
                  Row: {
                    "competition_id": string,"district_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "competition_id": string,"district_id": string
                  }
                  Update: {
                    "competition_id"?: string,"district_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "competition_districts_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "competition_districts_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    }
                  ]
                },"competition_managers": {
                  Row: {
                    "competition_id": string,"manager_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "competition_id": string,"manager_id": string
                  }
                  Update: {
                    "competition_id"?: string,"manager_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "competition_managers_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "competition_managers_manager_id_fkey"
      columns: ["manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"competitions": {
                  Row: {
                    "created_at": string,"description": string,"end_date": string,"format": Database["public"]['Enums']["competition_format"],"id": string,"name": string,"season": string,"start_date": string,"status": Database["public"]['Enums']["competition_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"end_date": string,"format": Database["public"]['Enums']["competition_format"],"id"?: string,"name": string,"season": string,"start_date": string,"status"?: Database["public"]['Enums']["competition_status"]
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"end_date"?: string,"format"?: Database["public"]['Enums']["competition_format"],"id"?: string,"name"?: string,"season"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["competition_status"]
                  }
                  Relationships: [
                    
                  ]
                },"disciplinary_records": {
                  Row: {
                    "card_type": Database["public"]['Enums']["card_type"],"competition_id": string,"created_at": string,"fixture_id": string,"id": string,"incident_date": string,"jersey_number": string | null,"minute": number,"player_name": string,"reason": string | null,"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_type": Database["public"]['Enums']["card_type"],"competition_id": string,"created_at"?: string,"fixture_id": string,"id"?: string,"incident_date": string,"jersey_number"?: string | null,"minute": number,"player_name": string,"reason"?: string | null,"team_id": string
                  }
                  Update: {
                    "card_type"?: Database["public"]['Enums']["card_type"],"competition_id"?: string,"created_at"?: string,"fixture_id"?: string,"id"?: string,"incident_date"?: string,"jersey_number"?: string | null,"minute"?: number,"player_name"?: string,"reason"?: string | null,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "disciplinary_records_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "disciplinary_records_fixture_id_fkey"
      columns: ["fixture_id"]
isOneToOne: false
      referencedRelation: "fixtures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "disciplinary_records_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"districts": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"name": string,"region": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"name": string,"region"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"name"?: string,"region"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fixtures": {
                  Row: {
                    "away_penalties": number | null,"away_score": number | null,"away_team_id": string,"change_reason": string | null,"competition_id": string,"created_at": string,"home_penalties": number | null,"home_score": number | null,"home_team_id": string,"id": string,"kickoff_at": string,"lineup": Json | null,"match_notes": string | null,"motm_jersey": string | null,"motm_name": string | null,"motm_team_id": string | null,"referee": string | null,"round": string,"slot": unknown,"stadium_id": string,"stage": Database["public"]['Enums']["match_stage"],"status": Database["public"]['Enums']["match_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "away_penalties"?: number | null,"away_score"?: number | null,"away_team_id": string,"change_reason"?: string | null,"competition_id": string,"created_at"?: string,"home_penalties"?: number | null,"home_score"?: number | null,"home_team_id": string,"id"?: string,"kickoff_at": string,"lineup"?: Json | null,"match_notes"?: string | null,"motm_jersey"?: string | null,"motm_name"?: string | null,"motm_team_id"?: string | null,"referee"?: string | null,"round": string,"slot": unknown,"stadium_id": string,"stage": Database["public"]['Enums']["match_stage"],"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string
                  }
                  Update: {
                    "away_penalties"?: number | null,"away_score"?: number | null,"away_team_id"?: string,"change_reason"?: string | null,"competition_id"?: string,"created_at"?: string,"home_penalties"?: number | null,"home_score"?: number | null,"home_team_id"?: string,"id"?: string,"kickoff_at"?: string,"lineup"?: Json | null,"match_notes"?: string | null,"motm_jersey"?: string | null,"motm_name"?: string | null,"motm_team_id"?: string | null,"referee"?: string | null,"round"?: string,"slot"?: unknown,"stadium_id"?: string,"stage"?: Database["public"]['Enums']["match_stage"],"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fixtures_away_team_id_competition_id_fkey"
      columns: ["away_team_id","competition_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id","competition_id"]
    },{
      foreignKeyName: "fixtures_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fixtures_home_team_id_competition_id_fkey"
      columns: ["home_team_id","competition_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id","competition_id"]
    },{
      foreignKeyName: "fixtures_motm_team_id_fkey"
      columns: ["motm_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fixtures_stadium_id_fkey"
      columns: ["stadium_id"]
isOneToOne: false
      referencedRelation: "stadiums"
      referencedColumns: ["id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "fixture_id": string,"id": string,"minute": number,"player_name": string,"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "fixture_id": string,"id"?: string,"minute": number,"player_name": string,"team_id": string
                  }
                  Update: {
                    "fixture_id"?: string,"id"?: string,"minute"?: number,"player_name"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goals_fixture_id_fkey"
      columns: ["fixture_id"]
isOneToOne: false
      referencedRelation: "fixtures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goals_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"manager_districts": {
                  Row: {
                    "district_id": string,"manager_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "district_id": string,"manager_id": string
                  }
                  Update: {
                    "district_id"?: string,"manager_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "manager_districts_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "manager_districts_manager_id_fkey"
      columns: ["manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"last_password_reset": string | null,"phone": string,"role": Database["public"]['Enums']["staff_role"],"status": Database["public"]['Enums']["account_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id": string,"last_password_reset"?: string | null,"phone"?: string,"role": Database["public"]['Enums']["staff_role"],"status"?: Database["public"]['Enums']["account_status"]
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"last_password_reset"?: string | null,"phone"?: string,"role"?: Database["public"]['Enums']["staff_role"],"status"?: Database["public"]['Enums']["account_status"]
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_ends_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits": number,"key": string,"window_ends_at": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_ends_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stadium_contacts": {
                  Row: {
                    "email": string,"full_name": string,"phone": string,"stadium_id": string,"status": Database["public"]['Enums']["account_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email"?: string,"full_name": string,"phone"?: string,"stadium_id": string,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Update: {
                    "email"?: string,"full_name"?: string,"phone"?: string,"stadium_id"?: string,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stadium_contacts_stadium_id_fkey"
      columns: ["stadium_id"]
isOneToOne: true
      referencedRelation: "stadiums"
      referencedColumns: ["id"]
    }
                  ]
                },"stadiums": {
                  Row: {
                    "capacity": number,"created_at": string,"district_id": string,"floodlights": boolean,"id": string,"location": string,"name": string,"status": Database["public"]['Enums']["stadium_status"],"surface": Database["public"]['Enums']["playing_surface"]
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number,"created_at"?: string,"district_id": string,"floodlights"?: boolean,"id"?: string,"location"?: string,"name": string,"status"?: Database["public"]['Enums']["stadium_status"],"surface"?: Database["public"]['Enums']["playing_surface"]
                  }
                  Update: {
                    "capacity"?: number,"created_at"?: string,"district_id"?: string,"floodlights"?: boolean,"id"?: string,"location"?: string,"name"?: string,"status"?: Database["public"]['Enums']["stadium_status"],"surface"?: Database["public"]['Enums']["playing_surface"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "stadiums_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    }
                  ]
                },"suspension_rules": {
                  Row: {
                    "competition_id": string,"notes": string,"red_ban_matches": number,"updated_at": string,"yellow_ban_matches": number,"yellow_card_threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "competition_id": string,"notes"?: string,"red_ban_matches"?: number,"updated_at"?: string,"yellow_ban_matches"?: number,"yellow_card_threshold"?: number
                  }
                  Update: {
                    "competition_id"?: string,"notes"?: string,"red_ban_matches"?: number,"updated_at"?: string,"yellow_ban_matches"?: number,"yellow_card_threshold"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "suspension_rules_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: true
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    }
                  ]
                },"system_settings": {
                  Row: {
                    "auto_publish_fixture_changes": boolean,"current_season": string,"id": boolean,"match_duration_minutes": number,"max_players_per_team": number,"min_buffer_minutes": number,"min_players_per_team": number,"public_portal_enabled": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_publish_fixture_changes"?: boolean,"current_season"?: string,"id"?: boolean,"match_duration_minutes"?: number,"max_players_per_team"?: number,"min_buffer_minutes"?: number,"min_players_per_team"?: number,"public_portal_enabled"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "auto_publish_fixture_changes"?: boolean,"current_season"?: string,"id"?: boolean,"match_duration_minutes"?: number,"max_players_per_team"?: number,"min_buffer_minutes"?: number,"min_players_per_team"?: number,"public_portal_enabled"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"teams": {
                  Row: {
                    "competition_id": string,"created_at": string,"district_id": string,"division": Database["public"]['Enums']["team_division"],"group_name": string | null,"id": string,"logo_path": string | null,"logo_primary": string,"logo_secondary": string,"name": string,"registration_date": string,"short_code": string,"squad": Json | null,"status": Database["public"]['Enums']["team_status"],"total_players": number
                  }
                  ComputedFields: never
                  Insert: {
                    "competition_id": string,"created_at"?: string,"district_id": string,"division"?: Database["public"]['Enums']["team_division"],"group_name"?: string | null,"id"?: string,"logo_path"?: string | null,"logo_primary"?: string,"logo_secondary"?: string,"name": string,"registration_date"?: string,"short_code": string,"squad"?: Json | null,"status"?: Database["public"]['Enums']["team_status"],"total_players": number
                  }
                  Update: {
                    "competition_id"?: string,"created_at"?: string,"district_id"?: string,"division"?: Database["public"]['Enums']["team_division"],"group_name"?: string | null,"id"?: string,"logo_path"?: string | null,"logo_primary"?: string,"logo_secondary"?: string,"name"?: string,"registration_date"?: string,"short_code"?: string,"squad"?: Json | null,"status"?: Database["public"]['Enums']["team_status"],"total_players"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "check_fixture_conflicts":
{ Args: { "p_away_team_id": string,"p_fixture_id"?: string,"p_home_team_id": string,"p_kickoff_at": string,"p_stadium_id": string }; Returns: Json
                           },
"confirm_match_result":
{ Args: { "p_fixture_id": string,"p_result": Json }; Returns: undefined
                           },
"create_fixtures":
{ Args: { "p_competition_id": string,"p_fixtures": Json,"p_groups"?: Json }; Returns: number
                           },
"hit_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_system_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"manages_competition":
{ Args: { "p_competition_id": string }; Returns: boolean
                           },
"manages_team":
{ Args: { "p_team_id": string }; Returns: boolean
                           },
"public_portal_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"save_competition":
{ Args: { "p_data": Json,"p_id": string }; Returns: string
                           },
"save_manager":
{ Args: { "p_data": Json,"p_id": string,"p_is_new": boolean }; Returns: undefined
                           },
"save_stadium":
{ Args: { "p_contact": Json,"p_id": string,"p_stadium": Json }; Returns: string
                           },
"save_team":
{ Args: { "p_team": Json,"p_team_id": string }; Returns: string
                           },
"stadium_bookings":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "ends_at": string,"stadium_id": string,"starts_at": string
            }[]
                           },
"update_fixture_schedule":
{ Args: { "p_change_reason": string,"p_fixture_id": string,"p_kickoff_at": string,"p_lineup": Json,"p_publish": boolean,"p_referee": string,"p_stadium_id": string,"p_status": Database["public"]['Enums']["match_status"] }; Returns: undefined
                           },
"write_activity":
{ Args: { "p_action": string,"p_category": Database["public"]['Enums']["activity_category"],"p_record": string }; Returns: undefined
                           }
          }
          Enums: {
            "account_status": "Active"|"Suspended"|"Inactive","activity_category": "Manager"|"Stadium"|"Competition"|"Team"|"Fixture"|"Result"|"Discipline"|"Announcement"|"System","announcement_category": "Competition Opening"|"Registration Deadline"|"League Regulations"|"Matchday"|"League Decision"|"Emergency"|"Fixture Change","announcement_status": "Draft"|"Published","card_type": "Yellow"|"Red","coach_role": "Head Coach"|"Assistant Coach","competition_format": "Round-Robin"|"Knockout"|"Group + Knockout","competition_status": "Active"|"Registration Open"|"Upcoming"|"Completed","match_stage": "Round-Robin"|"Group Stage"|"Knockout","match_status": "Scheduled"|"Upcoming"|"Live"|"Played"|"Postponed"|"Cancelled","playing_surface": "Natural Turf"|"Hybrid Grass"|"FIFA Pro Turf","stadium_status": "Operational"|"Maintenance"|"Reserved","staff_role": "system_admin"|"league_manager","team_division": "Division 1"|"Division 2"|"Division 3","team_status": "Pending"|"Approved"|"Rejected"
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
  "public": {
          Enums: {
            "account_status": ["Active", "Suspended", "Inactive"],"activity_category": ["Manager", "Stadium", "Competition", "Team", "Fixture", "Result", "Discipline", "Announcement", "System"],"announcement_category": ["Competition Opening", "Registration Deadline", "League Regulations", "Matchday", "League Decision", "Emergency", "Fixture Change"],"announcement_status": ["Draft", "Published"],"card_type": ["Yellow", "Red"],"coach_role": ["Head Coach", "Assistant Coach"],"competition_format": ["Round-Robin", "Knockout", "Group + Knockout"],"competition_status": ["Active", "Registration Open", "Upcoming", "Completed"],"match_stage": ["Round-Robin", "Group Stage", "Knockout"],"match_status": ["Scheduled", "Upcoming", "Live", "Played", "Postponed", "Cancelled"],"playing_surface": ["Natural Turf", "Hybrid Grass", "FIFA Pro Turf"],"stadium_status": ["Operational", "Maintenance", "Reserved"],"staff_role": ["system_admin", "league_manager"],"team_division": ["Division 1", "Division 2", "Division 3"],"team_status": ["Pending", "Approved", "Rejected"]
          }
        }
} as const
