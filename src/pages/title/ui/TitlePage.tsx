import { skipToken } from '@reduxjs/toolkit/query';
import { useParams } from 'react-router-dom';
import { selectRole } from '@/entities/session';
import { actionsFor } from '@/entities/title';
import { EpisodeList } from '@/widgets/episode-list';
import { TitleHero } from '@/widgets/title-hero';
import { errorText, useOfferQuery, useTitleQuery, useTitleStateQuery } from '@/shared/api';
import type { IdParams } from '@/shared/constants';
import { useAppSelector } from '@/shared/lib/redux';
import { Alert, Spinner } from '@/shared/ui';

/**
 * Карточка тайтла: сам тайтл — для всех, а зрителю — его права (offer)
 * и состояние просмотра (прогресс, «Смотреть позже»). После оплаты offer
 * перечитается сам (тег Offer), а звёздочка меняется оптимистично.
 */
export default function TitlePage() {
  const { id = '' } = useParams<IdParams>();
  const role = useAppSelector(selectRole);
  const viewerId = role === 'viewer' && id ? id : skipToken;
  const { data: t, error } = useTitleQuery(id || skipToken);
  const { data: offer } = useOfferQuery(viewerId);
  const { data: state } = useTitleStateQuery(viewerId);

  if (error) return <Alert>{errorText(error)}</Alert>;
  if (!t || t.id !== id) return <Spinner />;
  const viewerOffer = role === 'viewer' ? (offer ?? null) : null;
  const canWatch = role === 'viewer' && actionsFor(t, viewerOffer).some((a) => a.type === 'watch');

  return (
    <div className="page stack">
      <TitleHero
        title={t}
        offer={viewerOffer}
        progress={state?.progress ?? null}
        role={role}
        inWatchlist={state?.in_watchlist ?? false}
      />
      {t.kind === 'series' && <EpisodeList title={t} canWatch={canWatch} />}
    </div>
  );
}
