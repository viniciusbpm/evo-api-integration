export interface CreateInstanceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    integration: string;
    status: string;
  };
  hash: string;
  qrcode?: {
    code?: string;
    base64?: string;
  };
}

export interface ConnectionStateResponse {
  instance: {
    instanceName: string;
    state: 'open' | 'close' | 'connecting';
  };
}

export interface QrCodeResponse {
  code?: string;
  base64?: string;
}

export interface SendTextResponse {
  status: string;
  message: string;
  data?: unknown;
}

export interface SendMessageJobData {
  instanceName: string;
  number: string;
  text: string;
}
