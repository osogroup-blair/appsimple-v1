import * as vm from 'vm';

export interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL';
  error?: string;
}

export interface AssertionContext {
  request: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body: any;
  };
  response: {
    status: number;
    headers: Record<string, string>;
    body: any;
  };
  environment: Record<string, string>;
}

export const runTestScript = (script: string, context: AssertionContext): { results: TestResult[], mutations: Record<string, string> } => {
  const results: TestResult[] = [];
  const environmentMutations = { ...context.environment };

  // Create a minimal Chai-like BDD structure for the sandbox
  const pm = {
    test: (name: string, fn: () => void) => {
      try {
        fn();
        results.push({ name, status: 'PASS' });
      } catch (err: any) {
        results.push({ name, status: 'FAIL', error: err.message });
      }
    },
    expect: (actual: any) => ({
      to: {
        equal: (expected: any) => {
          if (actual !== expected) throw new Error(`Expected ${actual} to equal ${expected}`);
        },
        be: {
          below: (expected: number) => {
            if (actual >= expected) throw new Error(`Expected ${actual} to be below ${expected}`);
          }
        },
        have: {
          status: (expected: number) => {
            if (context.response.status !== expected) throw new Error(`Expected status ${expected} but got ${context.response.status}`);
          },
          jsonSchema: (schema: any) => {
            // Simplified mock schema validation
            if (!context.response.body || typeof context.response.body !== 'object') {
              throw new Error('Response body is not a valid JSON object');
            }
          }
        }
      }
    }),
    response: {
      to: {
        have: {
          status: (expected: number) => {
             if (context.response.status !== expected) throw new Error(`Expected status ${expected} but got ${context.response.status}`);
          },
          jsonSchema: (schema: any) => {
             if (!context.response.body || typeof context.response.body !== 'object') {
              throw new Error('Response body is not a valid JSON object');
            }
          }
        }
      },
      json: () => {
        if (typeof context.response.body === 'string') {
          return JSON.parse(context.response.body);
        }
        return context.response.body;
      },
      responseTime: 0 // Mocked for now, to be injected later
    },
    environment: {
      set: (key: string, value: string) => {
        environmentMutations[key] = value;
      },
      get: (key: string) => environmentMutations[key]
    }
  };

  // Prevent catastrophic infinite loops in the sandbox
  const options = {
    timeout: 1000, 
    microtaskMode: 'afterEvaluate' as const
  };

  try {
    const sandboxContext = vm.createContext({ pm, console: { log: () => {} } });
    vm.runInContext(script, sandboxContext, options);
  } catch (err: any) {
    results.push({ name: 'Script Execution Failure', status: 'FAIL', error: err.message });
  }

  return { results, mutations: environmentMutations };
};
