import axios from 'axios';

export interface HealthMetrics {
  status: 'online' | 'degraded' | 'offline';
  latency: number;
  errorRate: number;
  tokenExpiresIn: string;
  services: {
    authentication: { status: 'ok' | 'degraded' | 'down'; latency: number; lastChecked: string };
    schemas: { status: 'ok' | 'degraded' | 'down'; latency: number; lastChecked: string };
    workflows: { status: 'ok' | 'degraded' | 'down'; latency: number; lastChecked: string };
    logs: { status: 'ok' | 'degraded' | 'down'; latency: number; lastChecked: string };
    ecosystemBinding: { status: 'ok' | 'degraded' | 'down'; latency: number; lastChecked: string };
  };
}

export async function getGatewayHealth(): Promise<HealthMetrics> {
  try {
    const response = await axios.get('/api/v1/health');
    return response.data;
  } catch (error) {
    throw error;
  }
}
