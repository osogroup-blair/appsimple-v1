import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import spokeRoutes from './routes/spoke.routes';

const app = express();
const PORT = process.env.PORT || 11406;
const JWT_SECRET = process.env.JWT_SECRET || 'appsimple-dev-secret';

// Locked CORS instead of wildcard
const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',') 
    : ['http://localhost:11401', 'http://localhost:11402', 'http://localhost:11403', 'http://localhost:5173'];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));
app.use(express.json());

// Auth Middleware
const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid token format' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        (req as any).user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token' });
    }
};

// Middleware for logging
app.use((req, res, next) => {
    console.log(`[BFF] ${req.method} ${req.url}`);
    next();
});

// Route aggregation
app.use('/bff/ui/spoke-objects', requireAuth, spokeRoutes);

app.get('/health', (req, res) => res.json({ status: 'BFF OK' }));

app.listen(PORT, () => {
    console.log(`BFF Service running on http://localhost:${PORT}`);
});
