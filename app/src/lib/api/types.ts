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

// 授乳の記録(design.md 3.3)
export type FeedingKind = 'formula' | 'breast' | 'mixed';

export type Feeding = {
  id: string;
  operation_id: string; // 「全員」で記録したときの束ね
  child_id: string;
  fed_at: string;
  kind: FeedingKind;
  amount_ml: number | null;
  deleted: boolean;
  recorded_by: { id: string; name: string | null } | null; // 退会した人の記録は null
};

export type AmountSuggestion = { last_ml: number | null; frequent_ml: number[] };

export type DashboardChild = {
  id: string;
  name: string;
  birthday: string | null;
  color: 'blue' | 'pink' | 'green' | 'orange' | 'purple' | 'yellow';
  position: number;
  default_feeding_kind: FeedingKind;
  last_feeding: Feeding | null;
  amount_suggestions: Partial<Record<FeedingKind, AmountSuggestion>>;
};

export type Dashboard = {
  server_time: string;
  children: DashboardChild[];
  recent_feedings: Feeding[]; // 直近24時間、新しい順
  cursor: string | null;
};

export type NewFeeding = {
  client_request_id: string; // タップごとに作り、再送では同じ値を使う
  child_ids: string[];
  fed_at: string;
  kind?: FeedingKind; // 省略すると、子どもごとの「いつもの種類」
};

export type DuplicateWarning = {
  code: 'possibly_duplicate';
  child_id: string;
  by: { name: string | null };
  seconds_ago: number;
};

export type FeedingResult = { operation_id: string; feedings: Feeding[]; warnings: DuplicateWarning[] };
