import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useDeleteTitleMutation, usePublishTitleMutation, useWithdrawTitleMutation } from '@/shared/api';
import type { Title } from '@/shared/api/types';
import { pathTo } from '@/shared/constants';
import { titleStatusLabel } from '@/shared/lib/format';
import { Badge, Button, Card, Modal, TextArea } from '@/shared/ui';

/**
 * Статус тайтла и действия модерации: опубликовать, снять с показа, удалить черновик.
 * Каждое действие несёт revision: если тайтл поправили в другой вкладке, сервер ответит 409.
 * Результат и ошибку показывает страница редактора: onNotice / onError.
 */
export function ModerationBar({
  title,
  onDeleted,
  onNotice,
  onError,
}: {
  title: Title;
  onDeleted: () => void;
  onNotice: (text: string) => void;
  onError: (e: unknown) => void;
}) {
  const [publish] = usePublishTitleMutation();
  const [withdraw] = useWithdrawTitleMutation();
  const [remove] = useDeleteTitleMutation();
  const [withdrawing, setWithdrawing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = { id: title.id, revision: title.revision };

  return (
    <>
      <Card as="section" className="row-between">
        <div className="row">
          <Badge tone={title.status === 'published' ? 'ok' : title.status === 'draft' ? 'info' : 'warn'}>
            {titleStatusLabel[title.status]}
          </Badge>
          <span className="muted">ревизия {title.revision}</span>
          {title.withdraw_reason && <span className="muted">Причина: {title.withdraw_reason}</span>}
        </div>
        <div className="row">
          {title.status !== 'published' && (
            <Button
              variant="primary"
              onClick={() =>
                publish(ref)
                  .unwrap()
                  .then(() => onNotice('Опубликовано — тайтл появился на витрине'))
                  .catch(onError)
              }
            >
              Опубликовать
            </Button>
          )}
          {title.status === 'published' && (
            <Button onClick={() => setWithdrawing(true)}>Снять с показа</Button>
          )}
          {title.status === 'published' && (
            <Link to={pathTo.title(title.id)} className="neu-btn">
              На витрине
            </Link>
          )}
          {title.status === 'draft' && (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              Удалить
            </Button>
          )}
        </div>
      </Card>

      {withdrawing && (
        <WithdrawDialog
          onClose={() => setWithdrawing(false)}
          onSubmit={(reason) =>
            withdraw({ ...ref, reason })
              .unwrap()
              .then(() => {
                setWithdrawing(false);
                onNotice('Снят с показа');
              })
              .catch(onError)
          }
        />
      )}
      {confirmDelete && (
        <Modal title="Удалить черновик?" onClose={() => setConfirmDelete(false)}>
          <p>«{title.name}» будет удалён без возможности восстановления.</p>
          <div className="row">
            <Button
              variant="danger"
              onClick={() =>
                remove(title.id)
                  .unwrap()
                  .then(onDeleted)
                  .catch((e: unknown) => {
                    setConfirmDelete(false);
                    onError(e);
                  })
              }
            >
              Удалить
            </Button>
            <Button onClick={() => setConfirmDelete(false)}>Отмена</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function WithdrawDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (r: string) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ reason: string }>({ defaultValues: { reason: '' } });
  return (
    <Modal title="Снять с показа" onClose={onClose}>
      <form className="stack" onSubmit={handleSubmit((v) => onSubmit(v.reason.trim()))} noValidate>
        <p className="muted">
          Купившие сохранят фильм в «Покупках», но смотреть его не смогут, пока он снят.
        </p>
        <TextArea
          label="Причина"
          {...register('reason', {
            required: 'Укажите причину',
            validate: (v) => v.trim().length >= 3 || 'Причина — от 3 символов',
          })}
          error={errors.reason?.message}
        />
        <div className="row">
          <Button type="submit" variant="danger">
            Снять с показа
          </Button>
          <Button onClick={onClose}>Отмена</Button>
        </div>
      </form>
    </Modal>
  );
}
