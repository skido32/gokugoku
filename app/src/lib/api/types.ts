// API の応答の型(design.md 3.3)
export type User = { id: string; name: string | null };

export type Me = {
  user: User;
  family: { id: string; name: string } | null;
};

export type Account = { token: string; user: User };

export type Family = {
  id: string;
  name: string;
  time_zone: string;
  // last_used_at: その人の端末が最後に使った時刻。1日単位でしか更新しないため、最大1日古い(F-FAM-6)
  members: { id: string; user: { id: string; name: string | null }; last_used_at: string | null }[];
};

export type NewFamily = {
  name: string;
  time_zone: string;
  children: { name: string; default_feeding_kind?: FeedingKind }[]; // 種類を省くと、ミルク
};

export type Invitation = { code: string; expires_at: string };

export type TransferCode = { code: string; expires_at: string }; // 24時間有効、1回だけ(F-AUTH-3)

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

export type Child = {
  id: string;
  name: string;
  color: 'blue' | 'pink' | 'green' | 'orange' | 'purple' | 'yellow';
  position: number; // 0 から。家族の中で重ならない
  default_feeding_kind: FeedingKind; // いつもの種類(F-CHILD-5)
};

// 子どもの登録・更新で送る項目。並び順を変えると、移動先の子と入れ替わる(F-CHILD-4)
export type ChildChanges = Partial<Pick<Child, 'name' | 'color' | 'default_feeding_kind' | 'position'>>;

export type DashboardChild = Child & {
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
