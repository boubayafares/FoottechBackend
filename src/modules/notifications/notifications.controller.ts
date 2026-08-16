import type{ Request, Response } from 'express';
import { NotificationsService } from './notifications.service.js';
import { sendSuccess, sendCreated } from '../../shared/responses/ApiResponse.js';
import { UnauthorizedError } from '../../shared/errors/AppError.js';

export class NotificationsController {
  private readonly service = new NotificationsService();

  listMine = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    sendSuccess(res, await this.service.listForUser(req.user.sub));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    sendCreated(res, await this.service.create(req.body), 'Notification sent');
  };

  broadcast = async (req: Request, res: Response): Promise<void> => {
    sendCreated(res, await this.service.broadcastToTeam(req.body), 'Notification broadcast to team');
  };

  markAsRead = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    await this.service.markAsRead(Number(req.params.id), req.user.sub);
    sendSuccess(res, null, 'Marked as read');
  };

  markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    await this.service.markAllAsRead(req.user.sub);
    sendSuccess(res, null, 'All notifications marked as read');
  };

  registerPushToken = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    await this.service.registerPushToken(req.user.sub, req.body.token, req.body.platform);
    sendSuccess(res, null, 'Push token registered');
  };
}
