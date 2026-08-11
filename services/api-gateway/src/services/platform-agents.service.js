"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlatformAgentsService = void 0;
var client_1 = require("../db/client");
var llm_execution_service_1 = require("./llm-execution.service");
var PlatformAgentsService = /** @class */ (function () {
    function PlatformAgentsService() {
    }
    /**
     * Data Seeder Agent
     * Fetches newly compiled SpokeTemplates for the app, queries Gemini for realistic mock data,
     * and injects it into the respective dynamic database tables.
     */
    PlatformAgentsService.executeDataSeeder = function (applicationId, tenantId, onProgress) {
        return __awaiter(this, void 0, void 0, function () {
            var templates, tenantPrefix, i, template, tableName, schemaDef, promptSchema, _i, schemaDef_1, field, jsonType, systemPrompt, aiResponse, records, e_1, err_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 13, , 14]);
                        onProgress('Data Seeder: Analyzing compiled templates...', 86);
                        return [4 /*yield*/, client_1.default.spokeTemplate.findMany({
                                where: { applicationId: applicationId, tenantId: tenantId }
                            })];
                    case 1:
                        templates = _a.sent();
                        if (templates.length === 0)
                            return [2 /*return*/];
                        tenantPrefix = tenantId ? "spk_".concat(tenantId, "_").replace(/-/g, '_') : "spk_".concat(applicationId, "_").replace(/-/g, '_');
                        i = 0;
                        _a.label = 2;
                    case 2:
                        if (!(i < templates.length)) return [3 /*break*/, 12];
                        template = templates[i];
                        tableName = "".concat(tenantPrefix).concat(template.name.replace(/[^a-zA-Z0-9_]/g, ''));
                        onProgress("Data Seeder: Generating records for [".concat(template.name, "]..."), 86 + Math.floor((i / templates.length) * 3));
                        schemaDef = template.schema;
                        if (!schemaDef || schemaDef.length === 0)
                            return [3 /*break*/, 11];
                        promptSchema = { type: 'array', items: { type: 'object', properties: {}, required: [] } };
                        for (_i = 0, schemaDef_1 = schemaDef; _i < schemaDef_1.length; _i++) {
                            field = schemaDef_1[_i];
                            if (field.name === 'id')
                                continue; // Database generates ID
                            jsonType = 'string';
                            if (field.type === 'Float' || field.type === 'Int' || field.type === 'number')
                                jsonType = 'number';
                            if (field.type === 'Boolean' || field.type === 'boolean')
                                jsonType = 'boolean';
                            promptSchema.items.properties[field.name] = { type: jsonType };
                            if (field.required)
                                promptSchema.items.required.push(field.name);
                        }
                        systemPrompt = "You are an expert Data Seeder Agent. Generate realistic, context-aware dummy data for a database table named \"".concat(template.name, "\". Description: ").concat(template.description || 'N/A', ". Output exactly 5 records as a JSON array matching the requested schema. Do not include nested relational objects unless specified as primitive fields.");
                        return [4 /*yield*/, llm_execution_service_1.llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, "Generate 5 records.", { outputSchema: JSON.stringify(promptSchema) })];
                    case 3:
                        aiResponse = _a.sent();
                        _a.label = 4;
                    case 4:
                        _a.trys.push([4, 10, , 11]);
                        records = JSON.parse(aiResponse);
                        if (!(Array.isArray(records) && records.length > 0)) return [3 /*break*/, 9];
                        if (!client_1.default[tableName]) return [3 /*break*/, 6];
                        return [4 /*yield*/, client_1.default[tableName].createMany({
                                data: records,
                                skipDuplicates: true
                            })];
                    case 5:
                        _a.sent();
                        return [3 /*break*/, 9];
                    case 6:
                        if (!client_1.default[template.name]) return [3 /*break*/, 8];
                        return [4 /*yield*/, client_1.default[template.name].createMany({
                                data: records,
                                skipDuplicates: true
                            })];
                    case 7:
                        _a.sent();
                        return [3 /*break*/, 9];
                    case 8:
                        console.warn("[Data Seeder] Dynamic Prisma model not found for ".concat(tableName, " or ").concat(template.name));
                        _a.label = 9;
                    case 9: return [3 /*break*/, 11];
                    case 10:
                        e_1 = _a.sent();
                        console.error("[Data Seeder] Failed to parse or insert data for ".concat(template.name), e_1);
                        return [3 /*break*/, 11];
                    case 11:
                        i++;
                        return [3 /*break*/, 2];
                    case 12:
                        onProgress('Data Seeder: Completed.', 89);
                        return [3 /*break*/, 14];
                    case 13:
                        err_1 = _a.sent();
                        console.error('[Data Seeder Agent] Error:', err_1);
                        return [3 /*break*/, 14];
                    case 14: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Advanced Page Builder Agent
     * Fetches empty Pages, queries Gemini for Split Architecture code, and saves
     * it directly to the Page database model for dynamic runtime rendering.
     */
    PlatformAgentsService.executePageBuilder = function (applicationId, tenantId, onProgress) {
        return __awaiter(this, void 0, void 0, function () {
            var pages, appRecord, boSection, availableModels, systemPrompt, schema, i, page, prompt_1, aiResponse, rawPayload, view_config, finalContent, e_2, err_2;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 10, , 11]);
                        onProgress('Page Builder: Analyzing pending pages...', 90);
                        return [4 /*yield*/, client_1.default.page.findMany({
                                where: {
                                    applicationId: applicationId,
                                    OR: [
                                        { status: 'DRAFT' },
                                        { content: { equals: null } }
                                    ]
                                }
                            })];
                    case 1:
                        pages = _b.sent();
                        if (pages.length === 0)
                            return [2 /*return*/];
                        return [4 /*yield*/, client_1.default.application.findUnique({
                                where: { id: applicationId },
                                include: { activeBlueprintVersion: { include: { sections: true } } }
                            })];
                    case 2:
                        appRecord = _b.sent();
                        boSection = (_a = appRecord === null || appRecord === void 0 ? void 0 : appRecord.activeBlueprintVersion) === null || _a === void 0 ? void 0 : _a.sections.find(function (s) { return s.sectionKey === 'business_objects'; });
                        availableModels = boSection && Array.isArray(boSection.data)
                            ? boSection.data.map(function (d) { return d.name; }).join(', ')
                            : 'None';
                        systemPrompt = "You are an expert React Advanced Page Engineer building for the AppSimple platform. \nCRITICAL CONSTRAINTS:\n1. You MUST generate an AgentFirstPageData structure.\n2. The code MUST heavily utilize components from '@appsimple/ui' (e.g. Card, Button, Input, Table, Badge, Separator, Select, Dialog) and standard HTML tags for layout (div, span, h1-h6) styled with TailwindCSS. DO NOT use fictional components like <UI.Flex>, <UI.Grid>, or <UI.Heading>.\n3. DO NOT hardcode raw HTML elements (like <table> or <button>) when an @appsimple/ui equivalent exists.\n4. The code is executed dynamically via 'react-live' inside a wrapper function:\n   function AdvancedPage({ data }) {\n      [YOUR transformSource GOES HERE]\n      return (\n      [YOUR returnSource GOES HERE]\n      );\n   }\n5. CRITICAL: 'transformSource' MUST ONLY contain raw React hooks. You MUST prefix all hooks with 'React.' (e.g., React.useState, React.useEffect). DO NOT use 'import' or 'export'. Do not wrap it in a function.\n6. CRITICAL: 'returnSource' MUST ONLY contain raw JSX. You MUST prefix all AppSimple UI components with 'UI.' (e.g. <UI.Card>, <UI.Button>, <UI.Table>). Standard HTML tags (div, span) should NOT be prefixed. DO NOT use 'import', 'export', or define functions inside it. DO NOT include the 'return' keyword itself.\n7. Any required libraries or UI components are already globally scoped. Do not import them. Icons MUST be prefixed with 'Lucide.' (e.g., <Lucide.Search />, <Lucide.Plus />). Do NOT use UI for icons.\n8. LIVE DATA FETCHING: You MUST generate a \"view_config\" block to pull live data from the database. The 'data' prop injected into your component will contain the results of this view_config (e.g. data.getRecords).\nAVAILABLE DATA MODELS: ".concat(availableModels);
                        schema = "{ \"page_code\": { \"engine\": \"react\", \"source\": \"export default function Output() { return <div/>; }\", \"transformSource\": \"\", \"returnSource\": \"\", \"dependencies\": {} }, \"page_data\": { \"schema\": {}, \"dynamic_bindings\": [], \"mock_payload\": {}, \"queries\": [] }, \"page_config\": { \"seo\": { \"title\": \"...\", \"description\": \"...\" }, \"security\": { \"public\": false, \"roles\": [] } }, \"view_config\": { \"getRecords\": { \"model\": \"ModelName\", \"action\": \"findMany\", \"take\": 50 } } }";
                        i = 0;
                        _b.label = 3;
                    case 3:
                        if (!(i < pages.length)) return [3 /*break*/, 9];
                        page = pages[i];
                        onProgress("Page Builder: Generating Split-Architecture for [".concat(page.slug, "]..."), 91 + Math.floor((i / pages.length) * 4));
                        prompt_1 = "Generate an advanced page layout for: ".concat(page.title, ". Slug: ").concat(page.slug, ". This page needs to be a fully functional layout matching its name and standard business practices. Ensure it imports and uses @appsimple/ui components.");
                        return [4 /*yield*/, llm_execution_service_1.llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, prompt_1, { outputSchema: schema })];
                    case 4:
                        aiResponse = _b.sent();
                        _b.label = 5;
                    case 5:
                        _b.trys.push([5, 7, , 8]);
                        rawPayload = JSON.parse(aiResponse);
                        view_config = rawPayload.view_config, finalContent = __rest(rawPayload, ["view_config"]);
                        return [4 /*yield*/, client_1.default.page.update({
                                where: { id: page.id },
                                data: {
                                    component: 'advanced', // Force advanced builder format
                                    status: 'LIVE', // Auto-publish for the user
                                    content: finalContent,
                                    viewConfig: view_config || null
                                }
                            })];
                    case 6:
                        _b.sent();
                        return [3 /*break*/, 8];
                    case 7:
                        e_2 = _b.sent();
                        console.error("[Page Builder] Failed to parse or update page ".concat(page.slug), e_2);
                        return [3 /*break*/, 8];
                    case 8:
                        i++;
                        return [3 /*break*/, 3];
                    case 9:
                        onProgress('Page Builder: Completed.', 95);
                        return [3 /*break*/, 11];
                    case 10:
                        err_2 = _b.sent();
                        console.error('[Page Builder Agent] Error:', err_2);
                        return [3 /*break*/, 11];
                    case 11: return [2 /*return*/];
                }
            });
        });
    };
    return PlatformAgentsService;
}());
exports.PlatformAgentsService = PlatformAgentsService;
