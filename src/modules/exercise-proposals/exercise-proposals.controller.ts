import type{ Request, Response } from 'express';
import { ExerciseProposalsService } from './exercise-proposals.service.js';
import { sendSuccess, sendCreated } from '../../shared/responses/ApiResponse.js';
import { UnauthorizedError } from '../../shared/errors/AppError.js';

export class ExerciseProposalsController {
  private readonly service = new ExerciseProposalsService();

  list = async (req: Request, res: Response): Promise<void> => {
    const filters = {
      trainingId: req.query.trainingId ? Number(req.query.trainingId) : undefined,
      status: req.query.status as string | undefined,
      proposedBy: req.query.proposedBy ? Number(req.query.proposedBy) : undefined,
    };
    sendSuccess(res, await this.service.list(filters));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await this.service.getById(Number(req.params.id)));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    sendCreated(res, await this.service.create(req.user.sub, req.body), 'Proposal submitted for review');
  };

  review = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    sendSuccess(res, await this.service.review(Number(req.params.id), req.user.sub, req.body), 'Proposal reviewed');
  };
}
