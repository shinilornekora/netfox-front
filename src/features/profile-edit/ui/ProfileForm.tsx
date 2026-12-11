import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { selectUser } from '@/entities/session';
import { errorText, useUpdateMeMutation } from '@/shared/api';
import { applyServerErrors, displayNameRules, todayIso, validateBirthDate } from '@/shared/lib/form';
import { roleLabel } from '@/shared/lib/format';
import { useAppSelector } from '@/shared/lib/redux';
import { Alert, Badge, Button, Card, TextField } from '@/shared/ui';

interface ProfileValues {
  display_name: string;
  birth_date: string;
}

const FIELDS = ['display_name', 'birth_date'] as const;

/** Профиль: новый профиль (с новой ревизией) сразу попадает в сессию (entities/session). */
export function ProfileForm() {
  const user = useAppSelector(selectUser);
  const [updateMe, { isLoading, isSuccess, error }] = useUpdateMeMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProfileValues>({ defaultValues: { display_name: '', birth_date: '' } });

  useEffect(() => {
    if (user) reset({ display_name: user.display_name, birth_date: user.birth_date ?? '' });
  }, [user, reset]);
  if (!user) return null;

  const onSubmit = (v: ProfileValues) =>
    updateMe({ ...v, revision: user.revision })
      .unwrap()
      .catch((e: unknown) => applyServerErrors(e, setError, FIELDS));

  return (
    <Card>
      <form className="stack" onSubmit={handleSubmit(onSubmit)} aria-label="Профиль" noValidate>
        <div className="row-between">
          <h1 style={{ margin: 0 }}>Профиль</h1>
          <Badge>{roleLabel[user.role]}</Badge>
        </div>
        <p className="muted">{user.email}</p>
        {error && <Alert>{errorText(error)}</Alert>}
        {isSuccess && <Alert tone="success">Профиль сохранён</Alert>}
        <TextField
          label="Как к вам обращаться"
          {...register('display_name', displayNameRules)}
          error={errors.display_name?.message}
        />
        <TextField
          label="Дата рождения"
          type="date"
          max={todayIso()}
          {...register('birth_date', { validate: (v) => validateBirthDate(v) })}
          error={errors.birth_date?.message}
        />
        <p className="muted" style={{ fontSize: 13 }}>
          Дата рождения нужна для фильмов 18+ и возрастных ограничений.
        </p>
        <Button type="submit" variant="primary" disabled={isLoading}>
          Сохранить
        </Button>
      </form>
    </Card>
  );
}
