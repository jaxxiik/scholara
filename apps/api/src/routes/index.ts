import * as newsletter from '../controllers/newsletter';
import * as recommendations from '../controllers/recommendations';
import { assistant } from '../controllers/assistant';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import * as staff from '../controllers/staff';
import * as content from '../controllers/content';
import { job } from '../controllers/jobs';
import * as ingestion from '../controllers/ingestion';
import * as auth from '../controllers/auth';
import { event } from '../controllers/events';
import * as scholarships from '../controllers/scholarships';
import {
  requireAdmin,
  requireOwner,
  requirePasswordChanged,
} from '../middleware/auth';
import * as publishing from '../controllers/publishing';
export const router = Router();
const loginLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
const aiLimit = rateLimit({
  windowMs: 60000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
router.post('/admin/auth/login', loginLimit, auth.loginController);
router.post('/admin/auth/logout', auth.logoutController);
router.get('/admin/auth/me', requireAdmin, auth.meController);
router.get('/scholarships', scholarships.list());
router.get('/scholarships/:slug', scholarships.detail);
router.get('/scholarships/:slug/related', scholarships.related);
router.post(
  '/scholarships/:slug/events',
  rateLimit({
    windowMs: 60000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  event,
);
router.post(
  '/assistant',
  rateLimit({
    windowMs: 15 * 60000,
    limit: 8,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  assistant,
);
const newsletterLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
router.post('/newsletter/subscribe', newsletterLimit, newsletter.subscribe);
router.post('/newsletter/confirm', newsletterLimit, newsletter.confirm);
router.post('/newsletter/unsubscribe', newsletterLimit, newsletter.unsubscribe);
router.get('/faqs', content.publicFaqs);
router.post(
  '/inquiries',
  rateLimit({
    windowMs: 3600000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  content.inquiry,
);
router.get('/sitemap-data', publishing.sitemap);
router.get('/meta/filters', publishing.facets);
const admin = Router();
admin.use(requireAdmin);
admin.post(
  '/auth/password',
  rateLimit({
    windowMs: 15 * 60000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  staff.password,
);
admin.use(requirePasswordChanged);
admin.get('/staff', requireOwner, staff.list);
admin.post('/staff', requireOwner, staff.create);
admin.put('/staff/:id/status', requireOwner, staff.status);
admin.post('/staff/:id/password', requireOwner, staff.reset);
admin.get('/faqs', requireOwner, content.faqs);
admin.post('/faqs', requireOwner, content.createFaq);
admin.put('/faqs/:id', requireOwner, content.updateFaq);
admin.delete('/faqs/:id', requireOwner, content.deleteFaq);
admin.get('/inquiries', requireOwner, content.inquiries);
admin.put('/inquiries/:id', requireOwner, content.resolve);
admin.get('/scholarships', scholarships.list(true));
admin.post('/scholarships', scholarships.create);
admin.get('/scholarships/:id', scholarships.adminDetail);
admin.put('/scholarships/:id', scholarships.update);
admin.delete('/scholarships/:id', requireOwner, scholarships.remove);
admin.post(
  '/scholarships/:id/verify',
  requireOwner,
  aiLimit,
  scholarships.verify,
);
admin.post(
  '/banners',
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      cb(
        null,
        ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype),
      );
    },
  }).single('image'),
  scholarships.banner,
);
admin.get('/ai-drafts', recommendations.drafts);
admin.get('/ai-drafts/:id', recommendations.draft);
admin.post('/ai-drafts/:id/approve', recommendations.approveDraft);
admin.post('/ai-drafts/:id/reject', recommendations.rejectDraft);
admin.get('/recommendations', recommendations.pending);
admin.get('/recommendations/status', recommendations.status);
admin.get('/recommendations/:id', recommendations.detail);
admin.put('/recommendations/:id/banner', recommendations.banner);
admin.post('/recommendations/:id/:action', recommendations.moderate);
admin.post(
  '/ingestion/run',
  requireOwner,
  rateLimit({
    windowMs: 60000,
    limit: 1,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  recommendations.run,
);
admin.get('/moderation', requireOwner, publishing.pending);
admin.post('/moderation/bulk-approve', requireOwner, publishing.bulk);
admin.post('/moderation/:id/:action', requireOwner, publishing.moderate);
admin.get('/settings', requireOwner, publishing.settings);
admin.put('/settings', requireOwner, publishing.saveSettings);
admin.get('/analytics', requireOwner, publishing.analytics);
admin.post('/ai/magic-paste', requireOwner, aiLimit, ingestion.magic);
admin.get('/ingestion/sources', requireOwner, ingestion.sources);
admin.post('/ingestion/sources', requireOwner, ingestion.create);
admin.put('/ingestion/sources/:id', requireOwner, ingestion.update);
admin.delete('/ingestion/sources/:id', requireOwner, ingestion.remove);
admin.get('/ingestion/runs', requireOwner, ingestion.runs);
router.use('/admin', admin);
router.post('/jobs/:job', job);
