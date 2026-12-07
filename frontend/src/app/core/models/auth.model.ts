export interface User {
  id: string;
  code: string;
  name: string;
  email: string;
  phone?: string | null;
  photo_url?: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
  sections: string[];
}

export interface MeResponse {
  user: User;
  sections: string[];
}
