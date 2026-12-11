import { errorText, useAutoRenewMutation } from '@/shared/api';
import { Alert, Button } from '@/shared/ui';

/**
 * Включить или отключить автопродление. cancelAtPeriodEnd — продление сейчас отключено.
 * Кошелёк (дата и надпись на кнопке) перечитается сам — мутация инвалидирует тег Wallet.
 */
export function AutoRenewButton({ cancelAtPeriodEnd }: { cancelAtPeriodEnd: boolean }) {
  const [toggle, { isLoading, error }] = useAutoRenewMutation();
  return (
    <>
      <Button disabled={isLoading} onClick={() => void toggle(cancelAtPeriodEnd)}>
        {cancelAtPeriodEnd ? 'Включить автопродление' : 'Отключить автопродление'}
      </Button>
      {error && <Alert>{errorText(error)}</Alert>}
    </>
  );
}
