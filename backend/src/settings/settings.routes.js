import { Router } from 'express';
import { settingsService } from './settings.service.js';

const router = Router();

router.get('/', async (_request, response) => {
  response.json(await settingsService.getCurrent());
});

router.put('/', async (request, response) => {
  response.json(await settingsService.save(request.body || {}));
});

export default router;
