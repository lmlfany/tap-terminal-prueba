export interface User {
  id: string;
  code: string;
  name: string;
  email: string;
  phone?: string | null;
  photo_url?: string | null;
  profiles?: { id: string; code: string; name: string }[];
}

/** Datos que el usuario puede editar de su propia cuenta. */
export interface AccountPayload {
  name: string;
  phone: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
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
