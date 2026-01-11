import { Router } from 'express';
import healthRoutes from './health.js';
import authRoutes from './auth.js';
import notesRoutes from './notes.js';
import collectionsRoutes from './collections.js';
import attachmentsRoutes from './attachments.js';
import searchRoutes from './search.js';

const router = Router();

// Health and metrics (no auth)
router.use('/', healthRoutes);

// API v1 routes
const v1Router = Router();
v1Router.use('/auth', authRoutes);
v1Router.use('/notes', notesRoutes);
v1Router.use('/notes', attachmentsRoutes); // Nested under /notes/:noteId/attachments
v1Router.use('/collections', collectionsRoutes);
v1Router.use('/search', searchRoutes);

router.use('/api/v1', v1Router);

export default router;
