import { Router } from 'express';
import axios from 'axios';

const router = Router();
// Gateway spoke routes live at /spoke-objects (no /api prefix)
const GATEWAY_BASE = process.env.API_GATEWAY_URL?.replace(/\/api$/, '') || 'http://localhost:11400';

// Configure strict service-to-service auth using the caller's JWT context if needed
const getGatewayHeaders = (req: any) => {
    const headers: Record<string, string> = {
        'X-App-Source': (Array.isArray(req.headers['x-app-source']) ? req.headers['x-app-source'][0] : req.headers['x-app-source']) || 'spoke-template'
    };
    if (req.headers['x-tenant-id']) {
        headers['X-Tenant-Id'] = Array.isArray(req.headers['x-tenant-id']) ? req.headers['x-tenant-id'][0] : req.headers['x-tenant-id'];
    }
    if (req.headers.authorization) {
        headers['Authorization'] = req.headers.authorization;
    }
    return headers;
};

router.get('/', async (req, res) => {
    try {
        const query = req.url.split('?')[1] ? `?${req.url.split('?')[1]}` : '';
        const response = await axios.get(`${GATEWAY_BASE}/spoke-objects${query}`, {
            headers: getGatewayHeaders(req)
        });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.get('/templates', async (req, res) => {
    try {
        const response = await axios.get(`${GATEWAY_BASE}/spoke-objects/templates`, {
            headers: getGatewayHeaders(req)
        });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // The BFF uniquely aggregates the Spoke Object Data AND its UI Template Schema in one call
        const [objRes, templatesRes] = await Promise.all([
            axios.get(`${GATEWAY_BASE}/spoke-objects/${id}`, { headers: getGatewayHeaders(req) }),
            axios.get(`${GATEWAY_BASE}/spoke-objects/templates`, { headers: getGatewayHeaders(req) })
        ]);

        const spoke = objRes.data.data;
        const templates = templatesRes.data.data;
        
        // Find matching template to merge into UI payload
        const template = templates.find((t: any) => t.name === spoke.kind);

        res.json({
            success: true,
            data: {
                ...spoke,
                uiSchema: template ? template.schema : null 
            }
        });
    } catch (error: any) {
         res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

// Pass through mutations — Templates
router.post('/templates', async (req, res) => {
    try {
        const response = await axios.post(`${GATEWAY_BASE}/spoke-objects/templates`, req.body, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.patch('/templates/:id', async (req, res) => {
    try {
        const response = await axios.patch(`${GATEWAY_BASE}/spoke-objects/templates/${req.params.id}`, req.body, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.delete('/templates/:id', async (req, res) => {
    try {
        const response = await axios.delete(`${GATEWAY_BASE}/spoke-objects/templates/${req.params.id}`, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

// Pass through mutations — Spoke Objects
router.post('/', async (req, res) => {
    try {
        const response = await axios.post(`${GATEWAY_BASE}/spoke-objects`, req.body, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.patch('/:id', async (req, res) => {
    try {
        const response = await axios.patch(`${GATEWAY_BASE}/spoke-objects/${req.params.id}`, req.body, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const response = await axios.delete(`${GATEWAY_BASE}/spoke-objects/${req.params.id}`, { headers: getGatewayHeaders(req) });
        res.json(response.data);
    } catch (error: any) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Gateway Error' });
    }
});

export default router;
