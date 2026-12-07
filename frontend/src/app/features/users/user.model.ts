export interface UserProfile {
  id: string;
  code: string;
  name: string;
}

export interface UserItem {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string | null;
  photo_url: string | null;
  profiles?: UserProfile[];
  created_at: string;
}

export interface UserPayload {
  name: string;
  email: string;
  phone: string;
  profile_ids: string[];
  photo: File | null;
}
