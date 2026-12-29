import { formatReleaseDateLabel, type ReleaseNotice } from '../utils/releases';

type ReleaseNotificationsPanelProps = {
  notices: ReleaseNotice[];
  onClose: () => void;
};

export function ReleaseNotificationsPanel({ notices, onClose }: ReleaseNotificationsPanelProps) {
  return (
    <div className="release-notification-popover" role="dialog" aria-label="Próximos lançamentos">
      <div className="release-notification-header">
        <div>
          <p className="release-notification-title">Próximos lançamentos e episódios</p>
          <p className="release-notification-subtitle">Aviso automático para até 15 dias</p>
        </div>
        <span className="release-notification-pill">{notices.length}</span>
        <button
          type="button"
          className="release-notification-close"
          aria-label="Fechar"
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      {notices.length > 0 ? (
        <ul className="release-notification-list">
          {notices.map((notice) => {
            const posterUrl = notice.posterPath ? `https://image.tmdb.org/t/p/w185${notice.posterPath}` : '';

            return (
              <li className="release-notification-item" key={notice.id}>
                {posterUrl ? (
                  <img
                    className="release-notification-thumb"
                    src={posterUrl}
                    alt={notice.title}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="release-notification-thumb release-notification-thumb-fallback" aria-hidden="true" />
                )}
                <div className="release-notification-meta">
                  <strong>{notice.title}</strong>
                  <span>{notice.headline}</span>
                  <small>{formatReleaseDateLabel(notice.releaseDate)}</small>
                </div>
                <div className="release-notification-kind">{notice.kindLabel}</div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="release-notification-empty">Nenhum filme, serie ou anime novo nos proximos 15 dias.</p>
      )}
    </div>
  );
}
