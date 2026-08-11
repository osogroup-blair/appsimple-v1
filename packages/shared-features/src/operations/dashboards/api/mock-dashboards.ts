/**
 * Mock Gateway Calls: Dashboard Endpoints
 */

import axios from 'axios';

export interface TicketMock {
  id: string;
  userEmail: string;
  subject: string;
  status: 'Open' | 'Closed' | 'Resolved';
  createdAt: string;
}

export interface LogMock {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  source: string;
  message: string;
}

export async function getScopedTickets(appId: string): Promise<TicketMock[]> {
  try {
    const res = await axios.get(`/api/v1/apps/${appId}/tickets`);
    // Map the Prisma model strictly to what the React UI expects seamlessly
    return res.data.data.map((t: any) => ({
      id: t.id,
      userEmail: t.reporter?.email || 'unknown',
      subject: t.subject,
      status: t.status === 'OPEN' ? 'Open' : t.status === 'CLOSED' ? 'Closed' : 'Resolved',
      createdAt: t.createdAt
    }));
  } catch (error) {
    console.error('Failed to fetch real tickets', error);
    return [];
  }
}

export async function getScopedLogs(appId: string): Promise<LogMock[]> {
  try {
    const res = await axios.get(`/api/v1/apps/${appId}/logs`);
    return res.data.data.map((l: any) => ({
      id: l.id,
      timestamp: l.createdAt,
      level: l.severity.toLowerCase(),
      source: l.source,
      message: l.message
    }));
  } catch (error) {
    console.error('Failed to fetch real logs', error);
    return [];
  }
}
