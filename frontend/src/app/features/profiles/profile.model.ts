export interface Section {
  key: string;
  name: string;
}

export interface Profile {
  id: string;
  code: string;
  name: string;
  sections: Section[];
  created_at: string;
}

export interface ProfilePayload {
  name: string;
  sections: string[];
}
