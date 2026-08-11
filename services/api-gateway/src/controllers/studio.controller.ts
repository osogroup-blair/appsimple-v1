import { Request, Response } from 'express';
import axios from 'axios';
import { z } from 'zod';
import { runTestScript, AssertionContext } from '../services/assertion.engine';

const ExecuteSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  url: z.string().url(),
  headers: z.record(z.string(), z.string()).optional().default({}),
  body: z.any().optional(),
  testScript: z.string().optional(),
  environment: z.record(z.string(), z.string()).optional().default({})
});

export const executeSandboxRequest = async (req: Request, res: Response) => {
  try {
    const { method, url, headers, body, testScript, environment } = ExecuteSchema.parse(req.body);

    // --- SSRF Mitigations ---
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.toLowerCase();
    
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
    const isInternalIp = /^10\./.test(hostname) || /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname);
    const isAWSMetadata = hostname === '169.254.169.254';

    if ((isLocalhost && parsedUrl.port !== '11400') || isInternalIp || isAWSMetadata) {
      return res.status(403).json({
        success: false,
        error: 'SSRF Protection Focus: Execution against internal subnets, local loopbacks, or AWS metadata limits is strictly banned by API Studio isolation policies. Whitelisted: gateway mock port 11400.',
        execution: { timeMs: 0, status: 403, sizeMb: 0 }
      });
    }

    const startTime = performance.now();
    let responseData;
    let responseStatus;
    let responseHeaders;
    let responseSize = 0;

    try {
      const axiosRes = await axios({
        method,
        url,
        headers,
        data: method !== 'GET' ? body : undefined,
        validateStatus: () => true // Resolve all statuses, never throw an error for 4xx/5xx
      });
      responseData = axiosRes.data;
      responseStatus = axiosRes.status;
      responseHeaders = axiosRes.headers;
      
      // Calculate approximate size
      responseSize = JSON.stringify(axiosRes.data)?.length || 0;
    } catch (err: any) {
      // In case of DNS failure, connection refused, etc.
      return res.status(200).json({
        success: false,
        error: err.message || 'Underlying network failure.',
        execution: {
          timeMs: Math.round(performance.now() - startTime),
          status: 0,
          sizeMb: 0
        }
      });
    }

    const endTime = performance.now();
    const executionTimeMs = Math.round(endTime - startTime);

    // --- Phase 3: The Reliability Layer (AST Sandbox) ---
    let testingResults = undefined;
    if (testScript) {
      const context: AssertionContext = {
        request: { url, method, headers, body },
        response: { status: responseStatus, headers: responseHeaders as unknown as Record<string, string>, body: responseData },
        environment
      };
      // Inject response time explicitly for pm.expect(pm.response.responseTime)
      testingResults = runTestScript(testScript, { ...context, response: { ...context.response, responseTime: executionTimeMs } as any });
    }

    res.json({
      success: true,
      data: responseData,
      status: responseStatus,
      headers: responseHeaders,
      execution: {
        timeMs: executionTimeMs,
        sizeMb: (responseSize / 1024 / 1024).toFixed(4),
        assertions: testingResults
      }
    });

  } catch (error: any) {
    console.error('Studio Sandbox Execution Error:', error);
    res.status(400).json({ error: 'Invalid Payload', details: error.errors || error.message });
  }
};
