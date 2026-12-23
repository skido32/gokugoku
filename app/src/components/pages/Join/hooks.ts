import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { enterFamily, recoverJoinedFamily, requireToken } from '@/hooks/use-session';
import { api, isApiError } from '@/lib/api';
import { normalizeCode } from '@/lib/code';
import { errorMessage } from '@/lib/error-message';
import { INVITATION_CODE_LENGTH } from '@/lib/invitation';

const INVALID_CODE = 'コードが正しくないか、期限(7日間)が切れています。パートナーに、もう一度発行してもらってください。';

function joinErrorMessage(error: unknown): string {
  if (isApiError(error, 'invalid_code')) return INVALID_CODE;
  if (isApiError(error, 'family_full')) return 'この家族は、すでに上限の6人が参加しています。招待した方に伝えて、誰かに抜けてもらってください。';
  return errorMessage(error);
}

// 初回③ 招待コードで参加(ui-brief.md 5.2, 5.5)。
// コードを入れると、参加する前に家族名と招待した人を見せる。参加するとホームに切り替わる。
// 招待リンクから開いたときは、コードが入った状態で始める
export const useJoin = (initialCode = '') => {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(() => normalizeCode(initialCode, INVITATION_CODE_LENGTH));

  const preview = useMutation({
    mutationFn: (value: string) => api.previewInvitation(requireToken(queryClient), value),
  });
  const accept = useMutation({
    mutationFn: async (value: string) => {
      const token = requireToken(queryClient);
      return api.acceptInvitation(token, value).catch((error) => recoverJoinedFamily(token, error));
    },
    onSuccess: (family) => enterFamily(queryClient, family),
  });

  // 招待リンクから来たときは、コードを自動で確かめる(design.md 5.3)。使えなければ、コードを入れたまま理由を出す
  const [linkedCode] = useState(() => (code.length === INVITATION_CODE_LENGTH ? code : null));
  const { mutate: runPreview } = preview;
  useEffect(() => {
    if (linkedCode !== null) runPreview(linkedCode);
  }, [linkedCode, runPreview]);

  const confirming = preview.data !== undefined;

  return {
    code,
    length: INVITATION_CODE_LENGTH,
    onChangeCode: (text: string) => {
      setCode(normalizeCode(text, INVITATION_CODE_LENGTH));
      preview.reset();
    },
    canPreview: code.length === INVITATION_CODE_LENGTH,
    previewing: preview.isPending,
    onPreview: () => {
      if (code.length === INVITATION_CODE_LENGTH) preview.mutate(code);
    },
    // 参加の確認(家族名と招待した人)
    invitation: preview.data
      ? {
          familyName: preview.data.family.name,
          invitedBy: preview.data.invited_by?.name ?? null,
          membersCount: preview.data.family.members_count,
        }
      : null,
    joining: accept.isPending,
    onJoin: () => accept.mutate(code),
    error: confirming
      ? accept.error && joinErrorMessage(accept.error)
      : preview.error && joinErrorMessage(preview.error),
    onBack: () => {
      if (confirming) {
        preview.reset();
        accept.reset();
      } else {
        router.back();
      }
    },
  };
};
