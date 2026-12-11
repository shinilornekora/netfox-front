import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { errorText, useRefundOrderMutation } from '@/shared/api';
import type { Order } from '@/shared/api/types';
import { formatMoney } from '@/shared/lib/format';
import { Alert, Button, Modal, TextArea } from '@/shared/ui';

/**
 * «Вернуть» у оплаченного заказа: окно с причиной и подтверждением.
 * Выручка и заказы перечитаются сами — мутация инвалидирует теги Orders и Revenue.
 */
export function RefundButton({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const [refund, { isLoading, error, reset: resetMutation }] = useRefundOrderMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ reason: string }>({ defaultValues: { reason: '' } });

  const close = () => {
    setOpen(false);
    reset();
    resetMutation();
  };
  const onSubmit = ({ reason }: { reason: string }) =>
    refund({ id: order.id, reason: reason.trim() })
      .unwrap()
      .then(close)
      .catch(() => undefined);

  return (
    <>
      <Button small onClick={() => setOpen(true)}>
        Вернуть
      </Button>
      {open && (
        <Modal title="Возврат денег" onClose={close}>
          <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
            <p>
              Вернуть {formatMoney(order.amount_kopecks)} за «
              {order.kind === 'subscription' ? 'подписку' : order.title_name}»? Доступ зрителя будет отозван.
            </p>
            {error && <Alert>{errorText(error)}</Alert>}
            <TextArea
              label="Причина возврата"
              {...register('reason', {
                required: 'Укажите причину возврата',
                validate: (v) => v.trim().length >= 5 || 'Причина — от 5 символов',
                maxLength: { value: 500, message: 'Причина — не длиннее 500 символов' },
              })}
              error={errors.reason?.message}
            />
            <div className="row">
              <Button type="submit" variant="danger" disabled={isLoading}>
                Вернуть деньги
              </Button>
              <Button onClick={close}>Отмена</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
