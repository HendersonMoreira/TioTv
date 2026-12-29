type AdultPinModalProps = {
  pin: string;
  error: string | null;
  onPinChange: (pin: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function AdultPinModal({ pin, error, onPinChange, onClose, onSubmit }: AdultPinModalProps) {
  return (
    <div className="adult-pin-overlay" onClick={onClose}>
      <div className="adult-pin-modal" onClick={(event) => event.stopPropagation()}>
        <h3>Area Adulto (+18)</h3>
        <p>
          Conteudo restrito para privacidade e protecao das criancas. Para entrar, informe o PIN de 4 digitos.
        </p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(event) => onPinChange(event.target.value.replace(/\D/g, '').slice(0, 4))}
          className="adult-pin-input"
          placeholder="Digite o PIN"
          aria-label="PIN de 4 digitos"
        />
        {error && <p className="adult-pin-error">{error}</p>}
        <div className="adult-pin-actions">
          <button type="button" className="ghost-account-btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="account-btn" onClick={onSubmit}>
            Entrar
          </button>
        </div>
      </div>
    </div>
  );
}
