import { useCallback, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { isApiError, useSaveProgressMutation, useStartQuery } from '@/shared/api';
import { RoutePath, pathTo, type IdParams } from '@/shared/constants';
import { formatClock } from '@/shared/lib/format';
import { useProgressPing, type PlaybackPoint } from '@/shared/lib/hooks';
import { Alert, Card, Spinner } from '@/shared/ui';

/**
 * Плеер: старт просмотра (сервер проверяет права и возраст, выдаёт ссылку на поток)
 * и пинги прогресса раз в 10 с, на паузе, в конце и при уходе со страницы.
 */
export default function WatchPage() {
  const { id = '' } = useParams<IdParams>();
  const [params] = useSearchParams();
  const ep = params.get('ep') ?? undefined;
  // Каждый заход на страницу — новый старт просмотра (новая запись истории и токен потока).
  const { data: start, error, isFetching } = useStartQuery({ id, ep }, { refetchOnMountOrArgChange: true });
  const [saveProgress] = useSaveProgressMutation();
  const saved = useRef(-1);
  const video = useRef<HTMLVideoElement>(null);

  const report = useCallback(
    (p: PlaybackPoint) => {
      const position = Math.floor(p.position);
      // Одинаковые пинги не шлём; длительность неизвестна — тоже.
      if (!start || position === saved.current || p.duration <= 0) return;
      saved.current = position;
      void saveProgress({
        title_id: id,
        episode_id: start.episode?.id,
        position_sec: position,
        duration_sec: Math.floor(p.duration),
        client_ms: Date.now(),
      });
    },
    [id, start, saveProgress],
  );
  useProgressPing(video, start ?? null, report);

  if (error) {
    const e = isApiError(error) ? error : { code: 'unknown', status: 0, message: 'Неизвестная ошибка' };
    return (
      <div className="page" style={{ maxWidth: 560, margin: '0 auto' }}>
        <Card className="stack">
          <h1>Не получается включить</h1>
          <Alert>{e.message}</Alert>
          {e.code === 'not_entitled' && (
            <div className="row">
              <Link to={RoutePath.plans} className="neu-btn primary">
                Выбрать подписку
              </Link>
              <Link to={pathTo.title(id)} className="neu-btn">
                К фильму
              </Link>
            </div>
          )}
          {e.status === 403 && (
            <Link to={RoutePath.profile} className="neu-btn">
              Указать дату рождения
            </Link>
          )}
          {e.code !== 'not_entitled' && e.status !== 403 && <Link to={pathTo.title(id)}>К тайтлу</Link>}
        </Card>
      </div>
    );
  }
  if (isFetching || !start) return <Spinner label="Готовим видео" />;

  return (
    <div className="page stack">
      <div className="row-between">
        <h1>{start.episode ? `Серия ${start.episode.number}. ${start.episode.name}` : 'Просмотр'}</h1>
        <Link to={pathTo.title(id)} className="neu-btn small">
          ← К тайтлу
        </Link>
      </div>
      {start.demo && <Alert tone="info">Демо-ролик: полная версия фильма ещё загружается на сервер.</Alert>}
      {start.resume_at_sec > 0 && <p className="muted">Продолжаем с {formatClock(start.resume_at_sec)}</p>}
      <video
        ref={video}
        className="player"
        src={start.stream_url}
        controls
        autoPlay
        aria-label="Плеер"
        onLoadedMetadata={(e) => {
          if (start.resume_at_sec > 0) e.currentTarget.currentTime = start.resume_at_sec;
        }}
      />
      <p className="muted" style={{ fontSize: 13 }}>
        Доступ: {start.via === 'purchase' ? 'покупка' : 'подписка'}. Ссылка на поток действует 4 часа.
      </p>
    </div>
  );
}
