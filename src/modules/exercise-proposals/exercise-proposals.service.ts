import { ExerciseProposalsRepository } from './exercise-proposals.repository.js';
import type{ CreateProposalDto, ReviewProposalDto } from './exercise-proposals.dto.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError.js';

export class ExerciseProposalsService {
  private readonly repo = new ExerciseProposalsRepository();

  async list(filters: { trainingId?: number; status?: string; proposedBy?: number }) {
    return this.repo.findWithFilters(filters);
  }

  async getById(id: number) {
    const proposal = await this.repo.findById(id);
    if (!proposal) throw new NotFoundError('Exercise proposal');
    return proposal;
  }

  async create(proposedBy: number, dto: CreateProposalDto) {
    return this.repo.create({
      training_id: dto.trainingId ?? null,
      proposed_by: proposedBy,
      titre: dto.titre,
      description: dto.description ?? null,
    });
  }

  async review(id: number, reviewedBy: number, dto: ReviewProposalDto) {
    const proposal = await this.repo.findById(id);
    if (!proposal) throw new NotFoundError('Exercise proposal');
    if (proposal.status !== 'PENDING') throw new BadRequestError('This proposal has already been reviewed');
    return this.repo.review(id, dto.status, reviewedBy, dto.reviewComment);
  }
}
