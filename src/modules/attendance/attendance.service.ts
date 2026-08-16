import { AttendanceRepository } from './attendance.repository.js';
import type{ MarkAttendanceDto } from './attendance.dto.js';
import { NotFoundError } from '../../shared/errors/AppError.js';
import { query } from '../../config/database.js';

export class AttendanceService {
  private readonly repo = new AttendanceRepository();

  private async assertTrainingExists(trainingId: number) {
    const result = await query('SELECT 1 FROM trainings WHERE id = $1', [trainingId]);
    if ((result.rowCount ?? 0) === 0) throw new NotFoundError('Training');
  }

  async mark(trainingId: number, dto: MarkAttendanceDto) {
    await this.assertTrainingExists(trainingId);
    return this.repo.upsert(trainingId, dto.playerId, dto.status, dto.comment);
  }

  async bulkMark(trainingId: number, entries: MarkAttendanceDto[]) {
    await this.assertTrainingExists(trainingId);
    const results = [];
    for (const entry of entries) {
      results.push(await this.repo.upsert(trainingId, entry.playerId, entry.status, entry.comment));
    }
    return results;
  }

  async listByTraining(trainingId: number) {
    await this.assertTrainingExists(trainingId);
    return this.repo.listByTraining(trainingId);
  }

  async listByPlayer(playerId: number) {
    return this.repo.listByPlayer(playerId);
  }
}
