import { MatchesRepository } from './matches.repository.js';
import type{ CreateMatchDto, SetLineupDto, CreateMatchEventDto, UpsertPlayerStatDto, UpsertEvaluationDto } from './matches.dto.js';
import { NotFoundError } from '../../shared/errors/AppError.js';

export class MatchesService {
  private readonly repo = new MatchesRepository();

  async list(filters: { teamId?: number | undefined; seasonId?: number | undefined; status?: string | undefined }) {
    return this.repo.findWithFilters(filters);
  }

  async getById(id: number) {
    const match = await this.repo.findById(id);
    if (!match) throw new NotFoundError('Match');
    return match;
  }

  async create(dto: CreateMatchDto) {
    return this.repo.create({
      team_id: dto.teamId,
      season_id: dto.seasonId ?? null,
      adversaire: dto.adversaire,
      date_heure: dto.dateHeure,
      lieu: dto.lieu ?? null,
      is_home: dto.isHome ?? true,
      formation: dto.formation ?? null,
    });
  }

  async updateStatus(id: number, status: string) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Match');
    return this.repo.updateStatus(id, status);
  }

  async remove(id: number) {
    const deleted = await this.repo.delete(id);
    if (!deleted) throw new NotFoundError('Match');
  }

  private async assertMatchExists(id: number) {
    const match = await this.repo.findById(id);
    if (!match) throw new NotFoundError('Match');
    return match;
  }

  // --- Lineup ---

  async setLineup(matchId: number, dto: SetLineupDto, selectedBy: number) {
    await this.assertMatchExists(matchId);
    return this.repo.setLineup(matchId, dto.entries, selectedBy);
  }

  async getLineup(matchId: number) {
    await this.assertMatchExists(matchId);
    return this.repo.getLineup(matchId);
  }

  // --- AI recommendations ---

  async generateRecommendations(matchId: number, playerIds?: number[]) {
    const match = await this.assertMatchExists(matchId);
    return this.repo.computeAndStoreRecommendations(matchId, match.team_id, playerIds);
  }

  async getRecommendations(matchId: number) {
    await this.assertMatchExists(matchId);
    return this.repo.listRecommendations(matchId);
  }

  // --- Live events ---

  async createEvent(matchId: number, dto: CreateMatchEventDto, createdBy: number) {
    await this.assertMatchExists(matchId);
    return this.repo.createEvent(matchId, {
      event_type: dto.eventType,
      minute: dto.minute,
      player_id: dto.playerId,
      related_player_id: dto.relatedPlayerId,
      comment: dto.comment,
      created_by: createdBy,
    });
  }

  async listEvents(matchId: number) {
    await this.assertMatchExists(matchId);
    return this.repo.listEvents(matchId);
  }

  // --- Player stats ---

  async upsertPlayerStat(matchId: number, dto: UpsertPlayerStatDto) {
    await this.assertMatchExists(matchId);
    return this.repo.upsertPlayerStat(matchId, {
      player_id: dto.playerId,
      minutes_played: dto.minutesPlayed,
      goals: dto.goals,
      assists: dto.assists,
      goals_conceded: dto.goalsConceded,
      yellow_cards: dto.yellowCards,
      red_cards: dto.redCards,
    });
  }

  async listPlayerStats(matchId: number) {
    await this.assertMatchExists(matchId);
    return this.repo.listPlayerStats(matchId);
  }

  // --- Evaluations ---

  async upsertEvaluation(matchId: number, evaluatedBy: number, dto: UpsertEvaluationDto) {
    await this.assertMatchExists(matchId);
    return this.repo.upsertEvaluation(matchId, evaluatedBy, {
      player_id: dto.playerId,
      note: dto.note,
      commentaire: dto.commentaire,
    });
  }

  async listEvaluations(matchId: number) {
    await this.assertMatchExists(matchId);
    return this.repo.listEvaluations(matchId);
  }

  // --- Report ---

  async saveReport(matchId: number, pdfUrl: string) {
    await this.assertMatchExists(matchId);
    return this.repo.saveReport(matchId, pdfUrl);
  }

  async getReport(matchId: number) {
    await this.assertMatchExists(matchId);
    const report = await this.repo.getReport(matchId);
    if (!report) throw new NotFoundError('Match report');
    return report;
  }
}
