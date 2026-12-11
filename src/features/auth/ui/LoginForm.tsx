import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { errorText, useLoginMutation, type Credentials } from '@/shared/api';
import { RoutePath } from '@/shared/constants';
import { emailRules } from '@/shared/lib/form';
import { Alert, Button, Card, TextField } from '@/shared/ui';

export function LoginForm() {
  const [login, { isLoading, error }] = useLoginMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Credentials>({ defaultValues: { email: '', password: '' } });

  // Успешный вход меняет сессию (entities/session), и GuestOnly сам уводит со страницы.
  const onSubmit = (b: Credentials) => login(b);

  return (
    <Card>
      <form className="stack" onSubmit={handleSubmit(onSubmit)} aria-label="Вход" noValidate>
        <h1>Вход</h1>
        {error && <Alert>{errorText(error)}</Alert>}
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
          autoComplete="current-password"
          {...register('password', { required: 'Введите пароль' })}
          error={errors.password?.message}
        />
        <Button type="submit" variant="primary" disabled={isLoading}>
          {isLoading ? 'Входим…' : 'Войти'}
        </Button>
        <p className="muted">
          Нет аккаунта? <Link to={RoutePath.register}>Зарегистрируйтесь</Link>
        </p>
      </form>
    </Card>
  );
}
