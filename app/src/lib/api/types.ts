// API の応答の型(design.md 3.3)
export type User = { id: string; name: string | null };

export type Role = 'owner' | 'member';

export type Me = {
  user: User;
  family: { id: string; name: string; role: Role } | null;
};

export type Account = { token: string; user: User };

export type Family = {
  id: string;
  name: string;
  time_zone: string;
  members: { id: string; role: Role; user: { id: string; name: string | null } }[];
};

export type NewFamily = {
  name: string;
  time_zone: string;
  children: { name: string }[];
};

export type Invitation = { code: string; expires_at: string };

export type InvitationPreview = {
  family: { name: string; members_count: number };
  invited_by: { name: string | null } | null; // 招待した人が退会していれば null
};
