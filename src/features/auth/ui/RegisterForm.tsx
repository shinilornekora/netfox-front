import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { errorText, useRegisterMutation, type RegisterIn } from '@/shared/api';
import { RoutePath } from '@/shared/constants';
import {
  applyServerErrors,
  displayNameRules,
  emailRules,
  passwordRules,
  todayIso,
  validateBirthDate,
} from '@/shared/lib/form';
import { Alert, Button, Card, TextField } from '@/shared/ui';

const FIELDS = ['display_name', 'email', 'password', 'birth_date'] as const;

export function RegisterForm() {
  const [registerUser, { isLoading, error }] = useRegisterMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterIn>({ defaultValues: { email: '', password: '', display_name: '', birth_date: '' } });

  const onSubmit = (b: RegisterIn) =>
    registerUser(b)
      .unwrap()
      .catch((e: unknown) => applyServerErrors(e, setError, FIELDS));

  return (
    <Card>
      <form className="stack" onSubmit={handleSubmit(onSubmit)} aria-label="Регистрация" noValidate>
        <h1>Регистрация</h1>
        <p className="muted">Аккаунт зрителя: смотрите по подписке или покупайте фильмы навсегда.</p>
        {error && <Alert>{errorText(error)}</Alert>}
        <TextField
          label="Как к вам обращаться"
          autoComplete="nickname"
          {...register('display_name', displayNameRules)}
          error={errors.display_name?.message}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          {...register('email', emailRules)}
          error={errors.email?.message}
        />
        <TextField
          label="Пароль"
          type="password"
          autoComplete="new-password"
          {...register('password', passwordRules)}
          error={errors.password?.message}
        />
        <p className="muted" style={{ fontSize: 13, marginTop: -8 }}>
          Не короче 10 символов, буквы и цифры.
        </p>
        <TextField
          label="Дата рождения (для фильмов 18+)"
          type="date"
          max={todayIso()}
          {...register('birth_date', { validate: (v) => validateBirthDate(v) })}
          error={errors.birth_date?.message}
        />
        <Button type="submit" variant="primary" disabled={isLoading}>
          {isLoading ? 'Создаём…' : 'Создать аккаунт'}
        </Button>
        <p className="muted">
          Уже есть аккаунт? <Link to={RoutePath.login}>Войдите</Link>
        </p>
      </form>
    </Card>
  );
}
