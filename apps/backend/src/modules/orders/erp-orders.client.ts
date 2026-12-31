import { ConflictException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

export type ErpOrderState = {
  reference: string;
  number: string;
  status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'partially_paid' | 'paid';
  reserved: boolean;
  invoiceNumber: string | null;
};

export type ErpOrderInput = {
  siteOrderId: string;
  customer: { name: string; email: string; phone: string | null; address: string | null };
  lines: { sku: string; quantity: number; unitPriceTtc: number }[];
};

const UNAVAILABLE = 'D-Solar ERP ne répond pas. Réessayez dans quelques minutes.';

/** Liaison avec D-Solar ERP, qui gère les ventes, le stock et les factures. */
@Injectable()
export class ErpOrdersClient {
  private readonly logger = new Logger(ErpOrdersClient.name);

  get configured(): boolean {
    return !!(process.env.ERP_API_URL && process.env.ERP_SITE_KEY);
  }

  send(input: ErpOrderInput): Promise<ErpOrderState> {
    return this.call('', { method: 'POST', body: JSON.stringify(input) }).then((response) => response.json());
  }

  status(reference: string): Promise<ErpOrderState> {
    return this.call(`/${encodeURIComponent(reference)}`).then((response) => response.json());
  }

  async document(reference: string): Promise<Buffer> {
    const response = await this.call(`/${encodeURIComponent(reference)}/document`);
    return Buffer.from(await response.arrayBuffer());
  }

  private async call(path: string, init: RequestInit = {}): Promise<Response> {
    if (!this.configured) throw new ServiceUnavailableException(UNAVAILABLE);
    let response: Response;
    try {
      response = await fetch(`${process.env.ERP_API_URL!.replace(/\/+$/, '')}/integrations/site/orders${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', 'x-site-key': process.env.ERP_SITE_KEY! },
        // L'ERP peut sortir de veille : on lui laisse le temps de démarrer.
        signal: AbortSignal.timeout(60_000),
        redirect: 'error',
      });
    } catch (error) {
      this.logger.error(`ERP injoignable : ${String(error)}`);
      throw new ServiceUnavailableException(UNAVAILABLE);
    }
    if (response.ok) return response;
    this.logger.error(`ERP : réponse ${response.status} sur ${path || '/'}`);
    // 409 : prix ou stock refusé, le message est destiné au client.
    if (response.status === 409) {
      const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
      if (typeof body?.message === 'string') throw new ConflictException(body.message);
    }
    throw new ServiceUnavailableException(UNAVAILABLE);
  }
}
