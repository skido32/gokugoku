// API の応答の型(design.md 3.3)
export type User = { id: string; name: string | null };

export type Me = {
  user: User;
  family: { id: string; name: string; role: 'owner' | 'member' } | null;
};

export type Account = { token: string; user: User };
