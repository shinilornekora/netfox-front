import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { RoutePath } from '@/shared/constants';
import { validateCard } from '@/shared/lib/form';
import { formatCard, formatMoney } from '@/shared/lib/format';
import { useAppDispatch, useAppSelector } from '@/shared/lib/redux';
import { cards } from '@/shared/lib/testCards';
import { Alert, Button, Modal, Spinner, TextField } from '@/shared/ui';
import * as m from '../model';

/** Окно оплаты: подписка или покупка фильма. Рисуется один раз в app/Layout. */
export function CheckoutModal() {
  const { target, phase, order, error } = useAppSelector(m.selectCheckout);
  const dispatch = useAppDispatch();
  const close = () => dispatch(m.closed());
  if (!target) return null;

  if (phase === 'done') {
    return (
      <Modal title="Оплата прошла" onClose={close}>
        <Alert tone="success">
          {target.kind === 'subscription'
            ? 'Подписка оформлена — смотрите всё, что в неё входит.'
            : 'Фильм ваш навсегда — он появился в разделе «Покупки».'}
        </Alert>
        <p className="muted">Карта •••• {order?.card_last4}</p>
        <div className="row">
          <Link to={RoutePath.cabinet} className="neu-btn" onClick={() => close()}>
            В кабинет
          </Link>
          <Button variant="primary" onClick={() => close()}>
            Готово
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Оплата: ${target.label}`} onClose={close}>
      <p className="price">{formatMoney(target.amount_kopecks)}</p>
      {phase === 'polling' ? (
        <div className="stack" role="status">
          <Spinner label="Ждём ответа банка" />
          <p>
            Банк ещё не подтвердил платёж. Заказ в обработке — не закрывайте окно, это займёт несколько
            секунд.
          </p>
        </div>
      ) : phase === 'failed' ? (
        <div className="stack">
          <Alert>Оплата не прошла: {order?.failure ?? 'банк отклонил операцию'}</Alert>
          <div className="row">
            <Button variant="primary" onClick={() => dispatch(m.retried())}>
              Попробовать другую карту
            </Button>
            <Button onClick={() => close()}>Закрыть</Button>
          </div>
        </div>
      ) : (
        <CardForm
          amount={target.amount_kopecks}
          paying={phase === 'paying'}
          error={error}
          onPay={(card) => void dispatch(m.submitted(card))}
          onCancel={close}
        />
      )}
    </Modal>
  );
}

/** Форма карты на react-hook-form: номер хранится цифрами, показывается группами по 4. */
function CardForm({
  amount,
  paying,
  error,
  onPay,
  onCancel,
}: {
  amount: number;
  paying: boolean;
  error: string | null;
  onPay: (card: string) => void;
  onCancel: () => void;
}) {
  const { control, handleSubmit, setValue } = useForm<{ card: string }>({ defaultValues: { card: '' } });
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 19);

  return (
    <form
      className="stack"
      onSubmit={handleSubmit((v) => onPay(v.card))}
      aria-label="Данные карты"
      noValidate
    >
      <Controller
        name="card"
        control={control}
        rules={{ required: 'Введите номер карты', validate: validateCard }}
        render={({ field, fieldState }) => (
          <TextField
            label="Номер карты"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="0000 0000 0000 0000"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={formatCard(field.value)}
            onChange={(e) => field.onChange(digits(e.target.value))}
            error={fieldState.error?.message}
          />
        )}
      />
      <div className="stack" style={{ gap: 6 }}>
        <span className="muted" style={{ fontSize: 13 }}>
          Тестовые карты платёжного симулятора (деньги не списываются):
        </span>
        <div className="cards-hint">
          {cards.map((c) => (
            <Button
              key={c.number}
              small
              onClick={() => setValue('card', c.number, { shouldValidate: true })}
              title={c.number}
            >
              {c.label}
            </Button>
          ))}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="row">
        <Button type="submit" variant="primary" disabled={paying}>
          {paying ? 'Оплачиваем…' : `Оплатить ${formatMoney(amount)}`}
        </Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
