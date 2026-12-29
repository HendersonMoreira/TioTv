type PremiumUpsellModalProps = {
  message: string;
  onClose: () => void;
  onSubscribe: () => void;
};

export function PremiumUpsellModal({ message, onClose, onSubscribe }: PremiumUpsellModalProps) {
  return (
    <div className="premium-upsell-overlay" onClick={onClose}>
      <div className="premium-upsell-modal" onClick={(event) => event.stopPropagation()}>
        <h3>Conteudo Premium</h3>
        <p>{message}</p>
        <div className="premium-upsell-actions">
          <button type="button" className="ghost-account-btn" onClick={onClose}>Agora nao</button>
          <button
            type="button"
            className="account-btn"
            onClick={() => {
              onClose();
              onSubscribe();
            }}
          >
            Quero ser Premium
          </button>
        </div>
      </div>
    </div>
  );
}
