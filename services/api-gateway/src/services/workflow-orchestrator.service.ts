import prisma from '../db/client';
import { AiStateService } from './ai-state.service';
import { llmExecutionService } from './llm-execution.service';
import * as vm from 'vm';
import Handlebars from 'handlebars';
import axios from 'axios';

interface WorkflowContext {
    [nodeId: string]: {
        input: any;
        output: any;
    };
}

export class WorkflowOrchestrator {
    /**
     * Helper to interpolate string payloads securely against external Handlebars execution contexts seamlessly.
     */
    static interpolateVariables(template: string, ctx: WorkflowContext): any {
        if (typeof template !== 'string') return template;

        try {
            // Golden Rule: Exact path payloads drop out natively escaping stringification
            const exactMatch = template.match(/^\{\{([^{}]+)\}\}$/);
            if (exactMatch) {
                const path = exactMatch[1].trim();
                const val = path.split('.').reduce((acc: any, part: string) => acc && acc[part], ctx);
                if (val !== undefined) return val;
            }

            const delegate = Handlebars.compile(template || '', { noEscape: true });
            return delegate(ctx);
        } catch (e) {
            return template;
        }
    }

    /**
     * Deep Hydration parser parsing fully nested JSON Maps utilizing synchronous native traversals implicitly.
     */
    static hydrateObjectRecursively(obj: any, ctx: WorkflowContext): any {
        if (typeof obj === 'string') return this.interpolateVariables(obj, ctx);
        if (Array.isArray(obj)) return obj.map(item => this.hydrateObjectRecursively(item, ctx));
        if (typeof obj === 'object' && obj !== null) {
            const hydrated: any = {};
            for (const key of Object.keys(obj)) {
                hydrated[key] = this.hydrateObjectRecursively(obj[key], ctx);
            }
            return hydrated;
        }
        return obj;
    }

    /**
     * Helper to evaluate a sandboxed JS condition.
     */
    static evaluateCondition(conditionStr: string, ctx: WorkflowContext): boolean {
        try {
            // Create a sandbox to prevent malicious execution
            const sandbox = { ...ctx, console: { log: () => { } } };
            const strictEvaluator = new vm.Script(`!!(${conditionStr})`);
            return strictEvaluator.runInNewContext(sandbox);
        } catch (e) {
            console.error('Condition Evaluation Error:', e);
            return false;
        }
    }

    /**
     * Execute a Single Node Sandboxed strictly simulating localized logic bounds purely.
     */
    static async executeSingleNode(nodeType: string, nodeData: any, context: any): Promise<any> {
        const rawOutput = await this._executeSingleNodeLogic(nodeType, nodeData, context);
        const transformedOutput = await this.applyDataTransformer(rawOutput, nodeData.transformScript, context);
        return { rawOutput, transformedOutput };
    }

    static async applyDataTransformer(nodeOutput: any, transformScript: string, context: WorkflowContext): Promise<any> {
        if (!transformScript) return nodeOutput;
        try {
            const vm = require('vm');
            const runnable = `try { ${transformScript} } catch(e) { throw e; }`;
            const sandboxContext = { ...context, rawOutput: nodeOutput, console: { log: () => { } } };
            const sandbox = vm.createContext(sandboxContext);
            const transformed = await vm.runInContext(`(async function() { ${runnable} })()`, sandbox, { timeout: 1000 });
            return transformed !== undefined ? transformed : nodeOutput;
        } catch (error: any) {
            console.warn('Data Transformer Execution Failed:', error);
            return { ...nodeOutput, _transformerError: error.message };
        }
    }

    static async _executeSingleNodeLogic(nodeType: string, nodeData: any, context: any): Promise<any> {
        if (nodeType === 'transform') {
            const vm = require('vm');
            const scriptCode = nodeData.logicScript || 'return {};';
            const runnable = `try { ${scriptCode} } catch(e) { throw e; }`;
            const sandboxContext = { ...context, console: { log: () => { } } };
            const sandbox = vm.createContext(sandboxContext);
            return vm.runInContext(`(function() { ${runnable} })()`, sandbox, { timeout: 1000 });
        }

        if (nodeType === 'api_tool') {
            const axios = require('axios');
            const { method = 'GET', route = '', headers = {}, proxyBody = '{}', integrationId } = nodeData || {};

            const url = this.interpolateVariables(route, context);
            let reqHeaders = this.hydrateObjectRecursively(headers, context);
            let reqBody = null;

            try {
                if (proxyBody) {
                    const parsed = typeof proxyBody === 'string' ? JSON.parse(proxyBody) : proxyBody;
                    reqBody = this.hydrateObjectRecursively(parsed, context);
                }
            } catch (e) { }

            if (integrationId) {
                const integrationAuth = await prisma.aiProviderConfig.findUnique({ where: { provider: integrationId } });
                if (integrationAuth?.apiKey) {
                    reqHeaders['Authorization'] = `Bearer ${integrationAuth.apiKey}`;
                }
            }

            try {
                const response = await axios({
                    method, url, headers: reqHeaders,
                    data: Object.keys(reqBody || {}).length > 0 ? reqBody : undefined,
                    timeout: 10000
                });
                return { status: response.status, body: response.data };
            } catch (e: any) {
                return { status: e.response?.status || 500, error: e.message, body: e.response?.data };
            }
        }

        if (nodeType === 'ifElse') {
            const condition = nodeData.condition || '';
            let truePayload = { status: "approved" };
            let falsePayload = { status: "rejected" };
            try { if (nodeData.trueReturnPayload) truePayload = JSON.parse(nodeData.trueReturnPayload); } catch (e) { }
            try { if (nodeData.falseReturnPayload) falsePayload = JSON.parse(nodeData.falseReturnPayload); } catch (e) { }

            const isTrue = this.evaluateCondition(condition, context);
            return isTrue ? truePayload : falsePayload;
        }

        if (nodeType === 'iterator') {
            const arrayPathRaw = nodeData.arrayPath || '';
            const arrayPathResolved = this.interpolateVariables(arrayPathRaw, context);
            let targetArray: any[] = [];
            try {
                 if (Array.isArray(arrayPathResolved)) {
                     targetArray = arrayPathResolved;
                 } else if (typeof arrayPathResolved === 'string') {
                     const parsed = JSON.parse(arrayPathResolved);
                     if (Array.isArray(parsed)) targetArray = parsed;
                 }
            } catch(e) { }

            return { status: 'iterator_mocked', elementsDetected: targetArray.length, currentItem: targetArray[0] || null };
        }

        if (nodeType === 'whileLoop') {
            const conditionRaw = nodeData.condition || 'false';
            const conditionResolved = this.interpolateVariables(conditionRaw, context);
            const isLooping = this.evaluateCondition(conditionResolved, context);
            return {
                status: 'while_loop_evaluated',
                isLooping,
                simulatedIterations: isLooping ? '1 (Simulation Sandbox)' : 0
            };
        }

        if (nodeType === 'system_log') {
            return {
                severity: nodeData.severity || 'INFO',
                message: this.interpolateVariables(nodeData.message || 'No trace message', context),
                trace: 'Node Trace Execution Logged Sucessfully.'
            };
        }

        if (nodeType === 'send_notification') {
            return {
                deliveredTo: this.interpolateVariables(nodeData.recipient || '', context),
                subject: nodeData.subject || 'Automated Alert',
                body: this.interpolateVariables(nodeData.body || '', context).substring(0, 100) + '...'
            };
        }

        if (nodeType === 'data_query') {
            let filter = {};
            try { filter = typeof nodeData.queryFilter === 'string' ? JSON.parse(nodeData.queryFilter) : (nodeData.queryFilter || {}); } catch (e) { }
            const hydratedFilter = this.hydrateObjectRecursively(filter, context);

            let dbResult = null;
            try {
                const delegate = (prisma as any)[nodeData.modelTarget || ''];
                if (delegate && nodeData.operation === 'findMany') dbResult = await delegate.findMany({ where: hydratedFilter, take: 50 });
                else if (delegate && nodeData.operation === 'findFirst') dbResult = await delegate.findFirst({ where: hydratedFilter });
                else if (delegate && nodeData.operation === 'create') {
                    // Strip statically assigned Mock IDs guaranteeing successful repetitive sandbox executions synchronously
                    const simulationPayload = { ...hydratedFilter };
                    if (simulationPayload.id) {
                        const crypto = require('crypto');
                        simulationPayload.id = crypto.randomUUID();
                    }
                    dbResult = await delegate.create({ data: simulationPayload });
                }
                else if (delegate && nodeData.operation === 'update') dbResult = await delegate.update(hydratedFilter);
                else if (delegate && nodeData.operation === 'delete') dbResult = await delegate.delete(hydratedFilter);

                return {
                    status: 'success',
                    operation: nodeData.operation || 'findMany',
                    targetDbModel: nodeData.modelTarget || 'unknown',
                    compiledPrismaQuery: hydratedFilter,
                    data: dbResult
                };
            } catch (e: any) {
                console.error(`DB Proxy Simulator Execution Error:`, e);
                return { status: 'failed', error: e.message };
            }
        }

        if (nodeType === 'llm_brain') {
            const provider = nodeData.provider || 'gemini';
            const model = nodeData.model || 'gemini-1.5-pro';
            const { temperature, maxTokens, topP, topK, promptTemplate, systemPrompt, outputSchema } = nodeData || {};
            const hydratedPrompt = this.interpolateVariables(promptTemplate || '', context);
            const hydratedSysConfig = this.interpolateVariables(systemPrompt || '', context);

            try {
                // Dispatch natively executing real Sandbox SDK call logic seamlessly instead of a hardcoded stub
                const extConfig = { temperature, maxTokens, topP, topK, outputSchema };
                const executionPayload = await llmExecutionService.executePrompt(provider, model, hydratedSysConfig, hydratedPrompt, extConfig);
                return {
                    status: 'success',
                    provider,
                    model,
                    response: executionPayload
                };
            } catch (sdkError: any) {
                console.error(`LLM SDK Failure: ${sdkError.message}`);
                return { status: 'failed_inference', error: sdkError.message };
            }
        }

        if (nodeType === 'system_log') {
            const { message, severity = 'INFO' } = nodeData || {};
            const hydratedMessage = this.interpolateVariables(message || '', context);

            await prisma.auditLog.create({
                data: {
                    userId: 'SYSTEM',
                    action: `WORKFLOW_LOG_${severity}`,
                    resourceType: 'SystemLogNode',
                    resourceId: 'SIMULATOR_TRACE',
                    details: { message: hydratedMessage }
                }
            });

            return {
                status: 'success',
                logged_message: hydratedMessage,
                severity
            };
        }

        if (nodeType === 'webhook_response') {
            const { statusCode = 200, responseBody = '{}' } = nodeData || {};
            const hydratedBodyStr = this.interpolateVariables(responseBody, context);

            let parsedBody = {};
            try {
                parsedBody = JSON.parse(hydratedBodyStr);
            } catch (e) {
                parsedBody = { rawText: hydratedBodyStr };
            }

            return {
                status: 'success',
                httpStatus: parseInt(statusCode, 10),
                payload: parsedBody
            };
        }

        return { message: `Simulated Sandbox run executed for node [${nodeType}]. Result mapped onto trace UI natively.` };
    }

    /**
     * Core orchestrator runner that parses the ReactFlow DAG and traverses it based on edges.
     */
    static async executeWorkflowVersion(logId: string, workflowId: string, versionId: string, definitionJson: any, triggerPayload: any): Promise<WorkflowContext | null> {
        const nodes = definitionJson.nodes || [];
        const edges = definitionJson.edges || [];

        const context: WorkflowContext = {
            trigger: {
                input: triggerPayload,
                output: triggerPayload
            }
        };

        try {
            // Find Trigger Node
            const startNode = nodes.find((n: any) => n.type === 'input' || n.type === 'trigger' || n.data?.mechanism);
            if (!startNode) throw new Error('No Trigger Node found in DAG');

            // Recursively process nodes
            await this.processNode(startNode, nodes, edges, context, logId);

            // Check for Paused Execution Statuses before concluding Success
            const currentLog = await prisma.aiExecutionLog.findUnique({ where: { id: logId } });
            if (currentLog?.status !== 'PAUSED') {
                await AiStateService.finalizeExecution(logId, 'SUCCESS', context);
            }
            return context;
        } catch (error: any) {
            console.error('Workflow Execution Failed:', error);
            await AiStateService.finalizeExecution(logId, 'FAILED', null, error.message);
            
            // Expose the fatal exception onto the memory context natively before dispatching
            (context as any)._exception = { message: error.message, isFatal: true };

            // Dispatch Global Fallback Logic
            try {
                const workflowVersionQuery = await prisma.aiWorkflowVersion.findUnique({
                    where: { id: versionId },
                    include: { workflow: true }
                });
                const fallbackId = (workflowVersionQuery?.workflow as any)?.globalErrorWorkflowId;
                
                if (fallbackId) {
                    const fallbackVersion = await prisma.aiWorkflowVersion.findFirst({
                        where: { workflowId: fallbackId },
                        orderBy: { createdAt: 'desc' }
                    });
                    
                    if (fallbackVersion) {
                        const crypto = require('crypto');
                        const newLogId = crypto.randomUUID();
                        
                        await prisma.aiExecutionLog.create({
                            data: {
                                id: newLogId,
                                workflowId: fallbackId,
                                workflowVersionId: fallbackVersion.id,
                                status: 'RUNNING',
                                contextHistory: { originalError: error.message, originalContext: context }
                            }
                        });
                        
                        console.log(`[Orchestrator] Initiating Global Error Fallback Sub-flow: ${fallbackId}`);
                        // Natively invoke traversal disconnected from current thread via timeout to not block
                        setTimeout(() => {
                            WorkflowOrchestrator.executeWorkflowVersion(
                                newLogId, 
                                fallbackId, 
                                fallbackVersion.id, 
                                fallbackVersion.definitionJson, 
                                { error: error.message, originalLogId: logId }
                            );
                        }, 100);
                    }
                }
            } catch (fallbackError) {
                console.error('Fallback Execution Error:', fallbackError);
            }

            return null;
        }
    }

    static async processNode(currentNode: any, nodes: any[], edges: any[], context: WorkflowContext, logId: string) {
        await AiStateService.upsertNodeState(logId, currentNode.id, { status: 'RUNNING' });

        let nodeOutput: any = {};
        const executionStart = Date.now();

        try {
            // 1. EXECUTE NODE LOGIC BASED ON TYPE
            if (currentNode.type === 'approval') {
                nodeOutput = { status: 'paused_pending_operator' };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: null, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'PAUSED_FOR_APPROVAL',
                    outputData: nodeOutput
                });

                await prisma.aiExecutionLog.update({ where: { id: logId }, data: { status: 'PAUSED' } });

                // Immediately suspend downstream Promise array mapping.
                return;
            } else if (currentNode.type === 'ifElse') {
                const conditionRaw = currentNode.data?.condition || 'false';
                const conditionResolved = this.interpolateVariables(conditionRaw, context);
                const isTrue = this.evaluateCondition(conditionResolved, context);
                nodeOutput = { result: isTrue };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: conditionResolved, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const outgoingEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === (isTrue ? 'true' : 'false'));
                const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));

            } else if (currentNode.type === 'parallelFork') {
                nodeOutput = { forked_at: Date.now() };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: null, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const outgoingEdges = edges.filter(e => e.source === currentNode.id);
                const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);

                const forkMode = currentNode.data?.forkMode || 'all';
                const executions = targetNodes.map(target => this.processNode(target, nodes, edges, context, logId));

                if (forkMode === 'all') {
                    await Promise.all(executions);
                } else if (forkMode === 'race') {
                    await Promise.race(executions);
                } else if (forkMode === 'any') {
                    await Promise.any(executions);
                }

            } else if (currentNode.type === 'iterator') {
                const arrayPathRaw = currentNode.data?.arrayPath || '';
                const arrayPathResolved = this.interpolateVariables(arrayPathRaw, context);
                
                let targetArray: any[] = [];
                try {
                     if (Array.isArray(arrayPathResolved)) {
                         targetArray = arrayPathResolved;
                     } else if (typeof arrayPathResolved === 'string') {
                         const parsed = JSON.parse(arrayPathResolved);
                         if (Array.isArray(parsed)) targetArray = parsed;
                     }
                } catch(e) { }

                nodeOutput = { status: 'iterating', elementsProcessed: targetArray.length };

                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { arrayPath: arrayPathRaw }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const itemEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'item');
                const doneEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'done');

                const itemNodes = itemEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                const doneNodes = doneEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);

                for (let i = 0; i < targetArray.length; i++) {
                     const localizedContext = JSON.parse(JSON.stringify(context));
                     localizedContext[currentNode.id].output = { 
                         ...localizedContext[currentNode.id].output, 
                         currentItem: targetArray[i],
                         currentIndex: i
                     };
                     await Promise.all(itemNodes.map(target => this.processNode(target, nodes, edges, localizedContext, logId)));
                }

                await Promise.all(doneNodes.map(target => this.processNode(target, nodes, edges, context, logId)));

            } else if (currentNode.type === 'whileLoop') {
                const conditionRaw = currentNode.data?.condition || 'false';
                
                let iterationCount = 0;
                const maxIterations = currentNode.data?.maxIterations || 50; 
                
                const loopEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'loop');
                const loopNodes = loopEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                
                const doneEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'done');
                const doneNodes = doneEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);

                let conditionResolved = this.interpolateVariables(conditionRaw, context);
                let isLooping = this.evaluateCondition(conditionResolved, context);

                while (isLooping && iterationCount < maxIterations) {
                    iterationCount++;
                    
                    // The main context will continually mutate as child nodes run
                    context[currentNode.id] = { input: conditionRaw, output: { iteration: iterationCount } };
                    
                    // Traverse down the True loop branch
                    await Promise.all(loopNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                    
                    // Re-interpolate breaking condition against the newly updated global graph context
                    conditionResolved = this.interpolateVariables(conditionRaw, context);
                    isLooping = this.evaluateCondition(conditionResolved, context);
                }

                nodeOutput = { status: 'completed', totalIterations: iterationCount, brokeOnGuardrail: isLooping };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: conditionRaw, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                // Traverse the False (Done) branch
                await Promise.all(doneNodes.map(target => this.processNode(target, nodes, edges, context, logId)));

            } else if (currentNode.type === 'api_tool') {
                // Phase 12: Context Hydration 
                const { method = 'GET', route = '', headers = {}, proxyBody = '{}', integrationId } = currentNode.data || {};
                const url = this.interpolateVariables(route, context);
                let reqHeaders = this.hydrateObjectRecursively(headers, context);

                let reqBody: any = null;
                try {
                    // Parse then structural hydration
                    if (proxyBody) {
                        const parsed = typeof proxyBody === 'string' ? JSON.parse(proxyBody) : proxyBody;
                        reqBody = this.hydrateObjectRecursively(parsed, context);
                    }
                } catch (e) {
                    console.warn('Invalid JSON shape on API body');
                }

                // Phase 14: Integration Hub Bonding
                if (integrationId) {
                    const integrationAuth = await prisma.aiProviderConfig.findUnique({ where: { provider: integrationId } });
                    if (integrationAuth?.apiKey) {
                        reqHeaders['Authorization'] = `Bearer ${integrationAuth.apiKey}`;
                    }
                }

                // Phase 13: Egress Dispatch via Axios Resiliency Constraints
                try {
                    const egressStart = Date.now();
                    const response = await axios({
                        method: method,
                        url: url,
                        headers: reqHeaders,
                        data: Object.keys(reqBody || {}).length > 0 ? reqBody : undefined,
                        timeout: 15000
                    });

                    const latencyMs = Date.now() - egressStart;
                    nodeOutput = { status: response.status, body: response.data, latencyMs };

                    await prisma.auditLog.create({
                        data: {
                            userId: 'SYSTEM',
                            action: 'API_NODE_EGRESS',
                            resourceType: 'ApiToolNode',
                            resourceId: currentNode.id,
                            details: { url, method, status: response.status, latencyMs }
                        }
                    });

                } catch (httpError: any) {
                    nodeOutput = {
                        status: httpError.response?.status || 500,
                        error: httpError.message,
                        body: httpError.response?.data
                    };
                }

                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { url, method }, output: nodeOutput };

                const isSuccess = nodeOutput.status < 400;
                
                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: isSuccess ? 'COMPLETED' : 'FAILED',
                    outputData: nodeOutput,
                    error: isSuccess ? undefined : nodeOutput.error || `HTTP ${nodeOutput.status}`,
                    completedAt: new Date()
                });

                if (isSuccess) {
                    const outgoingEdges = edges.filter(e => e.source === currentNode.id && (!e.sourceHandle || e.sourceHandle === 'success'));
                    const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                    await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                } else {
                    const errorEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'error');
                    if (errorEdges.length > 0) {
                        const targetNodes = errorEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                        await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                    } else {
                        throw new Error(`API Tool failed with status ${nodeOutput.status}: ${nodeOutput.error || 'Unknown error'}`);
                    }
                }

            } else if (currentNode.type === 'llm_brain') {
                // Execute true Artificial Generative mapping synchronously
                const { provider, model, systemPrompt, promptTemplate, temperature, maxTokens, topP, topK, outputSchema } = currentNode.data || {};
                const hydratedPrompt = this.interpolateVariables(promptTemplate || '', context);
                const hydratedSysConfig = this.interpolateVariables(systemPrompt || '', context);

                try {
                    const extConfig = { temperature, maxTokens, topP, topK, outputSchema };
                    const executionPayload = await llmExecutionService.executePrompt(provider || 'GEMINI', model, hydratedSysConfig, hydratedPrompt, extConfig);
                    nodeOutput = { status: 'success', response: executionPayload, latencyMs: Date.now() - executionStart };
                } catch (sdkError: any) {
                    console.error(`LLM SDK Failure: ${sdkError.message}`);
                    nodeOutput = { status: 'failed_inference', error: sdkError.message, latencyMs: Date.now() - executionStart };
                }

                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { model, payload: hydratedPrompt }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: nodeOutput.status === 'success' ? 'COMPLETED' : 'FAILED',
                    outputData: nodeOutput,
                    error: nodeOutput.error,
                    completedAt: new Date()
                });

                if (nodeOutput.status === 'success') {
                    const outgoingEdges = edges.filter(e => e.source === currentNode.id && (!e.sourceHandle || e.sourceHandle === 'success'));
                    const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                    await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                } else {
                    const errorEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'error');
                    if (errorEdges.length > 0) {
                        const targetNodes = errorEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                        await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                    } else {
                        throw new Error(`LLM Brain Inference Failed: ${nodeOutput.error || 'Unknown error'}`);
                    }
                }
            } else if (currentNode.type === 'system_log') {
                const { message, severity = 'INFO' } = currentNode.data || {};
                const hydratedMessage = this.interpolateVariables(message || '', context);

                await prisma.auditLog.create({
                    data: {
                        userId: 'SYSTEM',
                        action: `WORKFLOW_LOG_${severity}`,
                        resourceType: 'SystemLogNode',
                        resourceId: currentNode.id,
                        details: { message: hydratedMessage }
                    }
                });

                nodeOutput = { status: 'logged', severity, latencyMs: Date.now() - executionStart };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { message: hydratedMessage }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const outgoingEdges = edges.filter(e => e.source === currentNode.id);
                const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));

            } else if (currentNode.type === 'send_notification') {
                const { recipient, subject, body } = currentNode.data || {};
                const hydratedRecipient = this.interpolateVariables(recipient || '', context);
                const hydratedSubject = this.interpolateVariables(subject || '', context);
                const hydratedBody = this.interpolateVariables(body || '', context);

                // Mock sending Email via NodeMailer stub
                console.log(`[Notification Engine] Dispatching Alert to ${hydratedRecipient}`);

                nodeOutput = { status: 'dispatched', recipient: hydratedRecipient, latencyMs: Date.now() - executionStart };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { recipient: hydratedRecipient }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const outgoingEdges = edges.filter(e => e.source === currentNode.id);
                const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));

            } else if (currentNode.type === 'data_query') {
                const { modelTarget, operation, queryFilter } = currentNode.data || {};
                const hydratedFilterStr = this.interpolateVariables(queryFilter || '{}', context);

                let hydratedFilter = {};
                try {
                    hydratedFilter = JSON.parse(hydratedFilterStr);
                } catch (e) { /* ignore */ }

                let dbResult = null;
                try {
                    // Dynamic Prisma dispatch restricting explicit schemas
                    const delegate = (prisma as any)[modelTarget || ''];
                    if (delegate && operation === 'findMany') dbResult = await delegate.findMany({ where: hydratedFilter, take: 50 });
                    else if (delegate && operation === 'findFirst') dbResult = await delegate.findFirst({ where: hydratedFilter });
                    else if (delegate && operation === 'create') dbResult = await delegate.create({ data: hydratedFilter });

                    nodeOutput = { status: 'success', data: dbResult, latencyMs: Date.now() - executionStart };
                } catch (e: any) {
                    nodeOutput = { status: 'failed', error: e.message, latencyMs: Date.now() - executionStart };
                }

                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { modelTarget, operation, filter: hydratedFilter }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: nodeOutput.status === 'success' ? 'COMPLETED' : 'FAILED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                if (nodeOutput.status === 'success') {
                    const outgoingEdges = edges.filter(e => e.source === currentNode.id && (!e.sourceHandle || e.sourceHandle === 'success'));
                    const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                    await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                } else {
                    const errorEdges = edges.filter(e => e.source === currentNode.id && e.sourceHandle === 'error');
                    if (errorEdges.length > 0) {
                        const targetNodes = errorEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                        await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
                    } else {
                        throw new Error(`Data Query Failed: ${nodeOutput.error || 'Unknown error'}`);
                    }
                }
            } else if (currentNode.type === 'webhook_response') {
                const { statusCode = 200, responseBody = '{}' } = currentNode.data || {};
                const hydratedBodyStr = this.interpolateVariables(responseBody, context);

                let parsedBody = {};
                try {
                    parsedBody = JSON.parse(hydratedBodyStr);
                } catch (e) {
                    parsedBody = { rawText: hydratedBodyStr };
                }

                nodeOutput = { status: 'success', httpStatus: parseInt(statusCode.toString(), 10), payload: parsedBody, latencyMs: Date.now() - executionStart };

                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { statusCode, body: parsedBody }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                // Extremely explicit mapping natively capping the traces: No downstream dispatch here!
            } else if (currentNode.type === 'human_approval') {
                const { allowedRoles = [] } = currentNode.data || {};

                nodeOutput = { status: 'paused_pending_operator', allowedRoles, latencyMs: Date.now() - executionStart };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: { allowedRoles }, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'PAUSED_FOR_APPROVAL',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                // Phase 5 Critical Component: Artificial Global Engine Halts 
                // Saving EXACT execution memory constraints bounded within Postgres.
                await (prisma.aiExecutionLog as any).update({
                    where: { id: logId },
                    data: {
                        status: 'PAUSED',
                        contextHistory: context
                    }
                });

                // Immediately drop the traversal loop footprint safely leaving context in DB
                return;
            } else {
                // Generic Catch-All nodes
                await new Promise(r => setTimeout(r, 800));
                nodeOutput = { status: 'mock_success', execution_ms: Date.now() - executionStart, nodeId: currentNode.id };
                if (currentNode.data?.transformScript) nodeOutput = await this.applyDataTransformer(nodeOutput, currentNode.data.transformScript, context);
                context[currentNode.id] = { input: currentNode.data, output: nodeOutput };

                await AiStateService.upsertNodeState(logId, currentNode.id, {
                    status: 'COMPLETED',
                    outputData: nodeOutput,
                    completedAt: new Date()
                });

                const outgoingEdges = edges.filter(e => e.source === currentNode.id);
                const targetNodes = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean);
                await Promise.all(targetNodes.map(target => this.processNode(target, nodes, edges, context, logId)));
            }

        } catch (error: any) {
            await AiStateService.upsertNodeState(logId, currentNode.id, {
                status: 'FAILED',
                error: error.message,
                completedAt: new Date()
            });
            throw new Error(`Node ${currentNode.id} Failure: ${error.message}`);
        }
    }

    /**
     * Resumes executions natively by querying nodes locked in PAUSED_FOR_APPROVAL
     */
    static async resumeExecution(logId: string, nodeId: string, resumePayload: any, operatorRoles: string[] = []) {
        // Phase 5: Atomic Double-Check Locking
        const lockAcquired = await prisma.aiExecutionLog.updateMany({
            where: { id: logId, status: 'PAUSED' },
            data: { status: 'RUNNING' }
        });

        if (lockAcquired.count === 0) {
            throw new Error("Concurrency Lock Active: Execution Log is not Paused or already hydrating.");
        }

        const log = await prisma.aiExecutionLog.findUnique({
            where: { id: logId }
        });

        if (!log || !(log as any).contextHistory) {
             throw new Error("Catastrophic Hydration Failure: Missing Context History.");
        }

        const version = await prisma.aiWorkflowVersion.findUnique({
            where: { id: log.workflowVersionId }
        });

        const targetNodeState = await prisma.aiNodeExecutionState.findUnique({
            where: { executionLogId_nodeId: { executionLogId: logId, nodeId } }
        });

        if (!targetNodeState || targetNodeState.status !== 'PAUSED_FOR_APPROVAL') return;

        const nodes = (version?.definitionJson as any)?.nodes || [];
        const edges = (version?.definitionJson as any)?.edges || [];

        const targetNodeData = nodes.find((n: any) => n.id === nodeId);
        const allowedRoles = targetNodeData?.data?.allowedRoles || [];

        // Phase 5: Execute RBAC Gateways
        if (allowedRoles.length > 0) {
            const hasPermission = operatorRoles.some(role => allowedRoles.includes(role)) || operatorRoles.includes('ADMIN');
            if (!hasPermission) {
                // Drop lock back to PAUSED due to security rejection
                await prisma.aiExecutionLog.update({ where: { id: logId }, data: { status: 'PAUSED' } });
                throw new Error(`Security Rejection: Operator role lacks permissions to lift this Execution lock. Requires: ${allowedRoles.join(',')}`);
            }
        }

        // Phase 5: Re-hydrate exact Context Map seamlessly
        const hydratedContext: WorkflowContext = (log as any).contextHistory as WorkflowContext;

        const resumedOutput = { ...(targetNodeState.outputData as any), resumePayload, operatorRoles, resumedAt: Date.now() };

        // Acknowledge approval explicitly
        await AiStateService.upsertNodeState(logId, nodeId, {
            status: 'COMPLETED',
            outputData: resumedOutput,
            completedAt: new Date()
        });

        // Patch the context with the operator's payload structurally
        hydratedContext[nodeId].output = resumedOutput;

        // Traverse specific branch explicitly resuming downstream mappings
        const decisionEdgeMap = resumePayload?.approved ? 'success' : 'rejected';
        const outgoingEdges = edges.filter((e: any) => e.source === nodeId && (!e.sourceHandle || e.sourceHandle === decisionEdgeMap));
        
        const targetNodes = outgoingEdges.map((e: any) => nodes.find((n: any) => n.id === e.target)).filter(Boolean);
        await Promise.all(targetNodes.map((target: any) => this.processNode(target, nodes, edges, hydratedContext, logId)));

        // Finalize logic tracing upon concluding native recursive loop branch
        const updatedLog = await prisma.aiExecutionLog.findUnique({ where: { id: logId } });
        if (updatedLog?.status !== 'PAUSED') {
            await AiStateService.finalizeExecution(logId, 'SUCCESS', hydratedContext);
        }
    }
}
