export type RoleSlug = 'admin' | 'student' | 'hostel_manager' | 'sports_staff';

export interface Room {
  id: number;
  block: string;
  room_number: string;
  floor: number;
  room_type: 'AC' | 'NON_AC';
  capacity: number;
  occupied_count: number;
  available_beds: number;
  monthly_fee: number;
  status: 'AVAILABLE' | 'NEEDS_CLEANING' | 'MAINTENANCE';
  amenities?: string[];
  updated_at?: string;
  occupants?: Array<{
    id: number;
    name: string;
    student_id: string;
    email: string;
    phone?: string;
    department?: string;
  }>;
}

export interface TowerRoomSummary {
  tower: string;
  total_rooms: number;
  total_beds: number;
  occupied: number;
  vacant: number;
  ac_rooms: number;
  ac_vacant: number;
  non_ac_rooms: number;
  non_ac_vacant: number;
  needs_cleaning: number;
  maintenance: number;
}

export interface TowerAttendanceSummary {
  tower: string;
  total_students: number;
  present_today: number;
  absent_today: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: RoleSlug;
  role_name?: string;
  student_id?: string | null;
  staff_id?: string | null;
  phone?: string | null;
  department?: string | null;
  is_active: boolean;
  is_on_duty_today?: boolean;
  checked_in_at?: string | null;
  updated_at?: string;
  room?: Room | null;
  qr_passes?: {
    attendance: string | null;
  };
}

export interface StatusHistoryEntry {
  status: string;
  changed_by: string;
  role: string;
  note: string;
  timestamp: string;
}

export interface AttendanceEvent {
  id: number;
  event_code: string;
  student_user_id: number;
  scanner_label: string;
  status: 'PRESENT';
  token_type: 'ATTENDANCE';
  notes?: string | null;
  recorded_at: string;
  updated_at: string;
  student?: {
    id: number;
    name: string;
    student_id: string;
    room?: { block: string; room_number: string } | null;
  };
  recorded_by?: {
    id: number;
    name: string;
    staff_id?: string;
  };
}

export interface RoomChangeRequest {
  id: number;
  request_code: string;
  preferred_room_type: 'AC' | 'NON_AC';
  reason: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  review_notes?: string | null;
  status_history?: StatusHistoryEntry[];
  created_at: string;
  updated_at: string;
  student?: {
    id: number;
    name: string;
    student_id: string;
    email?: string;
    department?: string;
  };
  current_room?: Room | null;
  requested_room?: Room | null;
  reviewed_by?: {
    id: number;
    name: string;
    staff_id?: string;
  } | null;
}

export interface ServiceRequest {
  id: number;
  request_code: string;
  category: 'CLEANING' | 'ROOM_SERVICE';
  title: string;
  details: string;
  preferred_slot?: string | null;
  priority: 'NORMAL' | 'URGENT';
  status: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  staff_notes?: string | null;
  status_history?: StatusHistoryEntry[];
  created_at: string;
  updated_at: string;
  student?: {
    id: number;
    name: string;
    student_id: string;
    phone?: string;
  };
  room?: Room | null;
  assigned_to?: {
    id: number;
    name: string;
    staff_id?: string;
  } | null;
}

export interface FaqRequest {
  id: number;
  request_code: string;
  requester_name: string;
  requester_email: string;
  portal_role?: string | null;
  category: string;
  question: string;
  status: 'OPEN' | 'ANSWERED' | 'PUBLISHED';
  admin_answer?: string | null;
  answered_by?: {
    id: number;
    name: string;
    staff_id?: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface Court {
  id: number;
  code: string;
  name: string;
  sport_type: string;
  location: string;
  open_time: string;
  close_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
  maintenance_note?: string | null;
  updated_at?: string;
  reserved_slots?: Array<{
    start_time: string;
    end_time: string;
    status: string;
  }>;
}

export interface CourtBooking {
  id: number;
  booking_code: string;
  court_id: number;
  student_id_snapshot: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  purpose?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  review_notes?: string | null;
  created_at: string;
  updated_at: string;
  court?: Court;
  student?: {
    id: number;
    name: string;
    student_id: string;
    email?: string;
    department?: string;
  };
  reviewed_by?: {
    id: number;
    name: string;
    staff_id?: string;
  } | null;
}

export interface SportsEquipment {
  id: number;
  code: string;
  name: string;
  sport_type: string;
  total_quantity: number;
  available_quantity: number;
  condition_status: 'GOOD' | 'FAIR' | 'MAINTENANCE';
  updated_at?: string;
}

export interface EquipmentRental {
  id: number;
  rental_code: string;
  equipment_id: number;
  quantity: number;
  rental_date: string;
  due_at: string;
  returned_at?: string | null;
  status: 'PENDING' | 'APPROVED' | 'ISSUED' | 'RETURNED' | 'REJECTED' | 'CANCELLED';
  notes?: string | null;
  created_at: string;
  updated_at: string;
  equipment?: SportsEquipment;
  student?: {
    id: number;
    name: string;
    student_id: string;
    phone?: string;
  };
  reviewed_by?: {
    id: number;
    name: string;
    staff_id?: string;
  } | null;
}

export interface SearchResult {
  category: string;
  id: string;
  title: string;
  subtitle: string;
  route: string;
}
