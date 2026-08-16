import type{ Request, Response } from 'express';
import { WeeklyPlanningsService } from './weekly-plannings.service.js';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/responses/ApiResponse.js';

export class WeeklyPlanningsController {
  private readonly service = new WeeklyPlanningsService();

  list = async (req: Request, res: Response): Promise<void> => {
    const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
    const seasonId = req.query.seasonId ? Number(req.query.seasonId) : undefined;
    sendSuccess(res, await this.service.list(teamId, seasonId));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await this.service.getById(Number(req.params.id)));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    sendCreated(res, await this.service.create(req.body), 'Weekly planning created');
  };

  update = async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await this.service.update(Number(req.params.id), req.body), 'Weekly planning updated');
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.remove(Number(req.params.id));
    sendNoContent(res);
  };

  upsertSlot = async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await this.service.upsertSlot(Number(req.params.id), req.body), 'Slot saved');
  };

  listSlots = async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await this.service.listSlots(Number(req.params.id)));
  };
}
