import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import type { ChildColor } from '@/constants/theme';
import { dashboardKeys } from '@/hooks/use-dashboard';
import { useDeviceSettings } from '@/hooks/use-device-settings';
import { familyKeys, useChildren, useFamily } from '@/hooks/use-family';
import { requireToken, sessionKeys, signOut, useSession } from '@/hooks/use-session';
import { api, type Me } from '@/lib/api';
import { MAX_CHILDREN } from '@/lib/child';
import { confirm } from '@/lib/confirm';
import { errorMessage } from '@/lib/error-message';
import { KIND_LABELS } from '@/lib/feeding';
import { appVersion, openSitePage } from '@/lib/site';

export type ChildRowView = { id: string; name: string; color: ChildColor; kindLabel: string };

export type MemberRowView = {
  id: string; // 所属の ID
  name: string;
  owner: boolean;
  me: boolean;
  canRemove: boolean; // オーナーは、自分以外を外せる(F-FAM-6)
};

const memberName = (name: string | null) => name ?? '名前なし';

// 設定(ui-brief.md 5.4)。子ども、家族のメンバー、招待、この端末、アカウント、このアプリについて
export const useSettings = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();
  const family = useFamily();
  const children = useChildren();
  const myId = me?.user.id;
  const iAmOwner = me?.family?.role === 'owner';
  const memberCount = family.data?.members.length ?? 0;
  const { settings, update } = useDeviceSettings();
  const [notice, setNotice] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (membershipId: string) => api.removeMembership(requireToken(queryClient), membershipId),
  });

  const onRemoveMember = async (member: MemberRowView) => {
    const ok = await confirm({
      title: `${member.name}さんを、家族から外しますか？`,
      message: 'これまでの記録は、家族に残ります。',
      confirmLabel: '外す',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(member.id, { onSuccess: () => queryClient.invalidateQueries({ queryKey: familyKeys.detail }) });
  };

  const onLeave = async (member: MemberRowView) => {
    const last = memberCount <= 1;
    const ok = await confirm({
      title: '家族から抜けますか？',
      message: last
        ? 'あなたは最後の1人です。抜けると、子どもと記録がすべて消え、元に戻せません。'
        : 'この家族の記録は、見られなくなります。記録は家族に残ります。',
      confirmLabel: '抜ける',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(member.id, {
      // 家族がなくなると、ルートのガードが初回ガイドに切り替える
      onSuccess: () => {
        queryClient.setQueryData<Me>(sessionKeys.me, (current) => current && { ...current, family: null });
        [familyKeys.detail, familyKeys.children, dashboardKeys.all].forEach((queryKey) => queryClient.removeQueries({ queryKey }));
      },
    });
  };

  const signOutOthers = useMutation({
    mutationFn: () => api.signOutOthers(requireToken(queryClient)),
    onSuccess: () => setNotice('ほかの端末を、ログアウトしました。'),
  });

  const onSignOutOthers = async () => {
    setNotice(null);
    const ok = await confirm({
      title: 'ほかの端末を、ログアウトしますか？',
      message: 'この端末は、そのまま使えます。なくした端末や、手放した端末で使えなくするときに使います。',
      confirmLabel: 'ログアウトする',
      destructive: true,
    });
    if (ok) signOutOthers.mutate();
  };

  const deleteAccount = useMutation({
    mutationFn: () => api.deleteAccount(requireToken(queryClient)),
    // トークンを捨てると、ルートのガードが初回ガイドに戻す
    onSuccess: () => signOut(queryClient),
  });

  const onDeleteAccount = async () => {
    const last = memberCount <= 1;
    const ok = await confirm({
      title: 'アカウントを削除しますか？',
      message: last
        ? '家族はあなただけのため、子どもと記録もすべて消えます。元に戻せません。'
        : 'あなたが記録した授乳は家族に残り、「退会したユーザー」と表示されます。元に戻せません。',
      confirmLabel: '削除する',
      destructive: true,
    });
    if (ok) deleteAccount.mutate();
  };

  const accountFailure = signOutOthers.error ?? deleteAccount.error;

  const status: 'loading' | 'error' | 'ready' =
    family.data && children.data ? 'ready' : family.isError || children.isError ? 'error' : 'loading';

  return {
    status,
    onRetry: () => Promise.all([family.refetch(), children.refetch()]),
    familyName: family.data?.name ?? me?.family?.name ?? '',
    childRows: (children.data ?? []).map<ChildRowView>((child) => ({
      id: child.id,
      name: child.name,
      color: child.color,
      kindLabel: KIND_LABELS[child.default_feeding_kind],
    })),
    canAddChild: (children.data?.length ?? MAX_CHILDREN) < MAX_CHILDREN,
    onOpenChild: (id: string) => router.push({ pathname: '/settings/child/[id]', params: { id } }),
    onAddChild: () => router.push('/settings/child/new'),
    members: (family.data?.members ?? []).map<MemberRowView>((member) => {
      const mine = member.user.id === myId;
      return {
        id: member.id,
        name: memberName(member.user.name),
        owner: member.role === 'owner',
        me: mine,
        canRemove: iAmOwner && !mine,
      };
    }),
    onInvite: () => router.push('/settings/invite'),
    onRemoveMember,
    onLeave,
    // 端末をなくすと、戻せない(F-AUTH-4)。招待か、引き継ぎコードを勧める
    alone: memberCount === 1,
    removing: remove.isPending,
    autoOpenEditor: settings.autoOpenEditor,
    onChangeAutoOpenEditor: (value: boolean) => update({ autoOpenEditor: value }),
    nightScheme: settings.nightScheme,
    onChangeNightScheme: (value: boolean) => update({ nightScheme: value }),
    myName: me?.user.name ?? '',
    onEditName: () => router.push('/settings/name'),
    onTransfer: () => router.push('/settings/transfer'),
    onSignOutOthers,
    signingOutOthers: signOutOthers.isPending,
    onDeleteAccount,
    deletingAccount: deleteAccount.isPending,
    notice,
    error: remove.error ? errorMessage(remove.error) : null,
    accountError: accountFailure ? errorMessage(accountFailure) : null,
    onOpenSupport: () => openSitePage('support'),
    onOpenPrivacy: () => openSitePage('privacy'),
    onOpenTerms: () => openSitePage('terms'),
    appVersion: appVersion(),
  };
};
