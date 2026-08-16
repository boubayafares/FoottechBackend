import { query, withTransaction } from '../../config/database.js';
import type{ PoolClient } from 'pg';
import { BaseRepository } from '../../shared/database/BaseRepository.js';
import type{
  MatchRecord,
  MatchLineupWithPlayer,
  AiLineupRecommendationRecord,
  MatchEventRecord,
  MatchPlayerStatRecord,
  MatchEvaluationRecord,
  MatchReportRecord,
} from './matches.interface.js';
import type{ SetLineupEntryDto } from './matches.dto.js';

export class MatchesRepository extends BaseRepository<MatchRecord> {
  constructor() {
    super('matches');
  }

  async findWithFilters(filters: { teamId?: number; seasonId?: number; status?: string }): Promise<MatchRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filters.teamId) {
      params.push(filters.teamId);
      conditions.push(`team_id = $${params.length}`);
    }
    if (filters.seasonId) {
      params.push(filters.seasonId);
      conditions.push(`season_id = $${params.length}`);
    }
    if (filters.status) {
      params.push(filters.status);
      conditions.push(`match_status = $${params.length}`);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query<MatchRecord>(`SELECT * FROM matches ${whereClause} ORDER BY date_heure DESC`, params);
    return result.rows;
  }

  async updateStatus(id: number, status: string): Promise<MatchRecord | null> {
    const result = await query<MatchRecord>(
      `UPDATE matches SET match_status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return result.rows[0] ?? null;
  }

  // --- Lineup ------------------------------------------------------------

  async setLineup(matchId: number, entries: SetLineupEntryDto[], selectedBy: number): Promise<MatchLineupWithPlayer[]> {
    await withTransaction(async (client: PoolClient) => {
      for (const entry of entries) {
        await client.query(
          `INSERT INTO match_lineups (match_id, player_id, status, position_terrain, selected_by)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (match_id, player_id) DO UPDATE SET
             status = EXCLUDED.status, position_terrain = EXCLUDED.position_terrain, selected_by = EXCLUDED.selected_by`,
          [matchId, entry.playerId, entry.status, entry.positionTerrain ?? null, selectedBy]
        );
      }
    });
    return this.getLineup(matchId);
  }

  async getLineup(matchId: number): Promise<MatchLineupWithPlayer[]> {
    const result = await query<MatchLineupWithPlayer>(
      `SELECT ml.*, u.first_name, u.last_name, p.numero_maillot
       FROM match_lineups ml
       INNER JOIN players p ON p.id = ml.player_id
       INNER JOIN users u ON u.id = p.id
       WHERE ml.match_id = $1
       ORDER BY ml.status, p.numero_maillot NULLS LAST`,
      [matchId]
    );
    return result.rows;
  }

  // --- AI lineup scoring ----------------------------------------------------

  /**
   * Computes a transparent 3-factor score per squad player for this match's team:
   *  - presence: attendance rate over the team's last 10 trainings
   *  - performance: average evaluation note over the player's last 5 matches, normalized to 0-1
   *  - fatigue (freshness): 1 minus recent playing load over the last 7 days (270 min ~ 3 full matches)
   * final_score is a simple weighted average — kept easy to explain to a coach,
   * not a black box. Adjust the weights below as the club's needs evolve.
   */
  async computeAndStoreRecommendations(matchId: number, teamId: number, candidatePlayerIds?: number[]): Promise<AiLineupRecommendationRecord[]> {
    const playerFilter = candidatePlayerIds && candidatePlayerIds.length
      ? `AND p.id = ANY($2::bigint[])`
      : '';
    const params: unknown[] = [teamId];
    if (candidatePlayerIds && candidatePlayerIds.length) params.push(candidatePlayerIds);

    const squadResult = await query<{ id: number }>(
      `SELECT p.id FROM players p WHERE p.team_id = $1 ${playerFilter}`,
      params
    );

    const results: AiLineupRecommendationRecord[] = [];

    for (const player of squadResult.rows) {
      const presenceResult = await query<{ rate: number | null }>(
        `SELECT AVG(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END)::float AS rate
         FROM attendances a
         INNER JOIN trainings t ON t.id = a.training_id
         WHERE a.player_id = $1 AND t.team_id = $2
         AND t.id IN (SELECT id FROM trainings WHERE team_id = $2 ORDER BY date DESC LIMIT 10)`,
        [player.id, teamId]
      );
      const presenceScore = presenceResult.rows[0]?.rate ?? 0.5;

      const performanceResult = await query<{ avg_note: number | null }>(
        `SELECT AVG(note)::float AS avg_note FROM (
           SELECT me.note FROM match_evaluations me
           INNER JOIN matches m ON m.id = me.match_id
           WHERE me.player_id = $1 AND m.team_id = $2 AND me.note IS NOT NULL
           ORDER BY m.date_heure DESC LIMIT 5
         ) recent`,
        [player.id, teamId]
      );
      const performanceScore = performanceResult.rows[0]?.avg_note != null
        ? Math.min(1, performanceResult.rows[0].avg_note / 10)
        : 0.5;

      const fatigueResult = await query<{ recent_minutes: number | null }>(
        `SELECT SUM(mps.minutes_played)::int AS recent_minutes
         FROM match_player_stats mps
         INNER JOIN matches m ON m.id = mps.match_id
         WHERE mps.player_id = $1 AND m.date_heure >= now() - interval '7 days'`,
        [player.id]
      );
      const recentMinutes = fatigueResult.rows[0]?.recent_minutes ?? 0;
      const fatigueScore = Math.max(0, 1 - recentMinutes / 270);

      const finalScore = 0.3 * presenceScore + 0.4 * performanceScore + 0.3 * fatigueScore;
      const recommendedStatus = finalScore >= 0.6 ? 'STARTER' : finalScore >= 0.35 ? 'SUBSTITUTE' : 'NOT_SELECTED';

      const insertResult = await query<AiLineupRecommendationRecord>(
        `INSERT INTO ai_lineup_recommendations
           (match_id, player_id, presence_score, performance_score, fatigue_score, final_score, recommended_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (match_id, player_id) DO UPDATE SET
           presence_score = EXCLUDED.presence_score, performance_score = EXCLUDED.performance_score,
           fatigue_score = EXCLUDED.fatigue_score, final_score = EXCLUDED.final_score,
           recommended_status = EXCLUDED.recommended_status, generated_at = now()
         RETURNING *`,
        [matchId, player.id, presenceScore, performanceScore, fatigueScore, finalScore, recommendedStatus]
      );
      results.push(insertResult.rows[0]);
    }

    return results.sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0));
  }

  async listRecommendations(matchId: number): Promise<AiLineupRecommendationRecord[]> {
    const result = await query<AiLineupRecommendationRecord>(
      `SELECT * FROM ai_lineup_recommendations WHERE match_id = $1 ORDER BY final_score DESC NULLS LAST`,
      [matchId]
    );
    return result.rows;
  }

  // --- Live events ---------------------------------------------------------------

  async createEvent(matchId: number, data: Record<string, unknown>): Promise<MatchEventRecord> {
    const result = await query<MatchEventRecord>(
      `INSERT INTO match_events (match_id, event_type, minute, player_id, related_player_id, comment, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [matchId, data.event_type, data.minute, data.player_id ?? null, data.related_player_id ?? null, data.comment ?? null, data.created_by ?? null]
    );

    if (data.event_type === 'GOAL') {
      const match = await query<MatchRecord>('SELECT * FROM matches WHERE id = $1', [matchId]);
      const column = match.rows[0]?.is_home ? 'home_score' : 'away_score';
      await query(`UPDATE matches SET ${column} = ${column} + 1 WHERE id = $1`, [matchId]);
    }

    return result.rows[0];
  }

  async listEvents(matchId: number): Promise<MatchEventRecord[]> {
    const result = await query<MatchEventRecord>(
      'SELECT * FROM match_events WHERE match_id = $1 ORDER BY minute ASC',
      [matchId]
    );
    return result.rows;
  }

  // --- Player stats (feeds the season bilan view) --------------------------------

  async upsertPlayerStat(matchId: number, data: Record<string, unknown>): Promise<MatchPlayerStatRecord> {
    const result = await query<MatchPlayerStatRecord>(
      `INSERT INTO match_player_stats (match_id, player_id, minutes_played, goals, assists, goals_conceded, yellow_cards, red_cards)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (match_id, player_id) DO UPDATE SET
         minutes_played = EXCLUDED.minutes_played, goals = EXCLUDED.goals, assists = EXCLUDED.assists,
         goals_conceded = EXCLUDED.goals_conceded, yellow_cards = EXCLUDED.yellow_cards, red_cards = EXCLUDED.red_cards
       RETURNING *`,
      [
        matchId, data.player_id, data.minutes_played ?? 0, data.goals ?? 0, data.assists ?? 0,
        data.goals_conceded ?? 0, data.yellow_cards ?? 0, data.red_cards ?? 0,
      ]
    );
    return result.rows[0];
  }

  async listPlayerStats(matchId: number): Promise<MatchPlayerStatRecord[]> {
    const result = await query<MatchPlayerStatRecord>('SELECT * FROM match_player_stats WHERE match_id = $1', [matchId]);
    return result.rows;
  }

  // --- Evaluations --------------------------------------------------------------------

  async upsertEvaluation(matchId: number, evaluatedBy: number, data: Record<string, unknown>): Promise<MatchEvaluationRecord> {
    const result = await query<MatchEvaluationRecord>(
      `INSERT INTO match_evaluations (match_id, player_id, note, commentaire, evaluated_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (match_id, player_id, evaluated_by) DO UPDATE SET
         note = EXCLUDED.note, commentaire = EXCLUDED.commentaire, evaluated_at = now()
       RETURNING *`,
      [matchId, data.player_id, data.note ?? null, data.commentaire ?? null, evaluatedBy]
    );
    return result.rows[0];
  }

  async listEvaluations(matchId: number): Promise<MatchEvaluationRecord[]> {
    const result = await query<MatchEvaluationRecord>('SELECT * FROM match_evaluations WHERE match_id = $1', [matchId]);
    return result.rows;
  }

  // --- Report -------------------------------------------------------------------------------

  async saveReport(matchId: number, pdfUrl: string): Promise<MatchReportRecord> {
    const result = await query<MatchReportRecord>(
      `INSERT INTO match_reports (match_id, pdf_url) VALUES ($1, $2)
       ON CONFLICT (match_id) DO UPDATE SET pdf_url = EXCLUDED.pdf_url, generated_at = now()
       RETURNING *`,
      [matchId, pdfUrl]
    );
    return result.rows[0];
  }

  async getReport(matchId: number): Promise<MatchReportRecord | null> {
    const result = await query<MatchReportRecord>('SELECT * FROM match_reports WHERE match_id = $1', [matchId]);
    return result.rows[0] ?? null;
  }
}
