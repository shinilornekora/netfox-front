import { errorText, useSetWatchMutation } from '@/shared/api';
import { Alert, Button } from '@/shared/ui';

/** Звёздочка на карточке тайтла: переключает «Смотреть позже» (оптимистично, см. shared/api). */
export function WatchlistToggle({ titleId, on }: { titleId: string; on: boolean }) {
  const [setWatch, { error }] = useSetWatchMutation();
  return (
    <>
      <Button aria-pressed={on} onClick={() => void setWatch({ id: titleId, on: !on })}>
        {on ? '★ В списке' : '☆ Смотреть позже'}
      </Button>
      {error && <Alert>{errorText(error)}</Alert>}
    </>
  );
}

/** «Убрать» в списке «Смотреть позже»: карточка исчезает сразу, при ошибке возвращается. */
export function WatchlistRemoveButton({ titleId }: { titleId: string }) {
  const [setWatch, { isLoading }] = useSetWatchMutation();
  return (
    <Button small disabled={isLoading} onClick={() => void setWatch({ id: titleId, on: false })}>
      Убрать
    </Button>
  );
}
