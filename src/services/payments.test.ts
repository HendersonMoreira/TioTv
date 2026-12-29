import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPagBankCardCheckout, createPagBankPixCheckout, verifyPagBankPayment } from './payments';

const input = { uid: 'u1', email: 'ana@exemplo.com', taxId: '12345678909' };

const reply = (body: unknown, status = 200) => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('pagamento', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gera o Pix enviando os dados do cliente', async () => {
    const fetchMock = reply({ success: true, pixCode: '000201', referenceId: 'ref1' });

    await expect(createPagBankPixCheckout(input)).resolves.toMatchObject({ pixCode: '000201', referenceId: 'ref1' });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/payments/mercadopago/pix-checkout');
    expect(JSON.parse(options.body)).toEqual(input);
  });

  it('mostra o erro de validacao do Mercado Pago', async () => {
    reply({
      success: false,
      details: { error_messages: [{ description: 'CPF invalido', parameter_name: 'taxId' }] },
    }, 400);

    await expect(createPagBankPixCheckout(input)).rejects.toThrow('Mercado Pago: CPF invalido (taxId)');
  });

  it('avisa quando o servidor de pagamentos devolve uma pagina HTML', async () => {
    reply('<!DOCTYPE html><html></html>');

    await expect(createPagBankPixCheckout(input)).rejects.toThrow('nao respondeu como JSON');
  });

  it('recusa checkout de cartao sem link de pagamento', async () => {
    reply({ success: true, referenceId: 'ref1' });

    await expect(createPagBankCardCheckout(input)).rejects.toThrow('Nao foi possivel completar');
  });

  it('nao considera pago um pagamento pendente', async () => {
    reply({ success: true, status: 'pending' });

    await expect(verifyPagBankPayment({ uid: 'u1', referenceId: 'ref1' })).resolves.toEqual({
      paid: false,
      status: 'pending',
    });
  });
});
