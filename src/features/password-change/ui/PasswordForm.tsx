import { useForm } from 'react-hook-form';
import { errorText, useChangePasswordMutation } from '@/shared/api';
import { applyServerErrors, passwordRules } from '@/shared/lib/form';
import { Alert, Button, Card, TextField } from '@/shared/ui';

interface PasswordValues {
  current_password: string;
  new_password: string;
  repeat: string;
}

const empty: PasswordValues = { current_password: '', new_password: '', repeat: '' };

/** Смена пароля: после неё остальные устройства выходят из аккаунта (это делает сервер). */
export function PasswordForm() {
  const [changePassword, { isLoading, isSuccess, error }] = useChangePasswordMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    getValues,
    formState: { errors },
  } = useForm<PasswordValues>({ defaultValues: empty });

  const onSubmit = ({ current_password, new_password }: PasswordValues) =>
    changePassword({ current_password, new_password })
      .unwrap()
      .then(() => reset(empty))
      .catch((e: unknown) => applyServerErrors(e, setError, ['current_password', 'new_password']));

  return (
    <Card>
      <form className="stack" onSubmit={handleSubmit(onSubmit)} aria-label="Смена пароля" noValidate>
        <h2 style={{ margin: 0 }}>Смена пароля</h2>
        {error && <Alert>{errorText(error)}</Alert>}
        {isSuccess && <Alert tone="success">Пароль изменён. Другие устройства вышли из аккаунта</Alert>}
        <TextField
          label="Текущий пароль"
          type="password"
          autoComplete="current-password"
          {...register('current_password', { required: 'Введите текущий пароль' })}
          error={errors.current_password?.message}
        />
        <TextField
          label="Новый пароль"
          type="password"
          autoComplete="new-password"
          {...register('new_password', {
            ...passwordRules,
            validate: (v) =>
              v === getValues('current_password')
                ? 'Новый пароль совпадает с текущим'
                : passwordRules.validate(v),
          })}
          error={errors.new_password?.message}
        />
        <TextField
          label="Повторите новый пароль"
          type="password"
          autoComplete="new-password"
          {...register('repeat', {
            required: 'Повторите новый пароль',
            validate: (v) => v === getValues('new_password') || 'Пароли не совпадают',
          })}
          error={errors.repeat?.message}
        />
        <Button type="submit" disabled={isLoading}>
          Сменить пароль
        </Button>
      </form>
    </Card>
  );
}
