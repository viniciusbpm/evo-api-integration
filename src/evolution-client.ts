import { config } from './config.js';
import type {
  CreateInstanceResponse,
  ConnectionStateResponse,
  QrCodeResponse,
  SendTextResponse,
} from './types.js';

export class EvolutionClient {
  private readonly baseUrl: string;
  private readonly globalApiKey: string;
  private readonly tokens = new Map<string, string>();

  constructor() {
    this.baseUrl = config.evolutionApiUrl;
    this.globalApiKey = config.evolutionApiKey;
  }

  private async request<T>(
    method: string,
    path: string,
    apiKey: string,
    body?: unknown,
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Evolution API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<T>;
  }

  async createInstance(instanceName: string): Promise<CreateInstanceResponse> {
    const data = await this.request<CreateInstanceResponse>(
      'POST',
      '/instance/create',
      this.globalApiKey,
      { instanceName, integration: 'WHATSAPP-BAILEYS', qrcode: true, number: '5551984879194' },
    );
    if (data.hash) {
      this.tokens.set(instanceName, data.hash);
    }
    return data;
  }

  getToken(instanceName: string): string | undefined {
    return this.tokens.get(instanceName);
  }

  setToken(instanceName: string, token: string): void {
    this.tokens.set(instanceName, token);
  }

  private requireToken(instanceName: string): string {
    const token = this.tokens.get(instanceName);
    if (!token) {
      throw new Error(
        `No token found for instance "${instanceName}". Create the instance first via POST /instance.`,
      );
    }
    return token;
  }

  async getConnectionState(instanceName: string): Promise<ConnectionStateResponse> {
    const token = this.requireToken(instanceName);
    return this.request<ConnectionStateResponse>(
      'GET',
      `/instance/connectionState/${instanceName}`,
      token,
    );
  }

  async getQrCode(instanceName: string): Promise<QrCodeResponse> {
    const token = this.requireToken(instanceName);
    return this.request<QrCodeResponse>('GET', `/instance/connect/${instanceName}`, token);
  }

  async sendText(
    instanceName: string,
    number: string,
    text: string,
  ): Promise<SendTextResponse> {
    const token = this.requireToken(instanceName);
    return this.request<SendTextResponse>(
      'POST',
      `/message/sendText/${instanceName}`,
      token,
      { number, text },
    );
  }
}
