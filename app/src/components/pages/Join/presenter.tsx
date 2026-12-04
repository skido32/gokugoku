import type { FC } from 'react';

import { CodeForm, type CodeFormProps } from './CodeForm';
import { Confirm, type ConfirmProps } from './Confirm';

type Props = CodeFormProps & Omit<ConfirmProps, 'invitation'> & { invitation: ConfirmProps['invitation'] | null };

// コードを確かめるまでは入力、確かめたら参加の確認を出す
export const JoinPresenter: FC<Props> = ({ invitation, ...props }) =>
  invitation ? <Confirm {...props} invitation={invitation} /> : <CodeForm {...props} />;
